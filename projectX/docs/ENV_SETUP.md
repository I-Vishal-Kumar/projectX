# Environment Variables Setup Guide

## Quick Start

1. Copy the example file:
   ```bash
   cp .env.example .env.local
   # or
   cp apps/web/.env.local.example apps/web/.env.local
   ```

2. Fill in your values (see below for instructions)

3. Generate a NextAuth secret:
   ```bash
   openssl rand -base64 32
   ```
   Or using Node.js:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   ```

## Required Variables

### NEXTAUTH_SECRET (Required)
- **What:** Secret key for encrypting JWT tokens
- **How to get:** Generate using the command above
- **Example:** `NEXTAUTH_SECRET=abc123xyz...`

### NEXTAUTH_URL (Required)
- **What:** Base URL of your application
- **Development:** `http://localhost:3000`
- **Production:** Your production domain (e.g., `https://projectx.com`)

### MONGODB_URI (Required)
- **What:** MongoDB connection string
- **Local:** `mongodb://localhost:27017/projectx`
- **Atlas:** `mongodb+srv://username:password@cluster.mongodb.net/projectx?retryWrites=true&w=majority`
- **How to get:** 
  - Local: Install MongoDB locally
  - Atlas: Create a free cluster at [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas)

## OAuth Providers

### GitHub OAuth (Optional but Recommended)

1. Go to [GitHub Settings > Developer settings > OAuth Apps](https://github.com/settings/developers)
2. Click "New OAuth App"
3. Fill in:
   - **Application name:** Project X (or your app name)
   - **Homepage URL:** `http://localhost:3000`
   - **Authorization callback URL:** `http://localhost:3000/api/auth/callback/github`
4. Click "Register application"
5. Copy the **Client ID** and generate a **Client Secret**
6. Add to `.env.local`:
   ```
   GITHUB_CLIENT_ID=your-client-id-here
   GITHUB_CLIENT_SECRET=your-client-secret-here
   ```

### Google OAuth (Optional)

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable Google+ API
4. Go to **APIs & Services > Credentials**
5. Click **Create Credentials > OAuth 2.0 Client ID**
6. Configure consent screen if prompted
7. Set application type to **Web application**
8. Add authorized redirect URI: `http://localhost:3000/api/auth/callback/google`
9. Copy the **Client ID** and **Client Secret**
10. Add to `.env.local`:
    ```
    GOOGLE_CLIENT_ID=your-client-id-here
    GOOGLE_CLIENT_SECRET=your-client-secret-here
    ```

## Optional Variables

### GITHUB_TOKEN
- **What:** Personal Access Token for GitHub API features
- **When needed:** For importing code from GitHub repositories
- **How to get:**
  1. Go to [GitHub Settings > Developer settings > Personal access tokens](https://github.com/settings/tokens)
  2. Click "Generate new token (classic)"
  3. Select scopes: `repo`, `read:user`
  4. Copy the token
- **Add to `.env.local`:**
  ```
  GITHUB_TOKEN=ghp_your-token-here
  ```

### WebSocket URLs
- **What:** WebSocket server URLs for real-time features
- **When needed:** When implementing real-time notifications
- **Development:** `ws://localhost:3001`
- **Production:** Your WebSocket server URL

## Environment File Priority

Next.js loads environment variables in this order (later files override earlier ones):

1. `.env`
2. `.env.local` (ignored by git)
3. `.env.development` / `.env.production`
4. `.env.development.local` / `.env.production.local` (ignored by git)

**Best Practice:** Use `.env.local` for local development secrets (this file should be in `.gitignore`)

## Security Notes

⚠️ **Never commit `.env.local` to git!**

- `.env.local` should be in `.gitignore`
- Only commit `.env.example` files
- Use different secrets for development and production
- Rotate secrets regularly in production

## Troubleshooting

### "MissingSecret" Error
- Make sure `NEXTAUTH_SECRET` is set in `.env.local`
- Generate a new secret if needed

### OAuth Not Working
- Check that callback URLs match exactly
- Verify client ID and secret are correct
- Check that OAuth apps are not in "draft" mode (Google)

### Database Connection Issues
- Verify MongoDB is running (if local)
- Check connection string format
- Ensure network access is allowed (for Atlas)

