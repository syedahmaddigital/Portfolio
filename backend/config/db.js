import mongoose from 'mongoose'
import { env } from './env.js'

const PLACEHOLDER_RE = /<(username|db_username|password|db_password|cluster|cluster-url)>/i

let listenersAttached = false
let connectPromise = null

export function isDbConnected() {
  return mongoose.connection.readyState === 1
}

export function getDbInfo() {
  return {
    connected: isDbConnected(),
    state: isDbConnected() ? 'connected' : 'offline',
    database: isDbConnected() ? mongoose.connection.name : null,
  }
}

export async function connectDatabase() {
  if (isDbConnected()) {
    return true
  }

  if (!env.mongoUri) {
    console.warn(
      'No MONGO_URI set in backend/.env. Using offline fallback until MongoDB Atlas URI is added.',
    )
    return false
  }

  if (PLACEHOLDER_RE.test(env.mongoUri)) {
    console.warn(
      'MONGO_URI still contains placeholder values (<db_username>/<db_password>/<cluster-url>). Replace them in backend/.env with your real MongoDB Atlas connection string.',
    )
    return false
  }

  if (!listenersAttached) {
    listenersAttached = true
    mongoose.connection.on('error', (err) => {
      console.error('MongoDB runtime error:', err.message)
    })
    mongoose.connection.on('disconnected', () => {
      connectPromise = null
      console.warn('MongoDB disconnected')
    })
  }

  if (!connectPromise) {
    const options = {
      serverSelectionTimeoutMS: 10_000,
      socketTimeoutMS: 45_000,
      maxPoolSize: 10,
      retryWrites: true,
    }
    if (env.mongoDbName) {
      options.dbName = env.mongoDbName
    }

    connectPromise = mongoose
      .connect(env.mongoUri, options)
      .then((conn) => {
        console.log(
          `MongoDB Atlas connected (host: ${conn.connection.host}, db: ${conn.connection.name})`,
        )
        return true
      })
      .catch((err) => {
        connectPromise = null
        console.warn('MongoDB connection failed (running offline fallback):', err.message)
        return false
      })
  }

  return connectPromise
}

export async function disconnectDatabase() {
  connectPromise = null
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect()
  }
}
