import NextAuth, { type NextAuthResult } from 'next-auth'
import authConfig from './auth.config'

const nextAuth: NextAuthResult = NextAuth({
  ...authConfig,
  session: { strategy: 'jwt' },
  secret: process.env.NEXTAUTH_SECRET || 'temp-secret-for-ui-testing-only',
})

export const { handlers, signIn, signOut, auth } = nextAuth
