// TEMPORARILY DISABLED - Authentication middleware
// Uncomment this when ready to enable authentication

// import { auth } from './auth'
// import { NextResponse } from 'next/server'
// import type { NextRequest } from 'next/server'

// export async function middleware(request: NextRequest) {
//   // Auth temporarily disabled for UI testing
//   const session = await auth()
//   const isLoggedIn = !!session?.user
//   const isOnDashboard = request.nextUrl.pathname.startsWith('/dashboard')
//   const isOnAuth = request.nextUrl.pathname.startsWith('/login') || 
//                    request.nextUrl.pathname.startsWith('/register') ||
//                    request.nextUrl.pathname.startsWith('/forgot-password')

//   if (isOnDashboard && !isLoggedIn) {
//     return NextResponse.redirect(new URL('/login', request.url))
//   }

//   if (isOnAuth && isLoggedIn) {
//     return NextResponse.redirect(new URL('/dashboard', request.url))
//   }

//   return NextResponse.next()
// }

// export const config = {
//   matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)'],
// }

// Middleware completely disabled - no route protection

