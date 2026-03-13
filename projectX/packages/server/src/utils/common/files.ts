/**
 * File utilities
 * Provides file validation and processing helpers
 */

import { FILE_LIMITS } from './constants.js'
import { ValidationError } from './errors.js'

/**
 * File metadata interface
 */
export interface FileMetadata {
  name: string
  size: number
  type: string
  extension?: string
}

/**
 * Validate file type
 */
export function validateFileType(
  fileType: string,
  allowedTypes: readonly string[]
): boolean {
  if (allowedTypes.includes('*/*')) return true
  return allowedTypes.includes(fileType)
}

/**
 * Validate file size
 */
export function validateFileSize(fileSize: number, maxSize: number): boolean {
  return fileSize <= maxSize
}

/**
 * Validate file (type and size)
 */
export function validateFile(
  file: FileMetadata,
  category: 'avatar' | 'code' | 'attachment'
): void {
  const limits = FILE_LIMITS[category.toUpperCase() as keyof typeof FILE_LIMITS]

  if (!validateFileSize(file.size, limits.MAX_SIZE)) {
    throw new ValidationError(
      `File size exceeds maximum of ${limits.MAX_SIZE / (1024 * 1024)}MB`
    )
  }

  if (!validateFileType(file.type, limits.ALLOWED_TYPES)) {
    throw new ValidationError(`File type ${file.type} is not allowed`)
  }
}

/**
 * Get file extension from filename
 */
export function getFileExtension(filename: string): string {
  const parts = filename.split('.')
  return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : ''
}

/**
 * Sanitize filename
 */
export function sanitizeFilename(filename: string): string {
  return filename
    .replace(/[^a-zA-Z0-9.-]/g, '_')
    .replace(/_{2,}/g, '_')
    .substring(0, 255)
}

/**
 * Generate unique filename
 */
export function generateUniqueFilename(
  originalFilename: string,
  userId: string
): string {
  const extension = getFileExtension(originalFilename)
  const sanitized = sanitizeFilename(originalFilename.replace(`.${extension}`, ''))
  const timestamp = Date.now()
  const random = Math.random().toString(36).substring(2, 8)
  
  return `${userId}_${timestamp}_${random}${extension ? `.${extension}` : ''}`
}

/**
 * Format file size to human readable
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i]
}
