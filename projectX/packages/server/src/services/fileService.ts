/**
 * File Service
 * Handles file upload, storage, and management using local file system
 */

import { promises as fs } from 'fs'
import path from 'path'
import { randomBytes } from 'crypto'
import sharp from 'sharp'
import {
  validateFile,
  generateUniqueFilename,
  sanitizeFilename,
} from '../utils/common/files.js'
import { FILE_LIMITS } from '../utils/common/constants.js'
import { NotFoundError, ValidationError } from '../utils/common/errors.js'

export type FileType = 'avatar' | 'code' | 'attachment'

export interface FileUploadResult {
  filename: string
  path: string
  url: string
  size: number
  mimeType: string
}

export class FileService {
  private baseUploadDir: string

  constructor() {
    // Set upload directory (defaults to uploads/ in project root)
    this.baseUploadDir = process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads')
    this.ensureDirectories()
  }

  /**
   * Ensure upload directories exist
   */
  private async ensureDirectories(): Promise<void> {
    const dirs = [
      this.baseUploadDir,
      path.join(this.baseUploadDir, 'avatars'),
      path.join(this.baseUploadDir, 'code'),
      path.join(this.baseUploadDir, 'attachments'),
    ]

    for (const dir of dirs) {
      try {
        await fs.access(dir)
      } catch {
        await fs.mkdir(dir, { recursive: true })
      }
    }
  }

  /**
   * Upload file to local storage
   */
  async uploadFile(
    file: {
      name: string
      data: Buffer
      mimetype: string
      size: number
    },
    userId: string,
    type: FileType
  ): Promise<FileUploadResult> {
    // Validate file
    const fileMetadata = {
      name: file.name,
      size: file.size,
      type: file.mimetype,
    }
    validateFile(fileMetadata, type)

    // Generate unique filename
    const extension = path.extname(file.name)
    const uniqueFilename = generateUniqueFilename(file.name, userId)
    const filePath = path.join(this.baseUploadDir, type, uniqueFilename)

    // Save file
    await fs.writeFile(filePath, file.data)

    // Generate URL (for serving via static route)
    const url = `/uploads/${type}/${uniqueFilename}`

    return {
      filename: uniqueFilename,
      path: filePath,
      url,
      size: file.size,
      mimeType: file.mimetype,
    }
  }

  /**
   * Upload avatar with resizing
   */
  async uploadAvatar(
    file: {
      name: string
      data: Buffer
      mimetype: string
      size: number
    },
    userId: string
  ): Promise<FileUploadResult & { sizes: { [size: string]: string } }> {
    // Validate file
    const fileMetadata = {
      name: file.name,
      size: file.size,
      type: file.mimetype,
    }
    validateFile(fileMetadata, 'avatar')

    // Generate unique filename
    const extension = path.extname(file.name) || '.jpg'
    const baseFilename = `${userId}-${Date.now()}-${randomBytes(8).toString('hex')}`
    const uniqueFilename = `${baseFilename}${extension}`

    // Resize to multiple sizes
    const sizes = [32, 64, 128, 256]
    const sizeResults: { [size: string]: string } = {}

    for (const size of sizes) {
      const resizedFilename = `${baseFilename}-${size}x${size}${extension}`
      const resizedPath = path.join(this.baseUploadDir, 'avatars', resizedFilename)

      await sharp(file.data)
        .resize(size, size, {
          fit: 'cover',
          position: 'center',
        })
        .jpeg({ quality: 90 })
        .toFile(resizedPath)

      sizeResults[size.toString()] = `/uploads/avatars/${resizedFilename}`
    }

    // Save original
    const originalPath = path.join(this.baseUploadDir, 'avatars', uniqueFilename)
    await fs.writeFile(originalPath, file.data)

    return {
      filename: uniqueFilename,
      path: originalPath,
      url: `/uploads/avatars/${uniqueFilename}`,
      size: file.size,
      mimeType: file.mimetype,
      sizes: sizeResults,
    }
  }

  /**
   * Upload code file
   */
  async uploadCode(
    file: {
      name: string
      data: Buffer
      mimetype: string
      size: number
    },
    userId: string,
    submissionId: string
  ): Promise<FileUploadResult> {
    // Validate file
    const fileMetadata = {
      name: file.name,
      size: file.size,
      type: file.mimetype,
    }
    validateFile(fileMetadata, 'code')

    // Generate unique filename
    const extension = path.extname(file.name) || '.txt'
    const uniqueFilename = `${submissionId}-${Date.now()}${extension}`
    const filePath = path.join(this.baseUploadDir, 'code', uniqueFilename)

    // Save file
    await fs.writeFile(filePath, file.data)

    const url = `/uploads/code/${uniqueFilename}`

    return {
      filename: uniqueFilename,
      path: filePath,
      url,
      size: file.size,
      mimeType: file.mimetype,
    }
  }

  /**
   * Delete file
   */
  async deleteFile(filePath: string): Promise<void> {
    try {
      await fs.unlink(filePath)
    } catch (error: any) {
      if (error.code !== 'ENOENT') {
        throw error
      }
      // File doesn't exist, that's okay
    }
  }

  /**
   * Delete avatar (all sizes)
   */
  async deleteAvatar(userId: string, avatarUrl: string): Promise<void> {
    try {
      // Extract filename from URL
      const filename = path.basename(avatarUrl)
      const baseFilename = filename.split('-').slice(0, -1).join('-') // Remove size suffix if exists

      // Delete all sizes
      const sizes = [32, 64, 128, 256]
      for (const size of sizes) {
        const sizePath = path.join(
          this.baseUploadDir,
          'avatars',
          `${baseFilename}-${size}x${size}.jpg`
        )
        await this.deleteFile(sizePath)
      }

      // Delete original
      const originalPath = path.join(this.baseUploadDir, 'avatars', filename)
      await this.deleteFile(originalPath)
    } catch (error) {
      console.warn('Failed to delete avatar:', error)
    }
  }

  /**
   * Get file URL (for serving via static route)
   */
  getFileUrl(relativePath: string): string {
    return `/uploads/${relativePath}`
  }

  /**
   * Check if file exists
   */
  async fileExists(filePath: string): Promise<boolean> {
    try {
      await fs.access(filePath)
      return true
    } catch {
      return false
    }
  }

  /**
   * Get file info
   */
  async getFileInfo(filePath: string): Promise<{
    size: number
    mimeType: string
    createdAt: Date
  }> {
    const stats = await fs.stat(filePath)
    // Simple mime type detection based on extension
    const ext = path.extname(filePath).toLowerCase()
    const mimeTypes: Record<string, string> = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.txt': 'text/plain',
      '.js': 'text/javascript',
      '.ts': 'text/typescript',
      '.json': 'application/json',
    }

    return {
      size: stats.size,
      mimeType: mimeTypes[ext] || 'application/octet-stream',
      createdAt: stats.birthtime,
    }
  }

  /**
   * Clean up orphaned files (files not referenced in database)
   * This should be run periodically via a background job
   */
  async cleanupOrphanedFiles(): Promise<{ deleted: number; errors: number }> {
    let deleted = 0
    let errors = 0

    // This is a placeholder - in a full implementation, you would:
    // 1. Get all file references from database (User.avatar, Submission.code files, etc.)
    // 2. Compare with files in uploads/ directory
    // 3. Delete files not referenced

    // For now, just return placeholder
    return { deleted, errors }
  }
}

export const fileService = new FileService()
