'use client'

import { useEffect, useState } from 'react'
import { useSession, signOut } from 'next-auth/react'
import { Button } from '@workspace/ui/components/button'
import { Input } from '@workspace/ui/components/input'
import { Label } from '@workspace/ui/components/label'
import { Textarea } from '@workspace/ui/components/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@workspace/ui/components/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@workspace/ui/components/tabs'
import { Switch } from '@workspace/ui/components/switch'
import { Badge } from '@workspace/ui/components/badge'
import { Github, AlertTriangle, Loader2, CheckCircle2, Unplug } from 'lucide-react'
import { trpc } from '@/lib/trpc'
import { AvatarUpload } from '@/components/shared/AvatarUpload'

export default function SettingsPage() {
  const { data: session } = useSession()
  const userId = session?.user?.id

  const userQuery = trpc.user.getProfile.useQuery(
    { id: userId ?? '' },
    { enabled: !!userId }
  )
  const profileQuery = trpc.user.getMyProfile.useQuery(undefined, { enabled: !!userId })

  const updateSettings = trpc.user.updateSettings.useMutation()
  const updateProfile = trpc.user.updateProfile.useMutation()
  const updatePreferences = trpc.user.updatePreferences.useMutation()
  const changePasswordMutation = trpc.auth.changePassword.useMutation()
  const deleteAccountMutation = trpc.user.deleteAccount.useMutation({
    onSuccess: () => {
      signOut({ callbackUrl: '/' })
    },
  })

  // GitHub connection
  const githubStatus = trpc.github.status.useQuery(undefined, {
    enabled: !!userId,
    retry: false,
  })
  const githubDisconnect = trpc.github.disconnect.useMutation({
    onSuccess: () => {
      githubStatus.refetch()
    },
  })

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [bio, setBio] = useState('')
  const [githubUrl, setGithubUrl] = useState('')
  const [website, setWebsite] = useState('')
  const [linkedinUrl, setLinkedinUrl] = useState('')
  const [twitterUrl, setTwitterUrl] = useState('')

  const [emailNotifications, setEmailNotifications] = useState(true)
  const [pushNotifications, setPushNotifications] = useState(true)
  const [publicProfile, setPublicProfile] = useState(true)
  const [showEmail, setShowEmail] = useState(false)

  // Change password state
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordSuccess, setPasswordSuccess] = useState(false)

  // Delete account state
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deleteConfirmText, setDeleteConfirmText] = useState('')

  useEffect(() => {
    if (userQuery.data) {
      setName(userQuery.data.name ?? '')
      setEmail(userQuery.data.email ?? '')
    }
  }, [userQuery.data])

  useEffect(() => {
    if (profileQuery.data) {
      setBio(profileQuery.data.bio ?? '')
      setGithubUrl(profileQuery.data.githubUrl ?? '')
      setWebsite(profileQuery.data.website ?? '')
      setLinkedinUrl(profileQuery.data.linkedinUrl ?? '')
      setTwitterUrl(profileQuery.data.twitterUrl ?? '')
      setEmailNotifications(profileQuery.data.preferences.emailNotifications)
      setPushNotifications(profileQuery.data.preferences.pushNotifications)
      setPublicProfile(profileQuery.data.preferences.publicProfile)
      setShowEmail(profileQuery.data.preferences.showEmail)
    }
  }, [profileQuery.data])

  const isLoading = userQuery.isLoading || profileQuery.isLoading
  const isSaving =
    updateSettings.isPending || updateProfile.isPending || updatePreferences.isPending

  const handleSaveProfile = async () => {
    if (!userId) return
    await Promise.all([
      updateSettings.mutateAsync({ name, email }),
      updateProfile.mutateAsync({
        bio,
        githubUrl,
        website,
        linkedinUrl,
        twitterUrl,
      }),
    ])
  }

  const handleSavePreferences = async () => {
    if (!userId) return
    await updatePreferences.mutateAsync({
      emailNotifications,
      pushNotifications,
      publicProfile,
      showEmail,
    })
  }

  const handleChangePassword = async () => {
    if (!userId || !currentPassword || !newPassword) return
    if (newPassword !== confirmPassword) return

    try {
      await changePasswordMutation.mutateAsync({
        userId,
        currentPassword,
        newPassword,
      })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setPasswordSuccess(true)
      setTimeout(() => setPasswordSuccess(false), 4000)
    } catch {
      // error is shown via mutation state
    }
  }

  const handleDeleteAccount = async () => {
    if (deleteConfirmText !== 'DELETE') return
    deleteAccountMutation.mutate()
  }

  const passwordsMatch = newPassword === confirmPassword
  const canChangePassword = currentPassword.length > 0 && newPassword.length >= 8 && passwordsMatch

  if (!session?.user) {
    return (
      <div className="container mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-heading font-bold">Settings</h1>
          <p className="text-muted-foreground">Sign in to manage your settings.</p>
        </div>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="container mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-heading font-bold">Settings</h1>
          <p className="text-muted-foreground">Loading settings...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-heading font-bold">Settings</h1>
        <p className="text-muted-foreground">
          Manage your account settings and preferences
        </p>
      </div>

      <Tabs defaultValue="profile" className="space-y-4">
        <TabsList>
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="connected">Connected Accounts</TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <Card>
            <CardHeader>
              <CardTitle>Profile Information</CardTitle>
              <CardDescription>Update your profile details</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <AvatarUpload
                currentAvatar={userQuery.data?.avatar}
                userName={name}
              />

              <div className="border-t pt-4" />

              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="bio">Bio</Label>
                <Textarea
                  id="bio"
                  placeholder="Tell us about yourself..."
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={4}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="githubUrl">GitHub URL</Label>
                <Input
                  id="githubUrl"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="website">Website</Label>
                <Input
                  id="website"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="linkedinUrl">LinkedIn URL</Label>
                <Input
                  id="linkedinUrl"
                  value={linkedinUrl}
                  onChange={(e) => setLinkedinUrl(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="twitterUrl">Twitter URL</Label>
                <Input
                  id="twitterUrl"
                  value={twitterUrl}
                  onChange={(e) => setTwitterUrl(e.target.value)}
                />
              </div>

              <Button onClick={handleSaveProfile} disabled={isSaving}>
                {isSaving ? 'Saving...' : 'Save Changes'}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security" className="space-y-4">
          {/* Change Password */}
          <Card>
            <CardHeader>
              <CardTitle>Change Password</CardTitle>
              <CardDescription>Update your account password</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="currentPassword">Current Password</Label>
                <Input
                  id="currentPassword"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="newPassword">New Password</Label>
                <Input
                  id="newPassword"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password (min 8 characters)"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm New Password</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                />
                {confirmPassword && !passwordsMatch && (
                  <p className="text-sm text-destructive">Passwords do not match</p>
                )}
              </div>

              {passwordSuccess && (
                <div className="bg-green-500/10 border border-green-500/20 text-green-700 dark:text-green-400 rounded-lg p-3 text-sm flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4" />
                  Password changed successfully!
                </div>
              )}

              {changePasswordMutation.error && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-700 dark:text-red-400 rounded-lg p-3 text-sm">
                  {changePasswordMutation.error.message}
                </div>
              )}

              <Button
                onClick={handleChangePassword}
                disabled={!canChangePassword || changePasswordMutation.isPending}
              >
                {changePasswordMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Changing...
                  </>
                ) : (
                  'Change Password'
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Delete Account */}
          <Card className="border-destructive/50">
            <CardHeader>
              <CardTitle className="text-destructive flex items-center gap-2">
                <AlertTriangle className="h-5 w-5" />
                Danger Zone
              </CardTitle>
              <CardDescription>
                Permanently delete your account and all associated data
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {!showDeleteConfirm ? (
                <Button
                  variant="destructive"
                  onClick={() => setShowDeleteConfirm(true)}
                >
                  Delete Account
                </Button>
              ) : (
                <div className="space-y-3 rounded-lg border border-destructive/20 p-4">
                  <p className="text-sm font-medium">
                    This action is irreversible. All your data will be permanently deleted.
                  </p>
                  <div className="space-y-2">
                    <Label htmlFor="deleteConfirm">
                      Type <span className="font-mono font-bold">DELETE</span> to confirm
                    </Label>
                    <Input
                      id="deleteConfirm"
                      value={deleteConfirmText}
                      onChange={(e) => setDeleteConfirmText(e.target.value)}
                      placeholder="DELETE"
                    />
                  </div>
                  {deleteAccountMutation.error && (
                    <div className="bg-red-500/10 border border-red-500/20 text-red-700 dark:text-red-400 rounded-lg p-3 text-sm">
                      {deleteAccountMutation.error.message}
                    </div>
                  )}
                  <div className="flex gap-2">
                    <Button
                      variant="destructive"
                      onClick={handleDeleteAccount}
                      disabled={deleteConfirmText !== 'DELETE' || deleteAccountMutation.isPending}
                    >
                      {deleteAccountMutation.isPending ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Deleting...
                        </>
                      ) : (
                        'Permanently Delete Account'
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setShowDeleteConfirm(false)
                        setDeleteConfirmText('')
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications">
          <Card>
            <CardHeader>
              <CardTitle>Notification Preferences</CardTitle>
              <CardDescription>Choose what notifications you want to receive</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Email Notifications</Label>
                  <p className="text-sm text-muted-foreground">
                    Receive notifications via email
                  </p>
                </div>
                <Switch
                  checked={emailNotifications}
                  onCheckedChange={setEmailNotifications}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Push Notifications</Label>
                  <p className="text-sm text-muted-foreground">
                    Receive push notifications in the app
                  </p>
                </div>
                <Switch
                  checked={pushNotifications}
                  onCheckedChange={setPushNotifications}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Public Profile</Label>
                  <p className="text-sm text-muted-foreground">
                    Allow others to view your profile
                  </p>
                </div>
                <Switch
                  checked={publicProfile}
                  onCheckedChange={setPublicProfile}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Show Email</Label>
                  <p className="text-sm text-muted-foreground">
                    Display your email on your profile
                  </p>
                </div>
                <Switch checked={showEmail} onCheckedChange={setShowEmail} />
              </div>

              <Button onClick={handleSavePreferences} disabled={isSaving}>
                {isSaving ? 'Saving...' : 'Save Preferences'}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="connected">
          <Card>
            <CardHeader>
              <CardTitle>Connected Accounts</CardTitle>
              <CardDescription>Manage your connected OAuth accounts</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between rounded-lg border p-4">
                <div className="flex items-center gap-3">
                  <Github className="h-6 w-6" />
                  <div>
                    <p className="font-medium">GitHub</p>
                    <p className="text-sm text-muted-foreground">
                      {githubStatus.isLoading
                        ? 'Checking...'
                        : githubStatus.data?.connected
                          ? `Connected as @${githubStatus.data.username}`
                          : 'Not connected'}
                    </p>
                  </div>
                </div>
                {githubStatus.data?.connected ? (
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">Connected</Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => githubDisconnect.mutate()}
                      disabled={githubDisconnect.isPending}
                    >
                      {githubDisconnect.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Unplug className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                ) : (
                  <Button
                    variant="outline"
                    onClick={() => {
                      window.location.href = '/api/github/connect?redirect=/settings'
                    }}
                  >
                    Connect
                  </Button>
                )}
              </div>

              <div className="flex items-center justify-between rounded-lg border p-4">
                <div className="flex items-center gap-3">
                  <svg className="h-6 w-6" viewBox="0 0 24 24">
                    <path
                      fill="currentColor"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                  </svg>
                  <div>
                    <p className="font-medium">Google</p>
                    <p className="text-sm text-muted-foreground">
                      {(session as any)?.user?.provider === 'google'
                        ? 'Connected'
                        : 'Not connected'}
                    </p>
                  </div>
                </div>
                {(session as any)?.user?.provider === 'google' ? (
                  <Badge variant="secondary">Connected</Badge>
                ) : (
                  <Button
                    variant="outline"
                    onClick={() => {
                      import('next-auth/react').then(({ signIn }) =>
                        signIn('google', { callbackUrl: '/settings' })
                      )
                    }}
                  >
                    Connect
                  </Button>
                )}
              </div>

              <p className="text-xs text-muted-foreground">
                Connect your accounts to enable sign-in with GitHub or Google.
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
