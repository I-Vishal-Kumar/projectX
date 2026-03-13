/**
 * Message Service
 * Direct messaging: send, conversations, mark read, delete
 */

import { Message, User } from '../db/models/index.js'
import { validateObjectId, toObjectIdOrThrow } from '../utils/common/ids.js'
import { NotFoundError, AuthorizationError } from '../utils/common/errors.js'
import { toClient } from '../utils/converters.js'
import type { ClientMessage } from '../types/client.js'

export interface SendMessageInput {
  recipientId: string
  subject?: string
  content: string
  relatedSubmissionId?: string
  relatedReviewId?: string
}

export class MessageService {
  async sendMessage(senderId: string, input: SendMessageInput): Promise<ClientMessage> {
    validateObjectId(senderId, 'User')
    validateObjectId(input.recipientId, 'User')

    const recipient = await User.findById(input.recipientId).lean()
    if (!recipient) throw new NotFoundError('Recipient')

    const msg = await Message.create({
      senderId: toObjectIdOrThrow(senderId, 'User'),
      recipientId: toObjectIdOrThrow(input.recipientId, 'User'),
      subject: input.subject,
      content: input.content,
      relatedSubmissionId: input.relatedSubmissionId
        ? toObjectIdOrThrow(input.relatedSubmissionId, 'Submission')
        : undefined,
      relatedReviewId: input.relatedReviewId
        ? toObjectIdOrThrow(input.relatedReviewId, 'Review')
        : undefined,
      read: false,
    })

    const populated = await Message.findById(msg._id)
      .populate('senderId', 'name email avatar')
      .populate('recipientId', 'name email avatar')
      .lean()

    return toClient<ClientMessage>(populated!)
  }

  async getConversations(userId: string, page: number = 1, limit: number = 20) {
    validateObjectId(userId, 'User')
    const userObjId = toObjectIdOrThrow(userId, 'User')

    const received = await Message.aggregate<{ _id: unknown; lastAt: Date; unread: number }>([
      { $match: { recipientId: userObjId } },
      {
        $group: {
          _id: '$senderId',
          lastAt: { $max: '$createdAt' },
          unread: { $sum: { $cond: ['$read', 0, 1] } },
        },
      },
    ])

    const sent = await Message.aggregate<{ _id: unknown; lastAt: Date }>([
      { $match: { senderId: userObjId } },
      { $group: { _id: '$recipientId', lastAt: { $max: '$createdAt' } } },
    ])

    const byPartner = new Map<string, { lastAt: Date; unread: number }>()
    for (const r of received) {
      const id = (r._id as any).toString()
      byPartner.set(id, { lastAt: r.lastAt, unread: r.unread })
    }
    for (const s of sent) {
      const id = (s._id as any).toString()
      const existing = byPartner.get(id)
      if (!existing || s.lastAt > existing.lastAt) {
        byPartner.set(id, { lastAt: s.lastAt, unread: existing?.unread ?? 0 })
      }
    }

    const sorted = Array.from(byPartner.entries())
      .sort((a, b) => b[1].lastAt.getTime() - a[1].lastAt.getTime())
    const total = sorted.length
    const skip = (page - 1) * limit
    const slice = sorted.slice(skip, skip + limit)
    const partnerIds = slice.map(([id]) => id)

    const partners = await User.find({
      _id: { $in: partnerIds.map((id) => toObjectIdOrThrow(id, 'User')) },
    })
      .select('name email avatar')
      .lean()
    const partnerMap = new Map(partners.map((p) => [(p as any)._id.toString(), p]))

    // Fetch last message for each conversation partner
    const lastMessages = await Promise.all(
      partnerIds.map((partnerId) =>
        Message.findOne({
          $or: [
            { senderId: userObjId, recipientId: toObjectIdOrThrow(partnerId, 'User') },
            { senderId: toObjectIdOrThrow(partnerId, 'User'), recipientId: userObjId },
          ],
        })
          .sort({ createdAt: -1 })
          .select('content senderId')
          .lean()
      )
    )
    const lastMsgMap = new Map(
      partnerIds.map((id, i) => [id, lastMessages[i]])
    )

    const conversations = slice.map(([id, data]) => {
      const lastMsg = lastMsgMap.get(id)
      const lastContent = lastMsg?.content
        ? lastMsg.content.length > 80
          ? lastMsg.content.slice(0, 80) + '…'
          : lastMsg.content
        : undefined
      return {
        partner: toClient(partnerMap.get(id)),
        lastAt: data.lastAt,
        unread: data.unread,
        lastMessage: lastContent,
        lastMessageIsOwn: lastMsg ? lastMsg.senderId.toString() === userId : undefined,
      }
    })

    return {
      conversations,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    }
  }

  async getConversation(
    userId: string,
    otherUserId: string,
    page: number = 1,
    limit: number = 50
  ) {
    validateObjectId(userId, 'User')
    validateObjectId(otherUserId, 'User')
    const skip = (page - 1) * limit

    const [messages, total] = await Promise.all([
      Message.find({
        $or: [
          { senderId: toObjectIdOrThrow(userId, 'User'), recipientId: toObjectIdOrThrow(otherUserId, 'User') },
          { senderId: toObjectIdOrThrow(otherUserId, 'User'), recipientId: toObjectIdOrThrow(userId, 'User') },
        ],
      })
        .populate('senderId', 'name email avatar')
        .populate('recipientId', 'name email avatar')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Message.countDocuments({
        $or: [
          { senderId: toObjectIdOrThrow(userId, 'User'), recipientId: toObjectIdOrThrow(otherUserId, 'User') },
          { senderId: toObjectIdOrThrow(otherUserId, 'User'), recipientId: toObjectIdOrThrow(userId, 'User') },
        ],
      }),
    ])

    return {
      messages: toClient<ClientMessage[]>(messages.reverse()),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    }
  }

  async markAsRead(messageId: string, userId: string): Promise<void> {
    validateObjectId(messageId, 'Message')
    validateObjectId(userId, 'User')

    const msg = await Message.findById(messageId).lean()
    if (!msg) throw new NotFoundError('Message')
    if (msg.recipientId.toString() !== userId) {
      throw new AuthorizationError('Not the recipient')
    }

    await Message.findByIdAndUpdate(messageId, { read: true, readAt: new Date() })
  }

  async getUnreadCount(userId: string): Promise<number> {
    validateObjectId(userId, 'User')
    return Message.countDocuments({
      recipientId: toObjectIdOrThrow(userId, 'User'),
      read: false,
    })
  }

  async deleteMessage(messageId: string, userId: string): Promise<void> {
    validateObjectId(messageId, 'Message')
    validateObjectId(userId, 'User')

    const msg = await Message.findById(messageId).lean()
    if (!msg) throw new NotFoundError('Message')
    const senderId = msg.senderId.toString()
    if (senderId !== userId) {
      throw new AuthorizationError('Only the sender can delete this message')
    }

    await Message.findByIdAndDelete(messageId)
  }
}

export const messageService = new MessageService()
