/**
 * Reusable Zod schemas and validation helpers
 * Provides common validation patterns used across the application
 */

import { z } from 'zod'
import { objectIdSchema } from './ids.js'
import { CODE_LIMITS, PROFILE_LIMITS, REVIEW_LIMITS } from './constants.js'

/**
 * Email validation schema
 */
export const emailSchema = z
  .string()
  .email('Invalid email format')
  .toLowerCase()
  .trim()

/**
 * Password validation schema
 * Requirements: min 8 chars, at least one letter and one number
 */
export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[a-zA-Z]/, 'Password must contain at least one letter')
  .regex(/[0-9]/, 'Password must contain at least one number')
  .max(128, 'Password must be less than 128 characters')

/**
 * Pagination input schema
 */
export const paginationSchema = z.object({
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(100).default(20),
})

/**
 * ObjectId parameter schema
 */
export const idParamSchema = z.object({
  id: objectIdSchema,
})

/**
 * Optional ObjectId parameter schema
 */
export const optionalIdParamSchema = z.object({
  id: objectIdSchema.optional(),
})

/**
 * Bio validation schema
 */
export const bioSchema = z
  .string()
  .max(PROFILE_LIMITS.BIO_MAX_LENGTH, `Bio must be less than ${PROFILE_LIMITS.BIO_MAX_LENGTH} characters`)
  .optional()

/**
 * Skills validation schema
 */
export const skillsSchema = z
  .array(
    z
      .string()
      .min(1, 'Skill name cannot be empty')
      .max(PROFILE_LIMITS.SKILL_NAME_MAX_LENGTH, `Skill name must be less than ${PROFILE_LIMITS.SKILL_NAME_MAX_LENGTH} characters`)
  )
  .max(PROFILE_LIMITS.SKILLS_MAX, `Maximum ${PROFILE_LIMITS.SKILLS_MAX} skills allowed`)
  .default([])

/**
 * Code validation schema
 */
export const codeSchema = z
  .string()
  .min(CODE_LIMITS.MIN_LENGTH, `Code must be at least ${CODE_LIMITS.MIN_LENGTH} characters`)
  .max(CODE_LIMITS.MAX_LENGTH, `Code must be less than ${CODE_LIMITS.MAX_LENGTH} characters`)

/**
 * Title validation schema
 */
export const titleSchema = z
  .string()
  .min(5, 'Title must be at least 5 characters')
  .max(CODE_LIMITS.MAX_TITLE_LENGTH, `Title must be less than ${CODE_LIMITS.MAX_TITLE_LENGTH} characters`)
  .trim()

/**
 * Description validation schema
 */
export const descriptionSchema = z
  .string()
  .min(10, 'Description must be at least 10 characters')
  .max(CODE_LIMITS.MAX_DESCRIPTION_LENGTH, `Description must be less than ${CODE_LIMITS.MAX_DESCRIPTION_LENGTH} characters`)
  .trim()

/**
 * Language validation schema
 */
export const languageSchema = z
  .string()
  .min(1, 'Language is required')
  .max(50, 'Language name must be less than 50 characters')
  .trim()

/**
 * Review feedback validation schema
 */
export const reviewFeedbackSchema = z
  .string()
  .min(REVIEW_LIMITS.MIN_FEEDBACK_LENGTH, `Feedback must be at least ${REVIEW_LIMITS.MIN_FEEDBACK_LENGTH} characters`)
  .max(REVIEW_LIMITS.MAX_FEEDBACK_LENGTH, `Feedback must be less than ${REVIEW_LIMITS.MAX_FEEDBACK_LENGTH} characters`)
  .trim()

/**
 * Rating validation schema
 */
export const ratingSchema = z
  .number()
  .int()
  .min(REVIEW_LIMITS.MIN_RATING, `Rating must be at least ${REVIEW_LIMITS.MIN_RATING}`)
  .max(REVIEW_LIMITS.MAX_RATING, `Rating must be at most ${REVIEW_LIMITS.MAX_RATING}`)

/**
 * URL validation schema
 */
export const urlSchema = z
  .string()
  .url('Invalid URL format')
  .optional()

/**
 * GitHub URL validation schema
 */
export const githubUrlSchema = z
  .string()
  .url('Invalid GitHub URL format')
  .refine((url) => url.includes('github.com'), 'Must be a GitHub URL')
  .optional()

/**
 * Tags validation schema
 */
export const tagsSchema = z
  .array(z.string().min(1).max(50).trim())
  .max(10, 'Maximum 10 tags allowed')
  .default([])

/**
 * Date string validation schema (ISO 8601)
 */
export const dateStringSchema = z
  .string()
  .datetime('Invalid date format (must be ISO 8601)')
  .or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format'))

/**
 * Date range schema
 */
export const dateRangeSchema = z.object({
  startDate: dateStringSchema.optional(),
  endDate: dateStringSchema.optional(),
}).refine(
  (data) => {
    if (data.startDate && data.endDate) {
      return new Date(data.startDate) <= new Date(data.endDate)
    }
    return true
  },
  { message: 'Start date must be before or equal to end date' }
)

/**
 * Search query schema
 */
export const searchQuerySchema = z
  .string()
  .min(1, 'Search query cannot be empty')
  .max(200, 'Search query must be less than 200 characters')
  .trim()

/**
 * File validation schema (for uploads)
 */
export const fileSchema = z.object({
  name: z.string().min(1).max(255),
  size: z.number().int().positive(),
  type: z.string(),
})

/**
 * Validate password strength
 * Returns true if password meets requirements
 */
export function isPasswordStrong(password: string): boolean {
  return passwordSchema.safeParse(password).success
}

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
  return emailSchema.safeParse(email).success
}
