/**
 * Search Router
 * Handles search across submissions, reviews, and users
 */

import { z } from 'zod'
import { publicProcedure, protectedProcedure, router } from '../trpc/procedures.js'
import { searchService } from '../services/index.js'
import { toTRPCError } from '../utils/common/errors.js'
import { PAGINATION } from '../utils/common/constants.js'
import type { PaginatedResponse, ClientSubmission, ClientReview, ClientUser, ClientSubmissionTag } from '../types/client.js'

export const searchRouter = router({
  /**
   * Search submissions
   */
  searchSubmissions: publicProcedure
    .input(
      z.object({
        query: z.string().default(''),
        language: z.string().optional(),
        status: z.enum(['pending', 'in_review', 'reviewed', 'archived']).optional(),
        authorId: z.string().optional(),
        tags: z.array(z.string()).optional(),
        dateFrom: z.string().optional(), // ISO date string
        dateTo: z.string().optional(), // ISO date string
        page: z.number().min(1).default(PAGINATION.DEFAULT_PAGE),
        limit: z.number().min(1).max(PAGINATION.MAX_LIMIT).default(PAGINATION.DEFAULT_LIMIT),
      })
    )
    .query(async ({ input }) => {
      try {
        const filters = {
          language: input.language,
          status: input.status,
          authorId: input.authorId,
          tags: input.tags,
          dateFrom: input.dateFrom ? new Date(input.dateFrom) : undefined,
          dateTo: input.dateTo ? new Date(input.dateTo) : undefined,
        }

        return await searchService.searchSubmissions(
          input.query,
          filters,
          input.page,
          input.limit
        ) as PaginatedResponse<ClientSubmission>
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Search reviews
   */
  searchReviews: publicProcedure
    .input(
      z.object({
        query: z.string().default(''),
        submissionId: z.string().optional(),
        reviewerId: z.string().optional(),
        status: z.enum(['draft', 'submitted', 'accepted', 'rejected']).optional(),
        minRating: z.number().min(1).max(5).optional(),
        maxRating: z.number().min(1).max(5).optional(),
        page: z.number().min(1).default(PAGINATION.DEFAULT_PAGE),
        limit: z.number().min(1).max(PAGINATION.MAX_LIMIT).default(PAGINATION.DEFAULT_LIMIT),
      })
    )
    .query(async ({ input }) => {
      try {
        const filters = {
          submissionId: input.submissionId,
          reviewerId: input.reviewerId,
          status: input.status,
          minRating: input.minRating,
          maxRating: input.maxRating,
        }

        return await searchService.searchReviews(
          input.query,
          filters,
          input.page,
          input.limit
        ) as PaginatedResponse<ClientReview>
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Search users
   */
  searchUsers: publicProcedure
    .input(
      z.object({
        query: z.string().default(''),
        role: z.enum(['developer', 'employer', 'moderator', 'admin']).optional(),
        emailVerified: z.boolean().optional(),
        page: z.number().min(1).default(PAGINATION.DEFAULT_PAGE),
        limit: z.number().min(1).max(PAGINATION.MAX_LIMIT).default(PAGINATION.DEFAULT_LIMIT),
      })
    )
    .query(async ({ input }) => {
      try {
        const filters = {
          role: input.role,
          emailVerified: input.emailVerified,
        }

        return await searchService.searchUsers(
          input.query,
          filters,
          input.page,
          input.limit
        ) as PaginatedResponse<ClientUser>
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Autocomplete tags
   */
  autocompleteTags: publicProcedure
    .input(
      z.object({
        query: z.string().min(1),
        category: z.enum(['language', 'framework', 'topic', 'difficulty']).optional(),
        limit: z.number().min(1).max(20).default(10),
      })
    )
    .query(async ({ input }) => {
      try {
        return await searchService.autocompleteTags(
          input.query,
          input.category,
          input.limit
        )
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Autocomplete users
   */
  autocompleteUsers: publicProcedure
    .input(
      z.object({
        query: z.string().min(1),
        limit: z.number().min(1).max(20).default(10),
      })
    )
    .query(async ({ input }) => {
      try {
        return await searchService.autocompleteUsers(input.query, input.limit)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),
})
