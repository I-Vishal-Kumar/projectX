'use client'

import { useState, useMemo } from 'react'
import dynamic from 'next/dynamic'
import { useTheme } from 'next-themes'
import { Button } from '@workspace/ui/components/button'
import { Columns2, Rows2 } from 'lucide-react'
import { cn } from '@workspace/ui/lib/utils'

// Dynamically import to avoid SSR issues
const ReactDiffViewer = dynamic(() => import('react-diff-viewer-continued'), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center py-12 text-muted-foreground">
      Loading diff viewer...
    </div>
  ),
})

interface CodeDiffViewerProps {
  originalCode: string
  modifiedCode: string
  language?: string
  splitView?: boolean
  className?: string
}

export function CodeDiffViewer({
  originalCode,
  modifiedCode,
  language,
  splitView: defaultSplitView = true,
  className,
}: CodeDiffViewerProps) {
  const [splitView, setSplitView] = useState(defaultSplitView)
  const { theme: currentTheme } = useTheme()

  const isDark = currentTheme === 'dark' ||
    (currentTheme === 'system' && typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches)

  const customStyles = useMemo(() => ({
    variables: {
      dark: {
        diffViewerBackground: 'hsl(var(--background))',
        diffViewerColor: 'hsl(var(--foreground))',
        addedBackground: 'rgba(34, 197, 94, 0.1)',
        addedColor: 'hsl(var(--foreground))',
        removedBackground: 'rgba(239, 68, 68, 0.1)',
        removedColor: 'hsl(var(--foreground))',
        wordAddedBackground: 'rgba(34, 197, 94, 0.25)',
        wordRemovedBackground: 'rgba(239, 68, 68, 0.25)',
        addedGutterBackground: 'rgba(34, 197, 94, 0.15)',
        removedGutterBackground: 'rgba(239, 68, 68, 0.15)',
        gutterBackground: 'hsl(var(--muted))',
        gutterBackgroundDark: 'hsl(var(--muted))',
        highlightBackground: 'hsl(var(--accent))',
        highlightGutterBackground: 'hsl(var(--accent))',
        codeFoldGutterBackground: 'hsl(var(--muted))',
        codeFoldBackground: 'hsl(var(--muted))',
        emptyLineBackground: 'hsl(var(--muted))',
      },
      light: {
        diffViewerBackground: 'hsl(var(--background))',
        diffViewerColor: 'hsl(var(--foreground))',
        addedBackground: 'rgba(34, 197, 94, 0.08)',
        addedColor: 'hsl(var(--foreground))',
        removedBackground: 'rgba(239, 68, 68, 0.08)',
        removedColor: 'hsl(var(--foreground))',
        wordAddedBackground: 'rgba(34, 197, 94, 0.2)',
        wordRemovedBackground: 'rgba(239, 68, 68, 0.2)',
        addedGutterBackground: 'rgba(34, 197, 94, 0.12)',
        removedGutterBackground: 'rgba(239, 68, 68, 0.12)',
        gutterBackground: 'hsl(var(--muted))',
        gutterBackgroundDark: 'hsl(var(--muted))',
        highlightBackground: 'hsl(var(--accent))',
        highlightGutterBackground: 'hsl(var(--accent))',
        codeFoldGutterBackground: 'hsl(var(--muted))',
        codeFoldBackground: 'hsl(var(--muted))',
        emptyLineBackground: 'hsl(var(--muted))',
      },
    },
    line: {
      padding: '4px 8px',
      fontSize: '13px',
      fontFamily: 'var(--font-mono, ui-monospace, monospace)',
    },
    gutter: {
      padding: '4px 12px',
      fontSize: '12px',
      minWidth: '40px',
    },
    contentText: {
      fontFamily: 'var(--font-mono, ui-monospace, monospace)',
    },
  }), [])

  return (
    <div className={cn('rounded-lg border overflow-hidden', className)}>
      {/* Toolbar */}
      <div className="flex items-center justify-between border-b bg-muted/50 px-4 py-2">
        <span className="text-sm font-mono text-muted-foreground">
          {language || 'Diff View'}
        </span>
        <div className="flex items-center gap-1">
          <Button
            variant={splitView ? 'default' : 'ghost'}
            size="sm"
            className="h-7 px-2"
            onClick={() => setSplitView(true)}
            title="Side by side"
          >
            <Columns2 className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant={!splitView ? 'default' : 'ghost'}
            size="sm"
            className="h-7 px-2"
            onClick={() => setSplitView(false)}
            title="Unified"
          >
            <Rows2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Diff Content */}
      <div className="overflow-x-auto">
        <ReactDiffViewer
          oldValue={originalCode}
          newValue={modifiedCode}
          splitView={splitView}
          useDarkTheme={isDark}
          styles={customStyles}
          leftTitle="Original"
          rightTitle="Modified"
        />
      </div>
    </div>
  )
}
