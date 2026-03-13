'use client'

import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@workspace/ui/components/card'
import { Button } from '@workspace/ui/components/button'
import { AlertTriangle } from 'lucide-react'

const errorMessages: Record<string, string> = {
  Configuration: 'There is a problem with the server configuration. Please contact support.',
  AccessDenied: 'You do not have permission to sign in.',
  Verification: 'The verification link may have expired or already been used.',
  OAuthSignin: 'There was a problem connecting to the OAuth provider. Please try again.',
  OAuthCallback: 'There was a problem processing the authentication callback.',
  OAuthCreateAccount: 'Could not create an account with the OAuth provider.',
  EmailCreateAccount: 'Could not create an account with the provided email.',
  Callback: 'There was an unexpected error during authentication.',
  OAuthAccountNotLinked: 'This email is already associated with another sign-in method. Please sign in using your original method.',
  EmailSignin: 'The email could not be sent. Please try again later.',
  CredentialsSignin: 'The provided credentials are invalid. Please check your email and password.',
  SessionRequired: 'You must be signed in to access this page.',
  Default: 'An unexpected authentication error occurred. Please try again.',
}

export default function AuthErrorPage() {
  const searchParams = useSearchParams()
  const errorCode = searchParams.get('error') || 'Default'

  const errorMessage = errorMessages[errorCode] || errorMessages.Default

  return (
    <Card>
      <CardHeader className="text-center">
        <CardTitle className="text-2xl">Authentication Error</CardTitle>
        <CardDescription>
          Something went wrong during sign in
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-4">
        <div className="rounded-full bg-red-500/10 p-3">
          <AlertTriangle className="h-12 w-12 text-red-600" />
        </div>

        <div className="text-center space-y-2">
          <p className="text-sm text-muted-foreground">
            {errorMessage}
          </p>
          {errorCode !== 'Default' && (
            <p className="text-xs text-muted-foreground/60">
              Error code: {errorCode}
            </p>
          )}
        </div>

        <div className="flex gap-2 mt-4">
          <Button asChild>
            <Link href="/login">Try Again</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/">Go Home</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
