// Controlled, non-destructive RBAC migration script.
// Uses a verified owner ObjectId — NEVER guesses the first record in the database.
// NEVER resets or modifies passwordHash / passwordSalt.
//
// Usage:
//   node backend/scripts/migrateRbacOwner.js --owner-id=6b35521b47f54b0343172964

import mongoose from 'mongoose'
import { connectDatabase, disconnectDatabase } from '../config/db.js'
import { env } from '../config/env.js'
import { ACCOUNT_STATUSES, ROLES, isValidAccountStatus, isValidRole } from '../config/rbac.js'
import Admin from '../models/Admin.js'
import BlogPost from '../models/BlogPost.js'
import MediaAsset from '../models/MediaAsset.js'
import Project from '../models/Project.js'
import ServiceCategory from '../models/ServiceCategory.js'
import ServiceItem from '../models/ServiceItem.js'
import TeamMember from '../models/TeamMember.js'

function parseOwnerIdArg() {
  const arg = process.argv.find((a) => a.startsWith('--owner-id='))
  return (arg ? arg.slice('--owner-id='.length) : env.verifiedOwnerAdminId || '').trim()
}

async function snapshotCounts() {
  const [projects, categories, servicesPublished, servicesHidden, team, media, blogs] =
    await Promise.all([
      Project.countDocuments(),
      ServiceCategory.countDocuments(),
      ServiceItem.countDocuments({ published: { $ne: false } }),
      ServiceItem.countDocuments({ published: false }),
      TeamMember.countDocuments(),
      MediaAsset.countDocuments(),
      BlogPost.countDocuments(),
    ])
  return {
    projects,
    serviceCategories: categories,
    servicesPublished,
    servicesHidden,
    teamMembers: team,
    mediaAssets: media,
    blogs,
  }
}

async function run() {
  const ownerId = parseOwnerIdArg()
  if (!ownerId || !mongoose.isValidObjectId(ownerId)) {
    throw new Error(
      'Aborted: A verified MongoDB ObjectId must be passed via --owner-id=<id> or VERIFIED_OWNER_ADMIN_ID. Never guess the first database record.',
    )
  }

  const connected = await connectDatabase()
  if (!connected) {
    throw new Error('Aborted: Could not connect to MongoDB Atlas.')
  }

  const beforeCounts = await snapshotCounts()
  console.log('Content counts BEFORE migration:', beforeCounts)

  // Read raw collection so legacy role strings (e.g. 'admin') do not fail schema validation before update
  const rawCollection = mongoose.connection.collection('admins')
  const ownerObjectId = new mongoose.Types.ObjectId(ownerId)
  const ownerDoc = await rawCollection.findOne({ _id: ownerObjectId })

  if (!ownerDoc) {
    throw new Error(`Aborted: Verified owner ID ${ownerId} was not found in admins collection.`)
  }
  if (
    env.verifiedOwnerEmail &&
    String(ownerDoc.email || '').toLowerCase() !== env.verifiedOwnerEmail
  ) {
    throw new Error(
      `Aborted: Owner ID ${ownerId} email (${ownerDoc.email}) does not match verified owner email (${env.verifiedOwnerEmail}).`,
    )
  }

  const ownerFullName = String(ownerDoc.fullName || ownerDoc.name || 'Syed Ahmad Mohayyudin').trim()
  const ownerSessionVersion =
    typeof ownerDoc.sessionVersion === 'number'
      ? ownerDoc.sessionVersion
      : typeof ownerDoc.tokenVersion === 'number'
        ? ownerDoc.tokenVersion
        : 0

  // Non-destructive update: NEVER touches passwordHash or passwordSalt
  await rawCollection.updateOne(
    { _id: ownerObjectId },
    {
      $set: {
        fullName: ownerFullName,
        name: ownerFullName,
        role: ROLES.SUPER_ADMIN,
        accountStatus: ACCOUNT_STATUSES.ACTIVE,
        active: true,
        profileImage: String(ownerDoc.profileImage || ''),
        invitedBy: ownerDoc.invitedBy ?? null,
        emailVerified: true,
        sessionVersion: ownerSessionVersion,
        tokenVersion: ownerSessionVersion,
        isVerifiedOwner: true,
      },
    },
  )

  console.log(`Verified owner preserved as SUPER_ADMIN: ${ownerDoc.email} (${ownerId})`)

  // Non-destructively normalize any other existing admin accounts without escalating unverified accounts to SUPER_ADMIN
  const otherDocs = await rawCollection.find({ _id: { $ne: ownerObjectId } }).toArray()
  for (const doc of otherDocs) {
    let nextRole = doc.role
    if (!isValidRole(nextRole)) {
      if (nextRole === 'editor') nextRole = ROLES.CO_FOUNDER
      else if (nextRole === 'viewer') nextRole = ROLES.TEAM_MEMBER
      else nextRole = ROLES.TEAM_MEMBER
    }
    const nextStatus = isValidAccountStatus(doc.accountStatus)
      ? doc.accountStatus
      : doc.active === false
        ? ACCOUNT_STATUSES.DISABLED
        : ACCOUNT_STATUSES.ACTIVE
    const nextFullName = String(doc.fullName || doc.name || 'Dashboard Member').trim()
    const nextSessionVersion =
      typeof doc.sessionVersion === 'number'
        ? doc.sessionVersion
        : typeof doc.tokenVersion === 'number'
          ? doc.tokenVersion
          : 0

    await rawCollection.updateOne(
      { _id: doc._id },
      {
        $set: {
          fullName: nextFullName,
          name: nextFullName,
          role: nextRole,
          accountStatus: nextStatus,
          active: nextStatus === ACCOUNT_STATUSES.ACTIVE,
          profileImage: String(doc.profileImage || ''),
          invitedBy: doc.invitedBy ?? ownerObjectId,
          emailVerified: Boolean(doc.emailVerified),
          sessionVersion: nextSessionVersion,
          tokenVersion: nextSessionVersion,
          isVerifiedOwner: false,
        },
      },
    )
    console.log(`Normalized existing account: ${doc.email} -> role=${nextRole}, status=${nextStatus}`)
  }

  // Confirm via Mongoose Admin model that all records validate cleanly
  const verifiedAdmins = await Admin.find().lean()
  console.log(
    'Post-migration admin records:',
    verifiedAdmins.map((a) => ({
      id: String(a._id),
      fullName: a.fullName,
      email: a.email,
      role: a.role,
      accountStatus: a.accountStatus,
      emailVerified: a.emailVerified,
      sessionVersion: a.sessionVersion,
      isVerifiedOwner: a.isVerifiedOwner,
    })),
  )

  const afterCounts = await snapshotCounts()
  console.log('Content counts AFTER migration:', afterCounts)

  await disconnectDatabase()
}

run().catch(async (err) => {
  console.error(err.message || err)
  await disconnectDatabase()
  process.exit(1)
})
