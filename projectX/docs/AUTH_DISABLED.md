# Authentication Temporarily Disabled

Authentication has been temporarily disabled to allow UI testing without setting up OAuth providers and database connections.

## What's Disabled

1. **Middleware** - Route protection is commented out
2. **NextAuth Providers** - GitHub, Google, and Credentials providers are disabled
3. **Session Provider** - Removed from Providers component
4. **Auth Hooks** - `useSession()` and `signIn()` calls are replaced with mock data

## Mock Data

The app now uses mock session data:
- **User:** John Doe
- **Email:** john.doe@example.com
- **ID:** 1

## How to Re-enable Authentication

When ready to enable authentication:

1. **Uncomment middleware** in `apps/web/middleware.ts`
2. **Uncomment providers** in `apps/web/auth.config.ts`
3. **Re-enable SessionProvider** in `apps/web/components/providers.tsx`
4. **Restore auth hooks** in:
   - `apps/web/components/layout/Header.tsx`
   - `apps/web/components/auth/LoginForm.tsx`
   - `apps/web/components/auth/OAuthButtons.tsx`
5. **Set up environment variables** (see `docs/ENV_SETUP.md`)
6. **Configure OAuth providers** (GitHub, Google)

## Current Behavior

- All routes are accessible without authentication
- Login/Register forms redirect to dashboard (no actual auth)
- Header shows mock user data
- OAuth buttons redirect to dashboard (no actual OAuth flow)

This allows you to test the entire UI without any authentication setup!

