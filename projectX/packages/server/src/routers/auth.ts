/**
 * Authentication Router
 * Handles user authentication, registration, and session management
 */

import { z } from 'zod'
import { publicProcedure, protectedProcedure, router } from '../trpc/procedures.js'
import { authService, type RegisterInput } from '../services/index.js'
import {
  emailSchema,
  passwordSchema,
} from '../utils/common/validation.js'
import { UserRole } from '../types/enums.js'
import { toTRPCError } from '../utils/common/errors.js'

const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  name: z.string().min(1).max(100).trim(),
  role: z.enum([UserRole.DEVELOPER, UserRole.EMPLOYER]).optional(),
})

export const authRouter = router({
  /**
   * Register a new user
   */
  register: publicProcedure
    .input(registerSchema)
    .mutation(async ({ input }) => {
      try {
        const registerInput: RegisterInput = {
          email: input.email,
          password: input.password,
          name: input.name,
          role: input.role,
        }
        return await authService.register(registerInput)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Login user
   */
  login: publicProcedure
    .input(
      z.object({
        email: emailSchema,
        password: z.string().min(1),
      })
    )
    .mutation(async ({ input }) => {
      try {
        return await authService.login({ email: input.email, password: input.password })
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Refresh access token
   */
  refreshToken: publicProcedure
    .input(
      z.object({
        refreshToken: z.string().min(1),
      })
    )
    .mutation(async ({ input }) => {
      try {
        return await authService.refreshToken(input.refreshToken)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Request email verification
   */
  requestEmailVerification: publicProcedure
    .input(
      z.object({
        userId: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      try {
        const token = await authService.generateEmailVerificationToken(input.userId)
        // In a real app, you would send an email here
        // For now, we return the token (remove this in production!)
        return { token, message: 'Verification token generated. Check your email.' }
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Verify email with token
   */
  verifyEmail: publicProcedure
    .input(
      z.object({
        token: z.string().min(1),
      })
    )
    .mutation(async ({ input }) => {
      try {
        await authService.verifyEmail(input.token)
        return { success: true, message: 'Email verified successfully' }
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Request password reset
   */
  requestPasswordReset: publicProcedure
    .input(
      z.object({
        email: emailSchema,
      })
    )
    .mutation(async ({ input }) => {
      try {
        // Always return success message for security (don't reveal if user exists)
        await authService.generatePasswordResetToken(input.email)
        return { success: true, message: 'If an account exists, a password reset email has been sent.' }
      } catch (error) {
        // Still return success for security
        return { success: true, message: 'If an account exists, a password reset email has been sent.' }
      }
    }),

  /**
   * Reset password with token
   */
  resetPassword: publicProcedure
    .input(
      z.object({
        token: z.string().min(1),
        newPassword: passwordSchema,
      })
    )
    .mutation(async ({ input }) => {
      try {
        await authService.resetPassword(input.token, input.newPassword)
        return { success: true, message: 'Password reset successfully' }
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Change password (requires authentication - should use protectedProcedure in production)
   */
  changePassword: publicProcedure
    .input(
      z.object({
        userId: z.string(),
        currentPassword: z.string().min(1),
        newPassword: passwordSchema,
      })
    )
    .mutation(async ({ input }) => {
      try {
        await authService.changePassword(
          input.userId,
          input.currentPassword,
          input.newPassword
        )
        return { success: true, message: 'Password changed successfully' }
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Get current session info
   */
  getCurrentSession: protectedProcedure.query(async ({ ctx }) => {
    return {
      user: ctx.session?.user ?? null,
      authenticated: !!ctx.session?.user,
    }
  }),

  /**
   * Revoke current session (for JWT, frontend calls signOut; this is a server-side acknowledgement)
   */
  revokeSession: protectedProcedure.mutation(async ({ ctx }) => {
    // With JWT strategy, session revocation is handled client-side via signOut().
    // This endpoint exists for API completeness and future DB-backed session support.
    return { success: true, message: 'Session revoked' }
  }),
})
