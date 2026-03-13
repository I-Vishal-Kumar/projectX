import { TRPCError } from '@trpc/server'
import { protectedProcedure, router } from '../trpc/procedures.js'
import { User } from '../db/models/index.js'
import axios from 'axios'

export const githubRouter = router({
  status: protectedProcedure.query(async ({ ctx }) => {
    const userId = ctx.session.user.id
    const user = await User.findById(userId).select('+githubAccessToken')

    if (!user) {
      throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' })
    }

    return {
      connected: !!user.githubAccessToken,
      username: user.githubUsername || undefined,
    }
  }),

  repos: protectedProcedure.query(async ({ ctx }) => {
    const userId = ctx.session.user.id
    const user = await User.findById(userId).select('+githubAccessToken')

    if (!user?.githubAccessToken) {
      throw new TRPCError({
        code: 'PRECONDITION_FAILED',
        message: 'GitHub account not connected',
      })
    }

    try {
      const response = await axios.get('https://api.github.com/user/repos', {
        headers: {
          Authorization: `Bearer ${user.githubAccessToken}`,
          Accept: 'application/vnd.github.v3+json',
        },
        params: {
          sort: 'updated',
          per_page: 100,
          type: 'owner',
        },
      })

      return (response.data as any[]).map((repo) => ({
        name: repo.name as string,
        fullName: repo.full_name as string,
        url: repo.html_url as string,
        description: (repo.description as string) || null,
        language: (repo.language as string) || null,
        private: repo.private as boolean,
      }))
    } catch (error: any) {
      if (error.response?.status === 401) {
        // Token expired or revoked — clear it
        user.githubAccessToken = undefined
        await user.save()
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'GitHub token expired. Please reconnect your account.',
        })
      }
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch repositories from GitHub',
      })
    }
  }),

  disconnect: protectedProcedure.mutation(async ({ ctx }) => {
    const userId = ctx.session.user.id
    await User.findByIdAndUpdate(userId, {
      $unset: { githubAccessToken: 1, githubUsername: 1 },
    })
    return { success: true }
  }),
})
