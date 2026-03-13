/**
 * ObjectId validation and conversion utilities
 * Provides safe ObjectId handling throughout the codebase
 */

import { Types } from 'mongoose'
import { ValidationError } from './errors.js'
import { z } from 'zod'

/**
 * ObjectId validation schema for Zod
 */
export const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, 'Invalid ObjectId format')
  .transform((val) => new Types.ObjectId(val))

/**
 * Optional ObjectId schema
 */
export const optionalObjectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, 'Invalid ObjectId format')
  .transform((val) => new Types.ObjectId(val))
  .optional()

/**
 * Array of ObjectIds schema
 */
export const objectIdArraySchema = z
  .array(z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ObjectId format'))
  .transform((arr) => arr.map((id) => new Types.ObjectId(id)))

/**
 * Validate ObjectId string and throw if invalid
 */
export function validateObjectId(id: string, resourceName: string = 'Resource'): Types.ObjectId {
  if (!Types.ObjectId.isValid(id)) {
    throw new ValidationError(`Invalid ${resourceName} ID format`)
  }
  return new Types.ObjectId(id)
}

/**
 * Safely convert string to ObjectId
 * Returns null if invalid instead of throwing
 */
export function toObjectId(id: string | Types.ObjectId | undefined | null): Types.ObjectId | null {
  if (!id) return null
  if (id instanceof Types.ObjectId) return id
  if (Types.ObjectId.isValid(id)) {
    return new Types.ObjectId(id)
  }
  return null
}

/**
 * Convert string to ObjectId or throw error
 */
export function toObjectIdOrThrow(id: string | Types.ObjectId, resourceName: string = 'Resource'): Types.ObjectId {
  if (id instanceof Types.ObjectId) return id
  return validateObjectId(id, resourceName)
}

/**
 * Check if two ObjectIds are equal
 */
export function areObjectIdsEqual(
  id1: string | Types.ObjectId | null | undefined,
  id2: string | Types.ObjectId | null | undefined
): boolean {
  if (!id1 || !id2) return false
  
  const objId1 = id1 instanceof Types.ObjectId ? id1 : toObjectId(id1)
  const objId2 = id2 instanceof Types.ObjectId ? id2 : toObjectId(id2)
  
  if (!objId1 || !objId2) return false
  return objId1.equals(objId2)
}

/**
 * Convert ObjectId to string safely
 */
export function objectIdToString(id: Types.ObjectId | string | null | undefined): string | null {
  if (!id) return null
  if (typeof id === 'string') return id
  return id.toString()
}

/**
 * Check if value is a valid ObjectId
 */
export function isValidObjectId(id: string | Types.ObjectId | null | undefined): boolean {
  if (!id) return false
  if (id instanceof Types.ObjectId) return true
  return Types.ObjectId.isValid(id)
}
