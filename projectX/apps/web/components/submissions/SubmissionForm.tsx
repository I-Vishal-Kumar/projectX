'use client'

import { useState, useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { usePathname } from 'next/navigation'
import { Button } from '@workspace/ui/components/button'
import { Input } from '@workspace/ui/components/input'
import { Label } from '@workspace/ui/components/label'
import { Textarea } from '@workspace/ui/components/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@workspace/ui/components/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@workspace/ui/components/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@workspace/ui/components/select'
import { Badge } from '@workspace/ui/components/badge'
import { ScrollArea } from '@workspace/ui/components/scroll-area'
import Editor from '@monaco-editor/react'
import { useTheme } from 'next-themes'
import { Github, Loader2, Search, Unplug } from 'lucide-react'
import { trpc } from '@/lib/trpc'

const languages = [
  'javascript',
  'typescript',
  'python',
  'java',
  'cpp',
  'go',
  'rust',
  'ruby',
]

interface SubmissionFormProps {
  submissionId?: string
  initialData?: {
    title: string
    description: string
    code: string
    language: string
    githubUrl?: string
  }
}

export function SubmissionForm({ submissionId, initialData }: SubmissionFormProps) {
  const router = useRouter()
  const pathname = usePathname()
  const { theme } = useTheme()
  const [title, setTitle] = useState(initialData?.title ?? '')
  const [description, setDescription] = useState(initialData?.description ?? '')
  const [code, setCode] = useState(initialData?.code ?? '')
  const [language, setLanguage] = useState(initialData?.language ?? 'typescript')
  const [githubUrl, setGithubUrl] = useState(initialData?.githubUrl ?? '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [repoSearch, setRepoSearch] = useState('')

  // GitHub connection status
  const githubStatus = trpc.github.status.useQuery(undefined, {
    retry: false,
  })
  const githubRepos = trpc.github.repos.useQuery(undefined, {
    enabled: githubStatus.data?.connected === true,
    retry: false,
  })
  const githubDisconnect = trpc.github.disconnect.useMutation({
    onSuccess: () => {
      githubStatus.refetch()
    },
  })

  const filteredRepos = useMemo(() => {
    if (!githubRepos.data) return []
    if (!repoSearch) return githubRepos.data
    const query = repoSearch.toLowerCase()
    return githubRepos.data.filter(
      (repo) =>
        repo.name.toLowerCase().includes(query) ||
        repo.description?.toLowerCase().includes(query)
    )
  }, [githubRepos.data, repoSearch])

  const isEditMode = !!submissionId

  const createSubmission = trpc.submission.create.useMutation()
  const updateSubmission = trpc.submission.update.useMutation()

  // Populate fields when initialData arrives (e.g. async fetch)
  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title)
      setDescription(initialData.description)
      setCode(initialData.code)
      setLanguage(initialData.language)
      setGithubUrl(initialData.githubUrl ?? '')
    }
  }, [initialData])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const payload = {
        title,
        description,
        code: code || undefined,
        language,
        githubUrl: githubUrl || undefined,
      }

      if (isEditMode) {
        await updateSubmission.mutateAsync({
          id: submissionId,
          ...payload,
        })
        router.push(`/submissions/${submissionId}`)
      } else {
        const submission = await createSubmission.mutateAsync(payload)
        router.push(`/submissions/${submission.id}`)
      }
    } catch (err: any) {
      const message = err?.data?.zodError?.fieldErrors
        ? Object.values(err.data.zodError.fieldErrors).flat().join(', ')
        : err.message || `Failed to ${isEditMode ? 'update' : 'create'} submission.`
      setError(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Basic Information</CardTitle>
          <CardDescription>
            {isEditMode
              ? 'Update your submission details'
              : 'Provide details about your code submission'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              placeholder="e.g., React Component Optimization"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              placeholder="Describe what you're looking for feedback on..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              rows={4}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="language">Language</Label>
            <Select value={language} onValueChange={setLanguage}>
              <SelectTrigger>
                <SelectValue placeholder="Select language" />
              </SelectTrigger>
              <SelectContent>
                {languages.map((lang) => (
                  <SelectItem key={lang} value={lang}>
                    {lang.charAt(0).toUpperCase() + lang.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Code</CardTitle>
          <CardDescription>
            {isEditMode ? 'Edit your code' : 'Paste your code or import from GitHub'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="paste">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="paste">Paste Code</TabsTrigger>
              <TabsTrigger value="github">Import from GitHub</TabsTrigger>
            </TabsList>
            
            <TabsContent value="paste" className="space-y-4">
              <div className="h-[400px] border rounded-lg overflow-hidden">
                <Editor
                  height="400px"
                  language={language}
                  value={code}
                  onChange={(value) => setCode(value || '')}
                  theme={theme === 'dark' ? 'vs-dark' : 'light'}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 14,
                    lineNumbers: 'on',
                    scrollBeyondLastLine: false,
                    automaticLayout: true,
                  }}
                />
              </div>
            </TabsContent>
            
            <TabsContent value="github" className="space-y-4">
              {/* GitHub Connection Status */}
              {githubStatus.isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  <span className="ml-2 text-sm text-muted-foreground">
                    Checking GitHub connection...
                  </span>
                </div>
              ) : githubStatus.data?.connected ? (
                <div className="space-y-4">
                  {/* Connected header */}
                  <div className="flex items-center justify-between rounded-lg border p-3">
                    <div className="flex items-center gap-2">
                      <Github className="h-5 w-5" />
                      <span className="text-sm font-medium">
                        Connected as{' '}
                        <span className="font-mono">
                          @{githubStatus.data.username}
                        </span>
                      </span>
                      <Badge variant="secondary" className="text-xs">
                        Connected
                      </Badge>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => githubDisconnect.mutate()}
                      disabled={githubDisconnect.isPending}
                    >
                      <Unplug className="h-4 w-4 mr-1" />
                      Disconnect
                    </Button>
                  </div>

                  {/* Repository picker */}
                  <div className="space-y-2">
                    <Label>Select a Repository</Label>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search repositories..."
                        value={repoSearch}
                        onChange={(e) => setRepoSearch(e.target.value)}
                        className="pl-9"
                      />
                    </div>
                    {githubRepos.isLoading ? (
                      <div className="flex items-center justify-center py-6">
                        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                        <span className="ml-2 text-sm text-muted-foreground">
                          Loading repositories...
                        </span>
                      </div>
                    ) : (
                      <ScrollArea className="h-[200px] rounded-md border">
                        <div className="p-1">
                          {filteredRepos.length === 0 ? (
                            <p className="text-sm text-muted-foreground text-center py-4">
                              No repositories found
                            </p>
                          ) : (
                            filteredRepos.map((repo) => (
                              <button
                                key={repo.fullName}
                                type="button"
                                className={`w-full text-left rounded-md px-3 py-2 text-sm hover:bg-accent transition-colors ${
                                  githubUrl === repo.url
                                    ? 'bg-accent font-medium'
                                    : ''
                                }`}
                                onClick={() => setGithubUrl(repo.url)}
                              >
                                <div className="flex items-center justify-between">
                                  <span className="font-mono text-sm">
                                    {repo.name}
                                  </span>
                                  <div className="flex items-center gap-2">
                                    {repo.private && (
                                      <Badge variant="outline" className="text-xs">
                                        Private
                                      </Badge>
                                    )}
                                    {repo.language && (
                                      <span className="text-xs text-muted-foreground">
                                        {repo.language}
                                      </span>
                                    )}
                                  </div>
                                </div>
                                {repo.description && (
                                  <p className="text-xs text-muted-foreground mt-0.5 truncate">
                                    {repo.description}
                                  </p>
                                )}
                              </button>
                            ))
                          )}
                        </div>
                      </ScrollArea>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Not connected — show connect button */}
                  <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-8 gap-3">
                    <Github className="h-10 w-10 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground text-center">
                      Connect your GitHub account to browse and select repositories
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        window.location.href = `/api/github/connect?redirect=${encodeURIComponent(pathname)}`
                      }}
                    >
                      <Github className="h-4 w-4 mr-2" />
                      Connect GitHub
                    </Button>
                  </div>
                </div>
              )}

              {/* Manual URL input (always available as fallback) */}
              <div className="space-y-2 border-t pt-4">
                <Label htmlFor="githubUrl">
                  {githubStatus.data?.connected
                    ? 'Or enter a URL manually'
                    : 'GitHub Repository URL'}
                </Label>
                <Input
                  id="githubUrl"
                  placeholder="https://github.com/username/repo"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                />
                <p className="text-sm text-muted-foreground">
                  We'll import the code from your repository
                </p>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {error && (
        <p className="text-sm text-destructive">{error}</p>
      )}

      <div className="flex gap-4">
        <Button type="submit" disabled={loading}>
          {loading
            ? (isEditMode ? 'Saving...' : 'Creating...')
            : (isEditMode ? 'Save Changes' : 'Create Submission')}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => router.back()}
        >
          Cancel
        </Button>
      </div>
    </form>
  )
}
