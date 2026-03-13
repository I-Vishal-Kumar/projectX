'use client'

import { useState } from 'react'
import { ChevronRight, ChevronDown, File, Folder } from 'lucide-react'
import { cn } from '@workspace/ui/lib/utils'

interface FileNode {
  name: string
  type: 'file' | 'folder'
  path: string
  children?: FileNode[]
}

interface FileTreeProps {
  files: FileNode[]
  selectedFile?: string
  onFileSelect?: (path: string) => void
}

function TreeNode({
  node,
  level = 0,
  selectedFile,
  onFileSelect,
}: {
  node: FileNode
  level?: number
  selectedFile?: string
  onFileSelect?: (path: string) => void
}) {
  const [isOpen, setIsOpen] = useState(true)
  const isSelected = selectedFile === node.path

  if (node.type === 'file') {
    return (
      <button
        onClick={() => onFileSelect?.(node.path)}
        className={cn(
          'flex w-full items-center gap-2 px-2 py-1 text-sm hover:bg-accent/50 rounded transition-colors',
          isSelected && 'bg-accent text-accent-foreground'
        )}
        style={{ paddingLeft: `${level * 16 + 8}px` }}
      >
        <File className="h-3.5 w-3.5 flex-shrink-0 text-muted-foreground" />
        <span className="truncate text-xs">{node.name}</span>
      </button>
    )
  }

  return (
    <div>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center gap-2 px-2 py-1 text-sm hover:bg-accent/50 rounded transition-colors"
        style={{ paddingLeft: `${level * 16 + 8}px` }}
      >
        {isOpen ? (
          <ChevronDown className="h-3.5 w-3.5 flex-shrink-0 text-muted-foreground" />
        ) : (
          <ChevronRight className="h-3.5 w-3.5 flex-shrink-0 text-muted-foreground" />
        )}
        <Folder className="h-3.5 w-3.5 flex-shrink-0 text-muted-foreground" />
        <span className="truncate text-xs">{node.name}</span>
      </button>
      {isOpen && node.children && (
        <div>
          {node.children.map((child, index) => (
            <TreeNode
              key={index}
              node={child}
              level={level + 1}
              selectedFile={selectedFile}
              onFileSelect={onFileSelect}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export function FileTree({ files, selectedFile, onFileSelect }: FileTreeProps) {
  return (
    <div className="space-y-1">
      {files.map((node, index) => (
        <TreeNode
          key={index}
          node={node}
          selectedFile={selectedFile}
          onFileSelect={onFileSelect}
        />
      ))}
    </div>
  )
}

