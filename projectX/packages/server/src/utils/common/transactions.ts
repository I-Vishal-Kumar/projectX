/**
 * Database transaction utilities
 * Provides transaction wrappers and error handling
 */

import mongoose from 'mongoose'

/**
 * Execute function within a database transaction
 */
export async function withTransaction<T>(
  fn: (session: mongoose.ClientSession) => Promise<T>
): Promise<T> {
  const session = await mongoose.startSession()
  session.startTransaction()

  try {
    const result = await fn(session)
    await session.commitTransaction()
    return result
  } catch (error) {
    await session.abortTransaction()
    throw error
  } finally {
    await session.endSession()
  }
}

/**
 * Retry transaction on conflict
 */
export async function withTransactionRetry<T>(
  fn: (session: mongoose.ClientSession) => Promise<T>,
  maxRetries: number = 3
): Promise<T> {
  let lastError: Error | null = null

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await withTransaction(fn)
    } catch (error) {
      lastError = error as Error
      
      // Check if it's a transaction conflict error
      if (error instanceof Error && error.message.includes('WriteConflict')) {
        if (attempt < maxRetries - 1) {
          // Wait before retry (exponential backoff)
          await new Promise((resolve) => setTimeout(resolve, Math.pow(2, attempt) * 100))
          continue
        }
      }
      
      // If not a conflict error or max retries reached, throw
      throw error
    }
  }

  throw lastError || new Error('Transaction failed after retries')
}

/**
 * Check if error is a transaction error
 */
export function isTransactionError(error: any): boolean {
  if (!error) return false
  const errorMessage = error.message || String(error)
  return (
    errorMessage.includes('WriteConflict') ||
    errorMessage.includes('transaction') ||
    errorMessage.includes('Transaction')
  )
}
