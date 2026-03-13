'use client'

import React, { useState, useEffect } from 'react'
import { useTheme } from 'next-themes'
import { Button } from '@workspace/ui/components/button'
import { MessageSquare } from 'lucide-react'
import { codeToHtml } from 'shiki'

interface CodeViewerProps {
  code: string
  language: string
  onLineClick?: (lineNumber: number) => void
  commentingLine?: number | null
  CommentFormComponent?: React.ComponentType<{
    lineNumber: number
    onSubmit: (comment: {
      lineNumber?: number
      codeSnippet: string
      comment: string
      suggestion?: string
    }) => void
    onCancel: () => void
  }>
  onCommentSubmit?: (comment: {
    lineNumber?: number
    codeSnippet: string
    comment: string
    suggestion?: string
  }) => void
  onCommentCancel?: () => void
}

export function CodeViewer({
  code,
  language,
  onLineClick,
  commentingLine,
  CommentFormComponent,
  onCommentSubmit,
  onCommentCancel,
}: CodeViewerProps) {
  const [hoveredLine, setHoveredLine] = useState<number | null>(null)
  const [highlightedHtml, setHighlightedHtml] = useState<string>('')
  const [isHighlighting, setIsHighlighting] = useState(false)
  const { theme: currentTheme } = useTheme()

  // Highlight code with Shiki
  useEffect(() => {
    setIsHighlighting(true)
    
    // Determine theme based on current theme setting
    const isDark = currentTheme === 'dark' || 
                   (currentTheme === 'system' && typeof window !== 'undefined' && 
                    window.matchMedia('(prefers-color-scheme: dark)').matches)
    const theme = isDark ? 'github-dark' : 'github-light'

    // Map language to Shiki language
    const langMap: Record<string, string> = {
      typescript: 'typescript',
      javascript: 'javascript',
      python: 'python',
      java: 'java',
      cpp: 'cpp',
      'c++': 'cpp',
      go: 'go',
      rust: 'rust',
      ruby: 'ruby',
      tsx: 'tsx',
      jsx: 'jsx',
      json: 'json',
      css: 'css',
      html: 'html',
    }

    const shikiLang = langMap[language.toLowerCase()] || 'typescript'

    codeToHtml(code, {
      lang: shikiLang,
      theme,
    })
      .then((html) => {
        setHighlightedHtml(html)
      })
      .catch(() => {
        // Fallback to plain code if highlighting fails
        setHighlightedHtml('')
      })
      .finally(() => {
        setIsHighlighting(false)
      })
  }, [code, language, currentTheme])

  const lines = code.split('\n')

  // Extract line HTML from the full highlighted HTML
  const getLineHtml = (lineIndex: number): string => {
    if (!highlightedHtml) return lines[lineIndex] ?? ' '
    
    // Create a temporary element to parse the HTML
    if (typeof window === 'undefined') return lines[lineIndex] ?? ' '
    
    const tempDiv = document.createElement('div')
    tempDiv.innerHTML = highlightedHtml
    
    const codeElement = tempDiv.querySelector('code')
    if (!codeElement) return lines[lineIndex] ?? ' '
    
    // Get all child nodes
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
          // Clone element for first part
          const firstClone = el.cloneNode(true) as HTMLElement
          firstClone.textContent = parts[0] ?? null
          currentLineHtml += firstClone.outerHTML
          lineElements.push(currentLineHtml)
          currentLineHtml = ''
          
          // Add middle parts as plain text
          for (let i = 1; i < parts.length - 1; i++) {
            lineElements.push(parts[i] ?? ' ')
          }
          
          // Clone element for last part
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
    
    // Ensure we have the same number of lines
    while (lineElements.length < lines.length) {
      lineElements.push(' ')
    }
    
    return lineElements[lineIndex] ?? lines[lineIndex] ?? ' '
  }

  return (
    <div className="relative rounded-lg border bg-muted/50 overflow-hidden">
      <div className="flex items-center justify-between border-b bg-background px-4 py-2">
        <span className="text-sm font-mono text-muted-foreground">
          {language}
        </span>
      </div>

      <div className="overflow-x-auto bg-background">
        <table className="w-full font-mono text-sm">
          <tbody>
            {lines.map((line, index) => {
              const lineNumber = index + 1
              const isHovered = hoveredLine === lineNumber
              const isCommenting = commentingLine === lineNumber

              return (
                <React.Fragment key={lineNumber}>
                  <tr
                    className={`group hover:bg-accent/50 transition-colors ${
                      isCommenting ? 'bg-primary/5' : ''
                    }`}
                    onMouseEnter={() => setHoveredLine(lineNumber)}
                    onMouseLeave={() => setHoveredLine(null)}
                  >
                    <td className="w-12 select-none border-r bg-muted px-4 py-1 text-right text-muted-foreground align-top">
                      {lineNumber}
                    </td>
                    <td className="relative px-4 py-1 align-top">
                      {!isHighlighting && highlightedHtml ? (
                        <div
                          dangerouslySetInnerHTML={{
                            __html: getLineHtml(index) || line || ' ',
                          }}
                          className="whitespace-pre font-mono"
                        />
                      ) : (
                        <pre className="whitespace-pre-wrap break-all font-mono">
                          <code>{line || ' '}</code>
                        </pre>
                      )}
                      {isHovered && onLineClick && !isCommenting && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => onLineClick(lineNumber)}
                        >
                          <MessageSquare className="h-4 w-4" />
                        </Button>
                      )}
                    </td>
                  </tr>
                  {isCommenting && CommentFormComponent && (
                    <tr>
                      <td className="w-12 border-r bg-muted"></td>
                      <td className="px-4 py-4">
                        <CommentFormComponent
                          lineNumber={lineNumber}
                          onSubmit={(comment) => {
                            onCommentSubmit?.(comment)
                            setHoveredLine(null)
                          }}
                          onCancel={() => {
                            onCommentCancel?.()
                            setHoveredLine(null)
                          }}
                        />
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
