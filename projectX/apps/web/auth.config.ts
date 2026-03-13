import type { NextAuthConfig } from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import GitHub from 'next-auth/providers/github'
import Google from 'next-auth/providers/google'
import { z } from 'zod'
import { connectDB, User, authService } from '@workspace/server'

const authConfig: NextAuthConfig = {
  providers: [
    GitHub({
      clientId: process.env.GITHUB_CLIENT_ID,
      clientSecret: process.env.GITHUB_CLIENT_SECRET,
    }),
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
    Credentials({
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const parsedCredentials = z
          .object({ email: z.string().email(), password: z.string().min(6) })
          .safeParse(credentials)

        if (!parsedCredentials.success) return null

        const { email, password } = parsedCredentials.data

        try {
          await connectDB()
          const result = await authService.login({ email, password })

          if (!result?.user) return null

          return {
            id: result.user.id,
            email: result.user.email,
            name: result.user.name,
            role: result.user.role,
          }
        } catch {
          return null
        }
      },
    }),
  ],
  pages: {
    signIn: '/login',
    signOut: '/login',
    error: '/auth-error',
  },
  callbacks: {
    async jwt({ token, user, account, profile }) {
      // For OAuth providers, find or create a MongoDB user and use its _id
      if (account && user && (account.provider === 'github' || account.provider === 'google')) {
        await connectDB()
        const email = user.email?.toLowerCase()
        if (email) {
          let dbUser = await User.findOne({ email })
          if (!dbUser) {
            dbUser = await User.create({
              email,
              name: user.name || email.split('@')[0],
              githubUsername: account.provider === 'github' ? (profile as any)?.login : undefined,
              avatar: user.image || undefined,
              emailVerified: true,
              role: 'developer',
            })
          }
          // Store GitHub access token and username when signing in with GitHub
          if (account.provider === 'github') {
            dbUser.githubUsername = (profile as any)?.login || dbUser.githubUsername
            dbUser.githubAccessToken = account.access_token as string
            await dbUser.save()
            token.githubUsername = dbUser.githubUsername
            token.githubConnected = true
          }
          token.id = dbUser._id.toString()
          token.role = dbUser.role || 'developer'
        }
        token.provider = account.provider
      }
      // For credentials, look up user in DB to ensure we have the MongoDB _id
      // (NextAuth may assign its own UUID instead of using the id from authorize)
      if (account?.provider === 'credentials' && user) {
        await connectDB()
        const email = user.email?.toLowerCase()
        if (email) {
          const dbUser = await User.findOne({ email })
          if (dbUser) {
            token.id = dbUser._id.toString()
          } else {
            token.id = user.id
          }
        } else {
          token.id = user.id
        }
        token.role = (user as any).role || 'developer'
        token.provider = 'credentials'
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string
        ;(session.user as any).role = token.role
        ;(session.user as any).githubUsername = token.githubUsername
        ;(session.user as any).provider = token.provider
      }
      return session
    },
  },
}

export default authConfig
