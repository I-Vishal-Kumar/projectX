/**
 * Code Analysis Service
 * Handles code diff generation and code analysis
 */

import { diffLines, diffWords, Change } from 'diff'
import {
  CodeDiff,
  Review,
  Submission,
  type ICodeDiff,
  type ICodeDiffLineChange,
} from '../db/models/index.js'
import { toClient } from '../utils/converters.js'
import { validateObjectId, toObjectIdOrThrow } from '../utils/common/ids.js'
import { NotFoundError } from '../utils/common/errors.js'
import type { ClientCodeDiff } from '../types/client.js'

export class CodeAnalysisService {
  /**
   * Generate diff between original and modified code
   */
  async generateDiff(
    reviewId: string,
    originalCode: string,
    suggestedCode: string
  ): Promise<ClientCodeDiff> {
    validateObjectId(reviewId, 'Review')

    // Verify review exists and get submission
    const review = await Review.findById(reviewId)
      .populate('submissionId')
      .lean()

    if (!review) {
      throw new NotFoundError('Review')
    }

    const submission = review.submissionId as any
    const submissionId = submission._id.toString()

    // Check if diff already exists
    const existing = await CodeDiff.findOne({
      reviewId: toObjectIdOrThrow(reviewId, 'Review'),
    }).lean()

    if (existing) {
      return toClient<ClientCodeDiff>(existing)
    }

    // Generate unified diff
    const unifiedDiff = this.createUnifiedDiff(originalCode, suggestedCode)

    // Generate line-by-line changes
    const lineChanges = this.generateLineChanges(originalCode, suggestedCode)

    // Create and save diff
    const codeDiff = new CodeDiff({
      submissionId: toObjectIdOrThrow(submissionId, 'Submission'),
      reviewId: toObjectIdOrThrow(reviewId, 'Review'),
      originalCode,
      suggestedCode,
      diff: unifiedDiff,
      lineChanges,
    })

    await codeDiff.save()

    return toClient<ClientCodeDiff>(codeDiff)
  }

  /**
   * Get diff by review ID
   */
  async getDiffByReviewId(reviewId: string): Promise<ClientCodeDiff | null> {
    validateObjectId(reviewId, 'Review')

    const codeDiff = await CodeDiff.findOne({
      reviewId: toObjectIdOrThrow(reviewId, 'Review'),
    })
      .populate('submissionId', 'title')
      .populate('reviewId', 'overallFeedback rating')
      .lean()

    return codeDiff ? toClient<ClientCodeDiff>(codeDiff) : null
  }

  /**
   * Get diff by submission ID
   */
  async getDiffBySubmissionId(submissionId: string): Promise<ClientCodeDiff[]> {
    validateObjectId(submissionId, 'Submission')

    const diffs = await CodeDiff.find({
      submissionId: toObjectIdOrThrow(submissionId, 'Submission'),
    })
      .populate('reviewId', 'overallFeedback rating')
      .sort({ createdAt: -1 })
      .lean()

    return toClient<ClientCodeDiff[]>(diffs)
  }

  /**
   * Create unified diff format
   */
  private createUnifiedDiff(originalCode: string, suggestedCode: string): string {
    const changes = diffLines(originalCode, suggestedCode)
    let diffOutput = ''

    let originalLineNum = 1
    let suggestedLineNum = 1

    for (const change of changes) {
      if (change.added) {
        const lines = change.value.split('\n').filter((line) => line !== '')
        for (const line of lines) {
          diffOutput += `+${suggestedLineNum}: ${line}\n`
          suggestedLineNum++
        }
      } else if (change.removed) {
        const lines = change.value.split('\n').filter((line) => line !== '')
        for (const line of lines) {
          diffOutput += `-${originalLineNum}: ${line}\n`
          originalLineNum++
        }
      } else {
        // Unchanged lines
        const lines = change.value.split('\n').filter((line) => line !== '')
        originalLineNum += lines.length
        suggestedLineNum += lines.length
      }
    }

    return diffOutput.trim()
  }

  /**
   * Generate line-by-line changes
   */
  private generateLineChanges(
    originalCode: string,
    suggestedCode: string
  ): ICodeDiffLineChange[] {
    const changes = diffLines(originalCode, suggestedCode)
    const lineChanges: ICodeDiffLineChange[] = []

    let originalLineNum = 1
    let suggestedLineNum = 1

    for (const change of changes) {
      const lines = change.value.split('\n')
      // Remove empty last line if exists
      if (lines[lines.length - 1] === '') {
        lines.pop()
      }

      if (change.added) {
        // Added lines
        for (const line of lines) {
          lineChanges.push({
            lineNumber: suggestedLineNum,
            type: 'added',
            newContent: line,
          })
          suggestedLineNum++
        }
      } else if (change.removed) {
        // Removed lines
        for (const line of lines) {
          lineChanges.push({
            lineNumber: originalLineNum,
            type: 'removed',
            originalContent: line,
          })
          originalLineNum++
        }
      } else {
        // Check for modifications (lines that exist in both but changed)
        const wordChanges = diffWords(originalCode, suggestedCode)
        // For simplicity, we'll mark unchanged lines as context
        // In a more sophisticated implementation, we could detect word-level changes
        originalLineNum += lines.length
        suggestedLineNum += lines.length
      }
    }

    // Post-process to identify modified lines (lines that were removed and added at similar positions)
    const modifiedChanges: ICodeDiffLineChange[] = []
    const removedChanges: ICodeDiffLineChange[] = []
    const addedChanges: ICodeDiffLineChange[] = []

    for (const change of lineChanges) {
      if (change.type === 'removed') {
        removedChanges.push(change)
      } else if (change.type === 'added') {
        addedChanges.push(change)
      }
    }

    // Match removed and added lines that are close together as modifications
    let addedIndex = 0
    for (const removed of removedChanges) {
      if (addedIndex < addedChanges.length) {
        const added = addedChanges[addedIndex]
        // If lines are close (within 2 lines), consider it a modification
        if (Math.abs(removed.lineNumber - added.lineNumber) <= 2) {
          modifiedChanges.push({
            lineNumber: removed.lineNumber,
            type: 'modified',
            originalContent: removed.originalContent,
            newContent: added.newContent,
          })
          addedIndex++
          continue
        }
      }
      // Keep as removed
      modifiedChanges.push(removed)
    }

    // Add remaining added lines
    for (let i = addedIndex; i < addedChanges.length; i++) {
      modifiedChanges.push(addedChanges[i])
    }

    return modifiedChanges
  }

  /**
   * Apply diff to original code (accept changes)
   */
  async acceptChanges(reviewId: string): Promise<string> {
    const codeDiff = await CodeDiff.findOne({
      reviewId: toObjectIdOrThrow(reviewId, 'Review'),
    }).lean()

    if (!codeDiff) {
      throw new NotFoundError('CodeDiff')
    }

    return codeDiff.suggestedCode
  }
}

export const codeAnalysisService = new CodeAnalysisService()
