import { z } from 'zod'
import { publicProcedure, protectedProcedure, router } from '../trpc/procedures.js'
import { submissionService, queueService, upvoteService, draftService, invitationService, githubService } from '../services/index.js'
import { SubmissionStatus } from '../types/enums.js'
import { titleSchema, descriptionSchema, codeSchema, languageSchema } from '../utils/common/validation.js'
import { toTRPCError } from '../utils/common/errors.js'
import { PAGINATION } from '../utils/common/constants.js'

export const submissionRouter = router({
  list: publicProcedure
    .input(
      z.object({
        status: z
          .enum([
            SubmissionStatus.PENDING,
            SubmissionStatus.IN_REVIEW,
            SubmissionStatus.REVIEWED,
            SubmissionStatus.ARCHIVED,
          ])
          .optional(),
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(10),
      })
    )
    .query(async ({ ctx, input }) => {
      return submissionService.list(input)
    }),

  getById: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      return submissionService.getById(input.id)
    }),

  getByUser: protectedProcedure
    .input(
      z.object({
        userId: z.string().optional(),
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(10),
      })
    )
    .query(async ({ ctx, input }) => {
      const userId = input.userId || ctx.session?.user?.id
      if (!userId) throw new Error('User ID required')
      return submissionService.list({
        authorId: userId,
        page: input.page,
        limit: input.limit,
      })
    }),

  getComparison: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const submission = await submissionService.getById(input.id)
      if (!submission) throw new Error('Submission not found')
      return {
        original: submission.originalCode || submission.code,
        revised: submission.revisedCode,
      }
    }),

  /**
   * Create a new submission
   */
  create: protectedProcedure
    .input(
      z.object({
        title: titleSchema,
        description: descriptionSchema,
        code: z.string().optional().default(''),
        language: languageSchema,
        githubUrl: z.string().url().optional(),
      }).refine(
        (data) => data.githubUrl || data.code.length >= 10,
        { message: 'Either paste code (min 10 chars) or provide a GitHub URL', path: ['code'] }
      )
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }

        let code = input.code
        // Fetch code from GitHub if URL provided and no code pasted
        if (input.githubUrl && !code) {
          code = await githubService.getRepositoryCode(input.githubUrl)
        }

        return await submissionService.create({
          authorId: userId,
          title: input.title,
          description: input.description,
          code,
          language: input.language,
          githubUrl: input.githubUrl,
        })
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Update a submission (owner only)
   */
  update: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        title: titleSchema.optional(),
        description: descriptionSchema.optional(),
        code: codeSchema.optional(),
        language: languageSchema.optional(),
        githubUrl: z.string().url().optional(),
        status: z.enum([
          SubmissionStatus.PENDING,
          SubmissionStatus.IN_REVIEW,
          SubmissionStatus.REVIEWED,
          SubmissionStatus.ARCHIVED,
        ]).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }

        const { id, ...updates } = input
        return await submissionService.update(id, userId, updates)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Delete a submission (owner only)
   */
  delete: protectedProcedure
    .input(
      z.object({
        id: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }

        await submissionService.delete(input.id, userId)
        return { success: true, message: 'Submission deleted successfully' }
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Add submission to review queue
   */
  addToQueue: protectedProcedure
    .input(
      z.object({
        submissionId: z.string(),
        priority: z.enum(['low', 'medium', 'high']).optional(),
        estimatedTimeMinutes: z.number().min(1).optional(),
        pointsReward: z.number().min(0).optional(),
        requiredSkills: z.array(z.string()).optional(),
        difficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }

        // Verify ownership
        await submissionService.checkOwnership(input.submissionId, userId)

        const { submissionId, ...options } = input
        return await queueService.addToQueue(submissionId, options)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Remove submission from review queue
   */
  removeFromQueue: protectedProcedure
    .input(
      z.object({
        submissionId: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }

        await queueService.removeFromQueue(input.submissionId, userId)
        return { success: true, message: 'Submission removed from queue successfully' }
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Upvote a submission
   */
  upvote: protectedProcedure
    .input(z.object({ submissionId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }

        return await upvoteService.upvoteSubmission(userId, input.submissionId)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Remove upvote from submission
   */
  removeUpvote: protectedProcedure
    .input(z.object({ submissionId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }

        await upvoteService.removeUpvoteSubmission(userId, input.submissionId)
        return { success: true, message: 'Upvote removed successfully' }
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Get upvotes for a submission
   */
  getUpvotes: publicProcedure
    .input(
      z.object({
        submissionId: z.string(),
        page: z.number().min(1).default(PAGINATION.DEFAULT_PAGE),
        limit: z.number().min(1).max(PAGINATION.MAX_LIMIT).default(PAGINATION.DEFAULT_LIMIT),
      })
    )
    .query(async ({ input }) => {
      try {
        return await upvoteService.getSubmissionUpvotes(
          input.submissionId,
          input.page,
          input.limit
        )
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Check if user has upvoted a submission
   */
  hasUpvoted: protectedProcedure
    .input(z.object({ submissionId: z.string() }))
    .query(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }

        return await upvoteService.hasUserUpvotedSubmission(userId, input.submissionId)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Save submission draft
   */
  saveDraft: protectedProcedure
    .input(
      z.object({
        title: z.string().optional(),
        description: z.string().optional(),
        code: z.string().optional(),
        language: z.string().optional(),
        tags: z.array(z.string()).optional(),
        githubUrl: z.string().url().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }

        return await draftService.saveDraft(userId, 'submission', input)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Get submission draft
   */
  getDraft: protectedProcedure.query(async ({ ctx }) => {
    try {
      const userId = ctx.session?.user?.id
      if (!userId) {
        throw new Error('User ID required')
      }

      return await draftService.getDraft(userId, 'submission')
    } catch (error) {
      throw toTRPCError(error as Error)
    }
  }),

  /**
   * Delete submission draft
   */
  deleteDraft: protectedProcedure
    .input(z.object({ draftId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }

        await draftService.deleteDraft(userId, input.draftId)
        return { success: true, message: 'Draft deleted successfully' }
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * List all submission drafts
   */
  listDrafts: protectedProcedure.query(async ({ ctx }) => {
    try {
      const userId = ctx.session?.user?.id
      if (!userId) {
        throw new Error('User ID required')
      }

      return await draftService.listDrafts(userId, 'submission')
    } catch (error) {
      throw toTRPCError(error as Error)
    }
  }),

  /**
   * Convert draft to submission
   */
  convertDraftToSubmission: protectedProcedure
    .input(z.object({ draftId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }

        return await draftService.convertDraftToSubmission(input.draftId, userId)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Get trending submissions (most upvotes in last 7 days)
   */
  getTrending: publicProcedure
    .input(
      z.object({
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(20),
      })
    )
    .query(async ({ input }) => {
      try {
        return await submissionService.getTrending(input.page, input.limit)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Get featured submissions (top-rated by reviews)
   */
  getFeatured: publicProcedure
    .input(
      z.object({
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(20),
      })
    )
    .query(async ({ input }) => {
      try {
        return await submissionService.getFeatured(input.page, input.limit)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Get queue position for submission (author only)
   */
  getQueuePosition: protectedProcedure
    .input(z.object({ submissionId: z.string() }))
    .query(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) throw new Error('User ID required')
        return await queueService.getQueuePosition(input.submissionId, userId)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Get submission analytics (review count, upvote count, average rating)
   */
  getSubmissionAnalytics: publicProcedure
    .input(z.object({ submissionId: z.string() }))
    .query(async ({ input }) => {
      try {
        return await submissionService.getSubmissionAnalytics(input.submissionId)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Import code from GitHub (fetch file content for form)
   */
  importFromGithub: protectedProcedure
    .input(
      z.object({
        repoUrl: z.string().url(),
        filePath: z.string().min(1),
        branch: z.string().default('main'),
      })
    )
    .mutation(async ({ input }) => {
      try {
        const code = await githubService.getFileContent(
          input.repoUrl,
          input.filePath,
          input.branch
        )
        const ext = input.filePath.split('.').pop()?.toLowerCase() ?? ''
        const languageMap: Record<string, string> = {
          ts: 'typescript',
          js: 'javascript',
          jsx: 'javascript',
          tsx: 'typescript',
          py: 'python',
          java: 'java',
          go: 'go',
          rs: 'rust',
          rb: 'ruby',
          cpp: 'cpp',
          c: 'c',
          cs: 'csharp',
          php: 'php',
          html: 'html',
          css: 'css',
        }
        const language = languageMap[ext] ?? 'javascript'
        return { code, language }
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Sync submission code from GitHub (refresh code from same repo/path)
   */
  syncWithGithub: protectedProcedure
    .input(
      z.object({
        submissionId: z.string(),
        repoUrl: z.string().url(),
        filePath: z.string().min(1),
        branch: z.string().default('main'),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) throw new Error('User ID required')
        await submissionService.checkOwnership(input.submissionId, userId)
        const code = await githubService.getFileContent(
          input.repoUrl,
          input.filePath,
          input.branch
        )
        return await submissionService.update(input.submissionId, userId, { code })
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Invite reviewers to review submission
   */
  inviteReviewers: protectedProcedure
    .input(
      z.object({
        submissionId: z.string(),
        inviteeIds: z.array(z.string()).min(1).max(10),
        message: z.string().max(1000).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }

        if (input.inviteeIds.length === 1) {
          // Single invitation
          return await invitationService.sendInvitation(
            input.submissionId,
            userId,
            input.inviteeIds[0]!,
            input.message
          )
        } else {
          // Bulk invitations
          return await invitationService.sendBulkInvitations(
            input.submissionId,
            userId,
            input.inviteeIds,
            input.message
          )
        }
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Get invitations for submission (author only)
   */
  getInvitations: protectedProcedure
    .input(z.object({ submissionId: z.string() }))
    .query(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }

        return await invitationService.getInvitationsBySubmission(input.submissionId, userId)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Cancel invitation (author only)
   */
  cancelInvitation: protectedProcedure
    .input(z.object({ invitationId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }

        await invitationService.cancelInvitation(input.invitationId, userId)
        return { success: true, message: 'Invitation cancelled successfully' }
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Update submission status (owner or admin)
   */
  updateStatus: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        status: z.enum([
          SubmissionStatus.PENDING,
          SubmissionStatus.IN_REVIEW,
          SubmissionStatus.REVIEWED,
          SubmissionStatus.ARCHIVED,
        ]),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) throw new Error('User ID required')
        return await submissionService.update(input.id, userId, { status: input.status })
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Archive a submission (owner shorthand)
   */
  archive: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) throw new Error('User ID required')
        return await submissionService.update(
          input.id,
          userId,
          { status: SubmissionStatus.ARCHIVED }
        )
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),
})

