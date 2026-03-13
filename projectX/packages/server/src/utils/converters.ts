/**
 * Generic converter to transform Mongoose documents to client types
 * Automatically handles: _id → id, Date → ISO string, ObjectId → string,
 * and recursively converts nested objects
 */

import type {
  ClientUser,
  ClientUserProfile,
  ClientSubmission,
  ClientReview,
  ClientReviewResponse,
  ClientPoints,
  ClientPointTransaction,
  ClientNotification,
} from '../types/client.js'
import type {
  IUserProfile,
} from '../db/models/index.js'

// Re-export client types for convenience
export type {
  ClientUser,
  ClientUserProfile,
  ClientSubmission,
  ClientReview,
  ClientReviewResponse,
  ClientPoints,
  ClientPointTransaction,
  ClientNotification,
}

/**
 * Check if value is a Mongoose ObjectId or has toString method for ID conversion
 */
function isObjectId(value: unknown): value is { toString(): string } {
  return (
    value !== null &&
    typeof value === 'object' &&
    typeof (value as any).toString === 'function' &&
    (value as any)._bsontype === 'ObjectId'
  )
}

/**
 * Check if value is a Date object
 */
function isDate(value: unknown): value is Date {
  return value instanceof Date
}

/**
 * Check if value is a populated Mongoose document (has _id and other fields)
 */
function isPopulatedDocument(value: unknown): boolean {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    !isDate(value) &&
    ('_id' in (value as object) || 'id' in (value as object))
  )
}

/**
 * Generic converter that transforms any Mongoose document to a client-safe type.
 *
 * Handles:
 * - _id → id (ObjectId to string)
 * - Date → ISO string
 * - ObjectId references → string
 * - Populated documents → recursively converted
 * - Arrays → each element converted
 *
 * @example
 * const clientUser = toClient<ClientUser>(mongooseUser)
 * const clientSubmission = toClient<ClientSubmission>(mongooseSubmission)
 */
export function toClient<T>(doc: unknown): T {
  if (doc === null || doc === undefined) {
    return doc as T
  }

  // Handle Date
  if (isDate(doc)) {
    return doc.toISOString() as T
  }

  // Handle ObjectId
  if (isObjectId(doc)) {
    return doc.toString() as T
  }

  // Handle arrays
  if (Array.isArray(doc)) {
    return (doc as unknown[]).map((item: unknown) => toClient<T>(item)) as unknown as T
  }

  // Handle plain objects and Mongoose documents
  if (typeof doc === 'object' && doc !== null) {
    const source = doc as Record<string, unknown>
    const result: Record<string, unknown> = {}

    // Convert _id to id
    if ('_id' in source) {
      const id = source._id
      result.id = isObjectId(id)
        ? id.toString()
        : (id as any)?.toString?.() || id
    } else if ('id' in source) {
      result.id = source.id
    }

    for (const key of Object.keys(source)) {
      // Skip internal Mongoose fields
      if (key === '_id' || key === '__v' || key.startsWith('$')) {
        continue
      }

      const value = source[key]

      if (value === undefined) {
        continue
      }

      // Handle reference fields (e.g., authorId, userId, submissionId, reviewerId)
      if (key.endsWith('Id') && value !== null) {
        // Check if it's a populated document
        if (isPopulatedDocument(value)) {
          const populated = value as Record<string, unknown>
          // Store the ID as string
          result[key] = isObjectId(populated._id)
            ? (populated._id as { toString(): string }).toString()
            : (populated._id as any)?.toString?.() || populated.id
          // Also store the populated object without the "Id" suffix
          const populatedKey = key.slice(0, -2) // Remove "Id"
          result[populatedKey] = toClient(value)
        } else if (isObjectId(value)) {
          result[key] = value.toString()
        } else {
          result[key] = (value as any)?.toString?.() || value
        }
        continue
      }

      // Handle relatedId specifically (doesn't follow the pattern above)
      if (key === 'relatedId' && value !== null) {
        result[key] = isObjectId(value) ? value.toString() : (value as any)?.toString?.() || value
        continue
      }

      // Handle Date fields
      if (isDate(value)) {
        result[key] = value.toISOString()
        continue
      }

      // Handle nested objects and arrays
      if (typeof value === 'object' && value !== null) {
        result[key] = toClient(value)
        continue
      }

      // Pass through primitives
      result[key] = value
    }

    return result as T
  }

  // Return primitives as-is
  return doc as T
}

/**
 * Convert an array of Mongoose documents to client types
 */
export function toClientArray<T>(docs: unknown[]): T[] {
  return docs.map((doc) => toClient<T>(doc))
}

