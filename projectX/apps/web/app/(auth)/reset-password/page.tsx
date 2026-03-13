'use client'

import { useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@workspace/ui/components/card'
import { Button } from '@workspace/ui/components/button'
import { Input } from '@workspace/ui/components/input'
import { Label } from '@workspace/ui/components/label'
import { CheckCircle2, XCircle, KeyRound } from 'lucide-react'
import { trpc } from '@/lib/trpc'

export default function ResetPasswordPage() {
  const searchParams = useSearchParams()
  const token = searchParams.get('token')

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [status, setStatus] = useState<'form' | 'success' | 'error' | 'no-token'>(
    token ? 'form' : 'no-token'
  )

  const resetMutation = trpc.auth.resetPassword.useMutation({
    onSuccess: () => {
      setStatus('success')
    },
    onError: (err) => {
      setStatus('error')
      setError(err.message || 'Failed to reset password. The token may be expired or invalid.')
    },
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }

    if (!token) {
      setStatus('no-token')
      return
    }

    try {
      await resetMutation.mutateAsync({ token, newPassword })
    } catch {
      // Handled by onError
    }
  }

  if (status === 'no-token') {
    return (
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Invalid Reset Link</CardTitle>
          <CardDescription>
            No password reset token was provided
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-4">
          <div className="flex flex-col items-center gap-3 py-4">
            <div className="rounded-full bg-yellow-500/10 p-3">
              <KeyRound className="h-12 w-12 text-yellow-600" />
            </div>
            <p className="text-sm text-muted-foreground text-center">
              The reset link appears to be invalid or incomplete. Please request a new password reset.
            </p>
            <Button asChild className="mt-2">
              <Link href="/forgot-password">Request New Reset</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (status === 'success') {
    return (
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Password Reset</CardTitle>
          <CardDescription>
            Your password has been reset successfully
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-4">
          <div className="flex flex-col items-center gap-3 py-4">
            <div className="rounded-full bg-green-500/10 p-3">
              <CheckCircle2 className="h-12 w-12 text-green-600" />
            </div>
            <p className="text-sm text-muted-foreground text-center">
              Your password has been successfully updated. You can now sign in with your new password.
            </p>
            <Button asChild className="mt-2">
              <Link href="/login">Go to Login</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (status === 'error') {
    return (
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Reset Failed</CardTitle>
          <CardDescription>
            Unable to reset your password
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-4">
          <div className="flex flex-col items-center gap-3 py-4">
            <div className="rounded-full bg-red-500/10 p-3">
              <XCircle className="h-12 w-12 text-red-600" />
            </div>
            <p className="text-sm text-muted-foreground text-center">
              {error}
            </p>
            <div className="flex gap-2 mt-2">
              <Button asChild>
                <Link href="/forgot-password">Request New Reset</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/login">Go to Login</Link>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  // Default: form state
  return (
    <Card>
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl font-heading">Set new password</CardTitle>
        <CardDescription>
          Enter your new password below
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="newPassword">New Password</Label>
            <Input
              id="newPassword"
              type="password"
              placeholder="Enter new password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={6}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Confirm Password</Label>
            <Input
              id="confirmPassword"
              type="password"
              placeholder="Confirm new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={6}
            />
          </div>
          {error && (
            <p className="text-sm text-destructive">{error}</p>
          )}
          <Button type="submit" className="w-full" disabled={resetMutation.isPending}>
            {resetMutation.isPending ? 'Resetting...' : 'Reset Password'}
          </Button>
        </form>
      </CardContent>
      <CardFooter>
        <Link href="/login" className="text-sm text-primary hover:underline">
          Back to sign in
        </Link>
      </CardFooter>
    </Card>
  )
}
