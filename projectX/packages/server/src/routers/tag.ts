/**
 * Tag Router
 * Tags for submissions: getAllTags, getPopularTags, getTagSuggestions, createTag
 */

import { z } from 'zod'
import { publicProcedure, protectedProcedure, router } from '../trpc/procedures.js'
import { SubmissionTag } from '../db/models/index.js'
import { searchService } from '../services/index.js'
import { toTRPCError } from '../utils/common/errors.js'
import { toClient } from '../utils/converters.js'
import { PAGINATION } from '../utils/common/constants.js'
import type { ClientSubmissionTag } from '../types/client.js'

const categoryEnum = z.enum(['language', 'framework', 'topic', 'difficulty'])

export const tagRouter = router({
  getAllTags: publicProcedure
    .input(
      z.object({
        category: categoryEnum.optional(),
        page: z.number().min(1).default(PAGINATION.DEFAULT_PAGE),
        limit: z.number().min(1).max(PAGINATION.MAX_LIMIT).default(PAGINATION.DEFAULT_LIMIT),
      })
    )
    .query(async ({ input }) => {
      try {
        const query = input.category ? { category: input.category } : {}
        const skip = (input.page - 1) * input.limit
        const [tags, total] = await Promise.all([
          SubmissionTag.find(query)
            .sort({ name: 1 })
            .skip(skip)
            .limit(input.limit)
            .lean(),
          SubmissionTag.countDocuments(query),
        ])
        return {
          data: toClient<ClientSubmissionTag[]>(tags),
          pagination: {
            page: input.page,
            limit: input.limit,
            total,
            totalPages: Math.ceil(total / input.limit),
          },
        }
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  getPopularTags: publicProcedure
    .input(
      z.object({
        category: categoryEnum.optional(),
        limit: z.number().min(1).max(100).default(20),
      })
    )
    .query(async ({ input }) => {
      try {
        const query = input.category ? { category: input.category } : {}
        const tags = await SubmissionTag.find(query)
          .sort({ usageCount: -1, name: 1 })
          .limit(input.limit)
          .lean()
        return toClient<ClientSubmissionTag[]>(tags)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  getTagSuggestions: publicProcedure
    .input(
      z.object({
        query: z.string().min(1),
        category: categoryEnum.optional(),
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

  createTag: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1).max(50).trim(),
        category: categoryEnum,
        description: z.string().max(500).optional(),
      })
    )
    .mutation(async ({ input }) => {
      try {
        const tag = await searchService.getOrCreateTag(
          input.name,
          input.category,
          input.description
        )
        return toClient<ClientSubmissionTag>(tag)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),
})
