/**
 * Report Router
 * Content reporting: create, get my reports, get/update status (admin/moderator)
 */

import { z } from 'zod'
import { protectedProcedure, router } from '../trpc/procedures.js'
import { reportService } from '../services/index.js'
import { toTRPCError } from '../utils/common/errors.js'
import { PAGINATION } from '../utils/common/constants.js'
import { UserRole } from '../types/enums.js'
import { CreateReportInput } from '../services/reportService.js'

const reportEntityType = z.enum(['submission', 'review', 'user', 'message'])
const reportReason = z.enum(['spam', 'inappropriate', 'harassment', 'plagiarism', 'other'])
const reportStatus = z.enum(['pending', 'under_review', 'resolved', 'dismissed'])

export const reportRouter = router({
  createReport: protectedProcedure
    .input(
      z.object({
        entityType: reportEntityType,
        entityId: z.string(),
        reason: reportReason,
        description: z.string().min(1).max(2000),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) throw new Error('User ID required')
        return await reportService.createReport(userId, input as CreateReportInput)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  getMyReports: protectedProcedure
    .input(
      z.object({
        page: z.number().min(1).default(PAGINATION.DEFAULT_PAGE),
        limit: z.number().min(1).max(PAGINATION.MAX_LIMIT).default(PAGINATION.DEFAULT_LIMIT),
      })
    )
    .query(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) throw new Error('User ID required')
        return await reportService.getMyReports(userId, input.page, input.limit)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  getReport: protectedProcedure
    .input(z.object({ reportId: z.string() }))
    .query(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) throw new Error('User ID required')
        const role = (ctx.session?.user as { role?: string } | undefined)?.role ?? 'developer'
        return await reportService.getReport(input.reportId, userId, role)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  updateReportStatus: protectedProcedure
    .input(
      z.object({
        reportId: z.string(),
        status: reportStatus,
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) throw new Error('User ID required')
        const role = (ctx.session?.user as { role?: string } | undefined)?.role ?? 'developer'
        if (role !== UserRole.ADMIN && role !== UserRole.MODERATOR) {
          throw new Error('Only admin or moderator can update report status')
        }
        return await reportService.updateReportStatus(
          input.reportId,
          userId,
          role,
          input.status
        )
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),
})
