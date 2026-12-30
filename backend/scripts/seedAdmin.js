import { connectDatabase, disconnectDatabase } from '../config/db.js'
import Admin from '../models/Admin.js'
import { hashPassword } from '../utils/security.js'

const email = String(process.env.ADMIN_EMAIL || process.argv[2] || '').trim().toLowerCase()
const password = String(process.env.ADMIN_PASSWORD || process.argv[3] || '')
const name = String(process.env.ADMIN_NAME || 'Syed Ahmad Mohayyudin').trim()

if (!email || !password || password.length < 6) {
  console.error(
    'Usage: ADMIN_EMAIL="you@example.com" ADMIN_PASSWORD="your-password" npm run seed:admin',
  )
  process.exit(1)
}

const connected = await connectDatabase()
if (!connected) {
  console.error('Cannot seed admin account: MongoDB Atlas connection is offline.')
  process.exit(1)
}

try {
  const { salt, passwordHash } = hashPassword(password)
  const admin = await Admin.findOneAndUpdate(
    { email },
    {
      $set: {
        name,
        email,
        passwordHash,
        passwordSalt: salt,
        role: 'admin',
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  )

  console.log(`Admin account saved in MongoDB Atlas: ${admin.email} (role: ${admin.role})`)
} finally {
  await disconnectDatabase()
}
