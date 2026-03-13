'use client'

import { useState } from 'react'
import { Button } from '@workspace/ui/components/button'
import { Textarea } from '@workspace/ui/components/textarea'
import { X } from 'lucide-react'

interface CommentFormProps {
  lineNumber?: number
  codeSnippet?: string
  onSubmit: (comment: {
    lineNumber?: number
    codeSnippet: string
    comment: string
    suggestion?: string
  }) => void
  onCancel?: () => void
}

export function CommentForm({ lineNumber, codeSnippet: codeSnippetProp, onSubmit, onCancel }: CommentFormProps) {
  const [comment, setComment] = useState('')
  const [suggestion, setSuggestion] = useState('')
  const [showSuggestion, setShowSuggestion] = useState(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!comment.trim()) return
    onSubmit({
      lineNumber,
      codeSnippet: codeSnippetProp || '',
      comment,
      suggestion: suggestion || undefined,
    })
    setComment('')
    setSuggestion('')
    setShowSuggestion(false)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-medium text-muted-foreground">
          {lineNumber ? `Line ${lineNumber}` : 'General comment'}
        </span>
        {onCancel && (
          <Button type="button" variant="ghost" size="sm" onClick={onCancel} className="h-5 w-5 p-0">
            <X className="h-3 w-3" />
          </Button>
        )}
      </div>

      {/* Code snippet display */}
      {codeSnippetProp && (
        <div className="bg-muted rounded p-2 font-mono text-[11px] leading-relaxed overflow-x-auto">
          <pre className="whitespace-pre">{codeSnippetProp}</pre>
        </div>
      )}

      <Textarea
        placeholder="Add a comment..."
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        required
        rows={3}
        className="text-sm resize-none"
      />

      {/* Suggestion toggle and textarea */}
      {!showSuggestion ? (
        <button
          type="button"
          onClick={() => setShowSuggestion(true)}
          className="text-xs text-primary hover:underline"
        >
          + Add a code suggestion
        </button>
      ) : (
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Suggested code</span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setShowSuggestion(false)
                setSuggestion('')
              }}
              className="h-5 w-5 p-0"
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
          <Textarea
            placeholder="Suggest replacement code..."
            value={suggestion}
            onChange={(e) => setSuggestion(e.target.value)}
            rows={3}
            className="text-sm resize-none font-mono"
          />
        </div>
      )}

      <div className="flex justify-end pt-1">
        <Button type="submit" size="sm" className="h-7 text-xs" disabled={!comment.trim()}>
          Submit
        </Button>
      </div>
    </form>
  )
}
