'use client'

import { useState, useEffect, useMemo, useCallback, useRef, memo, forwardRef } from 'react'
import { Settings, MessageSquare, CheckCircle2, Plus, Star, Loader2, AlertCircle } from 'lucide-react'
import { Button } from '@workspace/ui/components/button'
import { Badge } from '@workspace/ui/components/badge'
import { Textarea } from '@workspace/ui/components/textarea'
import { FileTree } from './FileTree'
import { ReviewerAvatars } from './ReviewerAvatars'
import { CommentForm } from './CommentForm'
import { codeToHtml } from 'shiki'
import { useTheme } from 'next-themes'
import { trpc } from '@/lib/trpc'
import { useRouter } from 'next/navigation'

interface FileNode {
  name: string
  type: 'file' | 'folder'
  path: string
  children?: FileNode[]
}

interface ReviewPageProps {
  submissionId: string
  projectName?: string
}

/**
 * Parse code that may contain `// === path ===` file headers (from GitHub imports)
 * into a map of { path: content }.
 * If no headers are found, treats the entire code as a single file.
 */
function parseCodeFiles(code: string, language: string): Map<string, string> {
  const files = new Map<string, string>()
  const headerRegex = /^\/\/ === (.+?) ===$/
  const lines = code.split('\n')

  let currentPath: string | null = null
  let currentLines: string[] = []

  for (const line of lines) {
    const match = line.match(headerRegex)
    if (match) {
      if (currentPath) {
        files.set(currentPath, currentLines.join('\n').trim())
      }
      currentPath = match[1]
      currentLines = []
    } else {
      currentLines.push(line)
    }
  }

  if (currentPath) {
    files.set(currentPath, currentLines.join('\n').trim())
  }

  // No headers found — single file
  if (files.size === 0) {
    const ext = language === 'typescript' ? '.ts' : language === 'javascript' ? '.js' : language === 'python' ? '.py' : `.${language}`
    files.set(`src/main${ext}`, code)
  }

  return files
}

function buildFileTree(codeFiles: Map<string, string>): FileNode[] {
  const root: FileNode[] = []

  for (const filePath of codeFiles.keys()) {
    const parts = filePath.split('/')
    let current = root

    for (let i = 0; i < parts.length; i++) {
      const name = parts[i]
      const isFile = i === parts.length - 1
      const pathSoFar = parts.slice(0, i + 1).join('/')

      const existing = current.find((n) => n.name === name)
      if (existing) {
        if (existing.children) {
          current = existing.children
        }
      } else {
        const node: FileNode = {
          name,
          type: isFile ? 'file' : 'folder',
          path: pathSoFar,
          ...(isFile ? {} : { children: [] }),
        }
        current.push(node)
        if (!isFile && node.children) {
          current = node.children
        }
      }
    }
  }

  return root
}

function getShikiLang(language: string): string {
  const map: Record<string, string> = {
    typescript: 'typescript',
    javascript: 'javascript',
    python: 'python',
    java: 'java',
    go: 'go',
    rust: 'rust',
    cpp: 'cpp',
    c: 'c',
    csharp: 'csharp',
    ruby: 'ruby',
    php: 'php',
    swift: 'swift',
    kotlin: 'kotlin',
  }
  return map[language.toLowerCase()] || 'text'
}

/**
 * Split Shiki's full HTML output into per-line HTML strings.
 * Runs once after highlighting, so individual lines can be indexed directly.
 */
