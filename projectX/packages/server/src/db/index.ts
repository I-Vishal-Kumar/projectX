import mongoose from 'mongoose'

const globalWithMongoose = globalThis as typeof globalThis & {
  _mongooseConnection?: Promise<typeof mongoose>
}

/**
 * MongoDB connection (cached singleton)
 * Reuses existing connection across Next.js hot reloads in dev mode
 */
export async function connectDB() {
  const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/projectx'

  // Already connected
  if (mongoose.connection.readyState === 1) {
    return
  }

  // Reuse cached connection promise (prevents duplicate connections during HMR)
  if (globalWithMongoose._mongooseConnection) {
    await globalWithMongoose._mongooseConnection
    return
  }

  try {
    const connectionPromise = mongoose.connect(mongoUri)
    globalWithMongoose._mongooseConnection = connectionPromise
    await connectionPromise
    console.log('✅ MongoDB connected successfully')
  } catch (error) {
    // Clear cached promise so next call can retry
    globalWithMongoose._mongooseConnection = undefined
    console.error('❌ MongoDB connection error:', error)
    throw error
  }
}

/**
 * Disconnect from MongoDB
 */
export async function disconnectDB() {
  globalWithMongoose._mongooseConnection = undefined
  await mongoose.disconnect()
  console.log('MongoDB disconnected')
}
