import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { connectDB, User } from '@workspace/server'
import axios from 'axios'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.redirect(new URL('/login', req.url))
  }

  const code = req.nextUrl.searchParams.get('code')
  const stateParam = req.nextUrl.searchParams.get('state')

  if (!code || !stateParam) {
    return NextResponse.redirect(new URL('/settings?error=github_missing_params', req.url))
  }

  let state: { userId: string; redirect: string }
  try {
    state = JSON.parse(stateParam)
  } catch {
    return NextResponse.redirect(new URL('/settings?error=github_invalid_state', req.url))
  }

  // Verify the state userId matches the session user
  if (state.userId !== session.user.id) {
    return NextResponse.redirect(new URL('/settings?error=github_state_mismatch', req.url))
  }

  try {
    // Exchange code for access token
    const tokenResponse = await axios.post(
      'https://github.com/login/oauth/access_token',
      {
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code,
      },
      {
        headers: { Accept: 'application/json' },
      }
    )

    const accessToken = tokenResponse.data.access_token
    if (!accessToken) {
      return NextResponse.redirect(
        new URL(`${state.redirect}?error=github_no_token`, req.url)
      )
    }

    // Fetch GitHub username
    const userResponse = await axios.get('https://api.github.com/user', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/vnd.github.v3+json',
      },
    })

    const githubUsername = userResponse.data.login

    // Store in DB
    await connectDB()
    await User.findByIdAndUpdate(session.user.id, {
      githubAccessToken: accessToken,
      githubUsername,
    })

    return NextResponse.redirect(
      new URL(`${state.redirect}?github=connected`, req.url)
    )
  } catch {
    return NextResponse.redirect(
      new URL(`${state.redirect}?error=github_oauth_failed`, req.url)
    )
  }
}
