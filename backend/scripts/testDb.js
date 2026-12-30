import mongoose from 'mongoose'
import { connectDatabase, disconnectDatabase } from '../config/db.js'

const ok = await connectDatabase()
if (!ok) {
  console.error('Database test failed. Check MONGO_URI and Network Access IP whitelist in MongoDB Atlas.')
  process.exit(1)
}

try {
  await mongoose.connection.db.admin().ping()
  const collections = await mongoose.connection.db.listCollections().toArray()
  console.log('Ping OK! Existing collections:', collections.map((c) => c.name))
} finally {
  await disconnectDatabase()
}