function splitHighlightedLines(html: string, lineCount: number): string[] {
  if (typeof window === 'undefined') return []

  const tempDiv = document.createElement('div')
  tempDiv.innerHTML = html

  const codeElement = tempDiv.querySelector('code')
  if (!codeElement) return []

  const children = Array.from(codeElement.childNodes)
  const lineElements: string[] = []
  let currentLineHtml = ''

  for (const child of children) {
    if (child.nodeType === Node.TEXT_NODE) {
      const text = child.textContent ?? ''
      const parts = text.split('\n')

      if (parts.length > 1) {
        currentLineHtml += parts[0]
        lineElements.push(currentLineHtml)
        currentLineHtml = ''

        for (let i = 1; i < parts.length - 1; i++) {
          lineElements.push(parts[i] ?? ' ')
        }
        currentLineHtml = parts[parts.length - 1] ?? ''
      } else {
        currentLineHtml += text
      }
    } else if (child.nodeType === Node.ELEMENT_NODE) {
      const el = child as HTMLElement
      const text = el.textContent ?? ''
      const parts = text.split('\n')

      if (parts.length > 1) {
        const firstClone = el.cloneNode(true) as HTMLElement
        firstClone.textContent = parts[0] ?? null
        currentLineHtml += firstClone.outerHTML
        lineElements.push(currentLineHtml)
        currentLineHtml = ''

        for (let i = 1; i < parts.length - 1; i++) {
          lineElements.push(parts[i] ?? ' ')
        }

        const lastClone = el.cloneNode(true) as HTMLElement
        lastClone.textContent = parts[parts.length - 1] ?? null
        currentLineHtml = lastClone.outerHTML
      } else {
        currentLineHtml += el.outerHTML
      }
    }
  }

  if (currentLineHtml) {
    lineElements.push(currentLineHtml)
  }

  while (lineElements.length < lineCount) {
    lineElements.push(' ')
  }

  return lineElements
}

/** Memoized code line row — only re-renders when its own props change. */
const CodeLine = memo(forwardRef<HTMLTableRowElement, {
  lineNumber: number
  lineHtml: string | null
  rawLine: string
  hasComment: boolean
  isCommenting: boolean
  onCommentClick: (lineNumber: number) => void
}>(function CodeLine({
  lineNumber,
  lineHtml,
  rawLine,
  hasComment,
  isCommenting,
  onCommentClick,
}, ref) {
  return (
    <tr
      ref={ref}
      className={`group ${isCommenting ? 'bg-primary/5' : ''} ${hasComment ? 'bg-yellow-500/5' : ''} hover:bg-accent/30`}
    >
      <td className="w-12 select-none border-r border-border bg-muted/30 px-4 py-1 text-right text-muted-foreground align-top sticky left-0 z-10">
        {lineNumber}
      </td>
      <td className="relative px-4 py-1 align-top group/line">
        <span className="relative inline-block">
          {lineHtml ? (
            <span
              dangerouslySetInnerHTML={{ __html: lineHtml }}
              className="whitespace-pre font-mono"
            />
          ) : (
            <code className="whitespace-pre font-mono">{rawLine || ' '}</code>
          )}

          {/* Plus icon — visible on row hover via CSS, no React state needed */}
          {!isCommenting && (
            <button
              onClick={() => onCommentClick(lineNumber)}
              className="absolute left-full ml-2 top-1/2 -translate-y-1/2 opacity-0 group-hover/line:opacity-100 transition-opacity bg-background border border-border rounded p-1 hover:bg-accent z-20 inline-flex items-center justify-center"
              title="Add comment"
            >
              <Plus className="h-4 w-4 text-muted-foreground" />
            </button>
          )}
        </span>

        {/* Comment indicator dot */}
        {(isCommenting || hasComment) && (
          <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-3 z-20">
            <div className={`w-2.5 h-2.5 rounded-full border-2 border-background ${hasComment ? 'bg-blue-500' : 'bg-red-500'}`}></div>
          </div>
        )}
      </td>
    </tr>
  )
}))

