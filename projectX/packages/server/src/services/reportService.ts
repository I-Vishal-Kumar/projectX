/**
 * Report Service
 * Content reporting: create, get my reports, get/update (admin/moderator)
 */

import { Report, User } from '../db/models/index.js'
import type { ReportEntityType, ReportReason, ReportStatus } from '../db/models/index.js'
import { validateObjectId, toObjectIdOrThrow } from '../utils/common/ids.js'
import { NotFoundError, AuthorizationError } from '../utils/common/errors.js'
import { toClient } from '../utils/converters.js'
import { UserRole } from '../types/enums.js'

export interface CreateReportInput {
  entityType: ReportEntityType
  entityId: string
  reason: ReportReason
  description: string
}

export class ReportService {
  async createReport(reporterId: string, input: CreateReportInput) {
    validateObjectId(reporterId, 'User')
    validateObjectId(input.entityId, 'Entity')

    const report = await Report.create({
      reporterId: toObjectIdOrThrow(reporterId, 'User'),
      entityType: input.entityType,
      entityId: toObjectIdOrThrow(input.entityId, input.entityType),
      reason: input.reason,
      description: input.description,
      status: 'pending',
    })

    const populated = await Report.findById(report._id)
      .populate('reporterId', 'name email')
      .lean()

    return toClient(populated!)
  }

  async getMyReports(reporterId: string, page: number = 1, limit: number = 20) {
    validateObjectId(reporterId, 'User')
    const skip = (page - 1) * limit

    const [reports, total] = await Promise.all([
      Report.find({ reporterId: toObjectIdOrThrow(reporterId, 'User') })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Report.countDocuments({ reporterId: toObjectIdOrThrow(reporterId, 'User') }),
    ])

    return {
      data: toClient(reports),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    }
  }

  async getReport(reportId: string, userId: string, userRole: string) {
    validateObjectId(reportId, 'Report')
    validateObjectId(userId, 'User')

    const report = await Report.findById(reportId)
      .populate('reporterId', 'name email')
      .populate('resolvedBy', 'name email')
      .lean()

    if (!report) throw new NotFoundError('Report')

    const reporterId = (report.reporterId as any)?._id?.toString() ?? (report.reporterId as any)?.toString()
    const isOwner = reporterId === userId
    const isAdminOrMod = userRole === UserRole.ADMIN || userRole === UserRole.MODERATOR

    if (!isOwner && !isAdminOrMod) {
      throw new AuthorizationError('Only the reporter or admin/moderator can view this report')
    }

    return toClient(report)
  }

  async updateReportStatus(
    reportId: string,
    userId: string,
    userRole: string,
    status: ReportStatus
  ) {
    validateObjectId(reportId, 'Report')
    validateObjectId(userId, 'User')

    if (userRole !== UserRole.ADMIN && userRole !== UserRole.MODERATOR) {
      throw new AuthorizationError('Only admin or moderator can update report status')
    }

    const report = await Report.findById(reportId)
    if (!report) throw new NotFoundError('Report')

    report.status = status
    if (status === 'resolved' || status === 'dismissed') {
      report.resolvedBy = toObjectIdOrThrow(userId, 'User')
      report.resolvedAt = new Date()
    }
    await report.save()

    const populated = await Report.findById(reportId)
      .populate('reporterId', 'name email')
      .populate('resolvedBy', 'name email')
      .lean()

    return toClient(populated!)
  }
}

export const reportService = new ReportService()
