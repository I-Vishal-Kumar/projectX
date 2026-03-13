/**
 * Follow Service
 * User following: follow, unfollow, get followers/following
 */

import { Follow, User } from '../db/models/index.js'
import { validateObjectId, toObjectIdOrThrow } from '../utils/common/ids.js'
import { NotFoundError, ConflictError } from '../utils/common/errors.js'
import { toClient } from '../utils/converters.js'
import type { ClientUser } from '../types/client.js'

export class FollowService {
  async follow(followerId: string, followingId: string): Promise<void> {
    validateObjectId(followerId, 'User')
    validateObjectId(followingId, 'User')

    if (followerId === followingId) {
      throw new ConflictError('You cannot follow yourself')
    }

    const target = await User.findById(followingId).lean()
    if (!target) throw new NotFoundError('User')

    const existing = await Follow.findOne({
      followerId: toObjectIdOrThrow(followerId, 'User'),
      followingId: toObjectIdOrThrow(followingId, 'User'),
    })

    if (existing) return

    await Follow.create({
      followerId: toObjectIdOrThrow(followerId, 'User'),
      followingId: toObjectIdOrThrow(followingId, 'User'),
    })
  }

  async unfollow(followerId: string, followingId: string): Promise<void> {
    validateObjectId(followerId, 'User')
    validateObjectId(followingId, 'User')

    await Follow.findOneAndDelete({
      followerId: toObjectIdOrThrow(followerId, 'User'),
      followingId: toObjectIdOrThrow(followingId, 'User'),
    })
  }

  async getFollowers(
    userId: string,
    page: number = 1,
    limit: number = 20
  ): Promise<{ users: ClientUser[]; total: number }> {
    validateObjectId(userId, 'User')
    const skip = (page - 1) * limit

    const [follows, total] = await Promise.all([
      Follow.find({ followingId: toObjectIdOrThrow(userId, 'User') })
        .populate('followerId', 'name email avatar')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Follow.countDocuments({ followingId: toObjectIdOrThrow(userId, 'User') }),
    ])

    const users = follows.map((f) => toClient<ClientUser>((f as any).followerId))
    return { users, total }
  }

  async getFollowing(
    userId: string,
    page: number = 1,
    limit: number = 20
  ): Promise<{ users: ClientUser[]; total: number }> {
    validateObjectId(userId, 'User')
    const skip = (page - 1) * limit

    const [follows, total] = await Promise.all([
      Follow.find({ followerId: toObjectIdOrThrow(userId, 'User') })
        .populate('followingId', 'name email avatar')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Follow.countDocuments({ followerId: toObjectIdOrThrow(userId, 'User') }),
    ])

    const users = follows.map((f) => toClient<ClientUser>((f as any).followingId))
    return { users, total }
  }

  async isFollowing(followerId: string, followingId: string): Promise<boolean> {
    validateObjectId(followerId, 'User')
    validateObjectId(followingId, 'User')

    const doc = await Follow.findOne({
      followerId: toObjectIdOrThrow(followerId, 'User'),
      followingId: toObjectIdOrThrow(followingId, 'User'),
    }).lean()

    return !!doc
  }
}

export const followService = new FollowService()