export function ReviewPage({ submissionId, projectName }: ReviewPageProps) {
  const router = useRouter()
  const { theme: currentTheme } = useTheme()

  // Fetch submission data
  const submissionQuery = trpc.submission.getById.useQuery({ id: submissionId })
  const submission = submissionQuery.data

  // Submit review mutation
  const submitReviewMutation = trpc.review.create.useMutation({
    onSuccess: (data: any) => {
      const reviewId = data?._id || data?.id
      if (reviewId) {
        router.push(`/reviews/${reviewId}`)
      } else {
        router.push(`/submissions/${submissionId}`)
      }
    },
  })

  const rawCode = submission?.code || ''
  const language = submission?.language || 'typescript'
  const title = projectName || submission?.title || 'Submission'

  const codeFiles = parseCodeFiles(rawCode, language)
  const files = buildFileTree(codeFiles)
  const filePaths = Array.from(codeFiles.keys())
  const defaultFile = filePaths[0] || 'src/main.ts'

  const [selectedFile, setSelectedFile] = useState<string>(defaultFile)

  // The code to display is the selected file's content
  const code = codeFiles.get(selectedFile) || ''
  const [commentingLine, setCommentingLine] = useState<number | null>(null)
  const [highlightedLines, setHighlightedLines] = useState<string[]>([])
  const [isHighlighting, setIsHighlighting] = useState(false)
  const [comments, setComments] = useState<
    Array<{ lineNumber?: number; codeSnippet: string; comment: string; suggestion?: string }>
  >([])

  // Overall review fields
  const [overallFeedback, setOverallFeedback] = useState('')
  const [rating, setRating] = useState(0)
  const [hoverRating, setHoverRating] = useState(0)
  const [showReviewPanel, setShowReviewPanel] = useState(false)

  // Ref for positioning the floating CommentForm
  const lineRefsMap = useRef<Map<number, HTMLTableRowElement>>(new Map())
  const codeContainerRef = useRef<HTMLDivElement>(null)

  // Update selected file when default changes
  useEffect(() => {
    setSelectedFile(defaultFile)
  }, [defaultFile])

  const lines = code.split('\n')

  // Highlight code with Shiki — pre-split into per-line HTML strings
  useEffect(() => {
    if (!code) {
      setHighlightedLines([])
      return
    }
    setIsHighlighting(true)

    const isDark = currentTheme === 'dark' ||
                   (currentTheme === 'system' && typeof window !== 'undefined' &&
                    window.matchMedia('(prefers-color-scheme: dark)').matches)
    const theme = isDark ? 'github-dark' : 'github-light'

    codeToHtml(code, {
      lang: getShikiLang(language),
      theme,
    })
      .then((html) => {
        const splitLines = splitHighlightedLines(html, code.split('\n').length)
        setHighlightedLines(splitLines)
      })
      .catch(() => {
        setHighlightedLines([])
      })
      .finally(() => {
        setIsHighlighting(false)
      })
  }, [currentTheme, code, language])

  // Pre-compute set of line numbers that have comments — O(1) lookup
  const commentedLines = useMemo(
    () => new Set(comments.filter((c) => c.lineNumber != null).map((c) => c.lineNumber!)),
    [comments]
  )

  const handleCommentSubmit = useCallback((comment: {
    lineNumber?: number
    codeSnippet: string
    comment: string
    suggestion?: string
  }) => {
    setComments((prev) => [...prev, comment])
    setCommentingLine(null)
  }, [])

  const handleLineClick = useCallback((lineNumber: number) => {
    setCommentingLine(lineNumber)
  }, [])

  const handleSubmitReview = () => {
    if (comments.length === 0 || !overallFeedback.trim() || rating === 0) return

    submitReviewMutation.mutate({
      submissionId,
      comments: comments.map((c) => ({
        lineNumber: c.lineNumber,
        codeSnippet: c.codeSnippet || ' ',
        comment: c.comment,
        suggestion: c.suggestion,
      })),
      overallFeedback,
      rating,
    })
  }

  const canSubmit = comments.length > 0 && overallFeedback.trim().length > 0 && rating > 0

  // Loading state
  if (submissionQuery.isLoading) {
    return (
      <div className="flex items-center justify-center h-screen w-screen bg-background">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Loading submission...</p>
        </div>
      </div>
    )
  }

  if (!submission) {
    return (
      <div className="flex items-center justify-center h-screen w-screen bg-background">
        <div className="flex flex-col items-center gap-3">
          <AlertCircle className="h-8 w-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Submission not found</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-screen w-screen bg-background overflow-hidden">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-3 border-b border-border bg-muted/30">
        <div className="flex items-center gap-4">
          <h1 className="text-lg font-semibold">{title}</h1>
          <Badge variant="outline">{language}</Badge>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="bg-blue-500/10 text-blue-600 border-blue-500/20">
              {comments.length} comment{comments.length !== 1 ? 's' : ''}
            </Badge>
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowReviewPanel(!showReviewPanel)}
            >
              <MessageSquare className="mr-2 h-4 w-4" />
              {showReviewPanel ? 'Hide Review' : 'Write Review'}
            </Button>
            <Button
              size="sm"
              onClick={handleSubmitReview}
              disabled={!canSubmit || submitReviewMutation.isPending}
            >
              {submitReviewMutation.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="mr-2 h-4 w-4" />
              )}
              Submit Review
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar - File Tree */}
        <aside className="w-64 border-r border-border bg-muted/20 overflow-y-auto">
          <div className="p-2">
            <FileTree
              files={files}
              selectedFile={selectedFile}
              onFileSelect={setSelectedFile}
            />
          </div>
        </aside>

        {/* Code Viewer */}
        <main className="flex-1 flex flex-col overflow-hidden relative">
          {/* File Path Bar */}
          <div className="px-4 py-2 border-b border-border bg-muted/10">
            <span className="text-sm font-mono text-muted-foreground">{selectedFile}</span>
          </div>

          {/* Code Display */}
          <div className="flex-1 overflow-auto bg-background relative" ref={codeContainerRef}>
            <div className="relative">
              <table className="w-full font-mono text-sm">
                <tbody>
                  {lines.map((line, index) => {
                    const lineNumber = index + 1
                    return (
                      <CodeLine
                        key={lineNumber}
                        ref={(el: HTMLTableRowElement | null) => {
                          if (el) lineRefsMap.current.set(lineNumber, el)
                          else lineRefsMap.current.delete(lineNumber)
                        }}
                        lineNumber={lineNumber}
                        lineHtml={!isHighlighting && highlightedLines.length > 0 ? (highlightedLines[index] ?? null) : null}
                        rawLine={line}
                        hasComment={commentedLines.has(lineNumber)}
                        isCommenting={commentingLine === lineNumber}
                        onCommentClick={handleLineClick}
                      />
                    )
                  })}
                </tbody>
              </table>

              {/* Single floating CommentForm — rendered as a full-width row below the active line */}
              {commentingLine !== null && (() => {
                const rowEl = lineRefsMap.current.get(commentingLine)
                const containerEl = codeContainerRef.current
                if (!rowEl || !containerEl) return null
                const rowRect = rowEl.getBoundingClientRect()
                const containerRect = containerEl.getBoundingClientRect()
                const top = rowRect.bottom - containerRect.top + containerEl.scrollTop
                return (
                  <div
                    className="absolute z-30 pointer-events-auto left-12 right-0 flex justify-center"
                    style={{ top }}
                  >
                    <div className="bg-card border border-border rounded-lg shadow-xl p-3 w-[32rem] mt-1">
                      <CommentForm
                        lineNumber={commentingLine}
                        codeSnippet={lines[commentingLine - 1] || ''}
                        onSubmit={handleCommentSubmit}
                        onCancel={() => setCommentingLine(null)}
                      />
                    </div>
                  </div>
                )
              })()}
            </div>
          </div>
        </main>

        {/* Review Panel (right sidebar) */}
        {showReviewPanel && (
          <aside className="w-80 border-l border-border bg-muted/10 overflow-y-auto flex flex-col">
            <div className="p-4 border-b border-border">
              <h3 className="font-semibold text-sm mb-3">Your Review</h3>

              {/* Rating */}
              <div className="mb-4">
                <label className="text-xs font-medium text-muted-foreground mb-2 block">Rating</label>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setRating(value)}
                      onMouseEnter={() => setHoverRating(value)}
                      onMouseLeave={() => setHoverRating(0)}
                      className="focus:outline-none"
                    >
                      <Star
                        className={`h-6 w-6 transition-colors ${
                          value <= (hoverRating || rating)
                            ? 'fill-yellow-400 text-yellow-400'
                            : 'text-muted-foreground'
                        }`}
                      />
                    </button>
                  ))}
                  {rating > 0 && (
                    <span className="ml-2 text-sm text-muted-foreground">{rating}/5</span>
                  )}
                </div>
              </div>

              {/* Overall Feedback */}
              <div className="mb-4">
                <label className="text-xs font-medium text-muted-foreground mb-2 block">
                  Overall Feedback
                </label>
                <Textarea
                  placeholder="Provide your overall feedback on this submission..."
                  value={overallFeedback}
                  onChange={(e) => setOverallFeedback(e.target.value)}
                  rows={4}
                  className="resize-none text-sm"
                />
              </div>
            </div>

            {/* Comments list */}
            <div className="flex-1 p-4">
              <h4 className="text-xs font-medium text-muted-foreground mb-3">
                Comments ({comments.length})
              </h4>
              {comments.length === 0 ? (
                <p className="text-xs text-muted-foreground italic">
                  Click the + icon next to a line of code to add inline comments.
                </p>
              ) : (
                <div className="space-y-3">
                  {comments.map((c, i) => (
                    <div key={i} className="rounded border p-2 text-xs space-y-1">
                      {c.lineNumber && (
                        <span className="text-muted-foreground">Line {c.lineNumber}</span>
                      )}
                      <p className="text-foreground">{c.comment}</p>
                      {c.suggestion && (
                        <p className="text-muted-foreground italic">Suggestion: {c.suggestion}</p>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-5 text-[10px] px-1"
                        onClick={() => setComments((prev) => prev.filter((_, idx) => idx !== i))}
                      >
                        Remove
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Error */}
            {submitReviewMutation.error && (
              <div className="px-4 pb-2">
                <div className="bg-red-500/10 border border-red-500/20 text-red-700 dark:text-red-400 rounded p-2 text-xs">
                  {submitReviewMutation.error.message}
                </div>
              </div>
            )}

            {/* Submit */}
            <div className="p-4 border-t border-border">
              <Button
                className="w-full"
                size="sm"
                onClick={handleSubmitReview}
                disabled={!canSubmit || submitReviewMutation.isPending}
              >
                {submitReviewMutation.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                )}
                Submit Review ({comments.length} comments)
              </Button>
              {!canSubmit && (
                <p className="text-[10px] text-muted-foreground mt-1 text-center">
                  {comments.length === 0 && 'Add at least one comment. '}
                  {rating === 0 && 'Select a rating. '}
                  {!overallFeedback.trim() && 'Write overall feedback.'}
                </p>
              )}
            </div>
          </aside>
        )}
      </div>

      {/* Footer */}
      <footer className="flex items-center justify-between px-6 py-3 border-t border-border bg-muted/30">
        <div className="flex items-center gap-4">
          <span className="text-sm text-muted-foreground">
            {language} | {lines.length} lines
          </span>
        </div>
        
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowReviewPanel(!showReviewPanel)}
          >
            <MessageSquare className="mr-2 h-4 w-4" />
            {showReviewPanel ? 'Hide Review Panel' : 'Open Review Panel'}
          </Button>
        </div>
      </footer>
    </div>
  )
}
