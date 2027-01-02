import { connectDatabase, disconnectDatabase } from '../config/db.js'
import { ACCOUNT_STATUSES, ROLES } from '../config/rbac.js'
import Admin from '../models/Admin.js'
import { hashPassword } from '../utils/security.js'

const email = String(process.env.ADMIN_EMAIL || process.argv[2] || '').trim().toLowerCase()
const password = String(process.env.ADMIN_PASSWORD || process.argv[3] || '')
const fullName = String(process.env.ADMIN_NAME || 'Syed Ahmad Mohayyudin').trim()

if (!email || !password || password.length < 8) {
  console.error(
    'Usage: ADMIN_EMAIL="you@example.com" ADMIN_PASSWORD="your-password(8+)" npm run seed:admin',
  )
  process.exit(1)
}

const connected = await connectDatabase()
if (!connected) {
  console.error('Cannot seed admin account: MongoDB Atlas connection is offline.')
  process.exit(1)
}

try {
  const existing = await Admin.findOne({ email }).lean()
  if (existing) {
    console.error(
      `Aborted: Account ${email} already exists (${existing.role}). Existing owner passwords are never overwritten by seed:admin.`,
    )
    process.exit(1)
  }

  const { salt, passwordHash } = hashPassword(password)
  const admin = await Admin.create({
    fullName,
    name: fullName,
    email,
    passwordHash,
    passwordSalt: salt,
    role: ROLES.SUPER_ADMIN,
    accountStatus: ACCOUNT_STATUSES.ACTIVE,
    active: true,
    emailVerified: true,
    isVerifiedOwner: true,
    passwordChangedAt: new Date(),
    sessionVersion: 0,
    tokenVersion: 0,
  })

  console.log(`Initial SUPER_ADMIN account created in MongoDB Atlas: ${admin.email} (${admin._id})`)
} finally {
  await disconnectDatabase()
}
