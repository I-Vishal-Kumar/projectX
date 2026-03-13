'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@workspace/ui/components/card'
import { Button } from '@workspace/ui/components/button'
import { CheckCircle2, XCircle, Loader2, Mail } from 'lucide-react'
import { trpc } from '@/lib/trpc'

export default function VerifyEmailPage() {
  const searchParams = useSearchParams()
  const token = searchParams.get('token')

  const [status, setStatus] = useState<'loading' | 'success' | 'error' | 'no-token'>('loading')
  const [errorMessage, setErrorMessage] = useState('')

  const verifyMutation = trpc.auth.verifyEmail.useMutation({
    onSuccess: () => {
      setStatus('success')
    },
    onError: (err) => {
      setStatus('error')
      setErrorMessage(err.message || 'Verification failed. The token may be expired or invalid.')
    },
  })

  useEffect(() => {
    if (!token) {
      setStatus('no-token')
      return
    }

    verifyMutation.mutate({ token })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  return (
    <Card>
      <CardHeader className="text-center">
        <CardTitle className="text-2xl">Email Verification</CardTitle>
        <CardDescription>
          {status === 'loading' && 'Verifying your email address...'}
          {status === 'success' && 'Your email has been verified'}
          {status === 'error' && 'Verification failed'}
          {status === 'no-token' && 'Missing verification token'}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-4">
        {status === 'loading' && (
          <div className="flex flex-col items-center gap-3 py-4">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">
              Please wait while we verify your email...
            </p>
          </div>
        )}

        {status === 'success' && (
          <div className="flex flex-col items-center gap-3 py-4">
            <div className="rounded-full bg-green-500/10 p-3">
              <CheckCircle2 className="h-12 w-12 text-green-600" />
            </div>
            <p className="text-sm text-muted-foreground text-center">
              Your email has been successfully verified. You can now sign in to your account.
            </p>
            <Button asChild className="mt-2">
              <Link href="/login">Go to Login</Link>
            </Button>
          </div>
        )}

        {status === 'error' && (
          <div className="flex flex-col items-center gap-3 py-4">
            <div className="rounded-full bg-red-500/10 p-3">
              <XCircle className="h-12 w-12 text-red-600" />
            </div>
            <p className="text-sm text-muted-foreground text-center">
              {errorMessage}
            </p>
            <div className="flex gap-2 mt-2">
              <Button variant="outline" asChild>
                <Link href="/login">Go to Login</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/register">Create Account</Link>
              </Button>
            </div>
          </div>
        )}

        {status === 'no-token' && (
          <div className="flex flex-col items-center gap-3 py-4">
            <div className="rounded-full bg-yellow-500/10 p-3">
              <Mail className="h-12 w-12 text-yellow-600" />
            </div>
            <p className="text-sm text-muted-foreground text-center">
              No verification token was provided. Please check your email for the verification link
              or request a new one.
            </p>
            <Button variant="outline" asChild className="mt-2">
              <Link href="/login">Go to Login</Link>
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
