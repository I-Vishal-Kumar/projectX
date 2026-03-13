'use client'

import { useRef, useState } from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@workspace/ui/components/avatar'
import { Button } from '@workspace/ui/components/button'
import { trpc } from '@/lib/trpc'
import { Camera, Loader2, CheckCircle2 } from 'lucide-react'
import { cn } from '@workspace/ui/lib/utils'

interface AvatarUploadProps {
  currentAvatar?: string
  userName?: string
  className?: string
}

export function AvatarUpload({ currentAvatar, userName, className }: AvatarUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const utils = trpc.useUtils()

  const updateAvatarMutation = trpc.user.updateAvatar.useMutation({
    onSuccess: () => {
      utils.user.getProfile.invalidate()
      setSuccess(true)
      setPreview(null)
      setTimeout(() => setSuccess(false), 3000)
    },
    onError: (err) => {
      setError(err.message)
    },
  })

  function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return

    setError(null)

    // Validate on client side
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    if (!allowedTypes.includes(file.type)) {
      setError('Please select a JPEG, PNG, WebP, or GIF image')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be smaller than 5MB')
      return
    }

    // Generate preview
    const reader = new FileReader()
    reader.onload = (e) => {
      setPreview(e.target?.result as string)
    }
    reader.readAsDataURL(file)
  }

  async function handleUpload() {
    const file = fileInputRef.current?.files?.[0]
    if (!file) return

    setUploading(true)
    setError(null)

    try {
      const formData = new FormData()
      formData.append('avatar', file)

      const response = await fetch('/api/upload/avatar', {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Upload failed')
      }

      // Update avatar URL via tRPC
      updateAvatarMutation.mutate({ avatarUrl: data.url })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setUploading(false)
      // Reset the file input
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  function handleCancel() {
    setPreview(null)
    setError(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const displayAvatar = preview || currentAvatar
  const isProcessing = uploading || updateAvatarMutation.isPending

  return (
    <div className={cn('flex items-center gap-6', className)}>
      {/* Avatar with overlay */}
      <div className="relative group">
        <Avatar className="h-20 w-20">
          <AvatarImage src={displayAvatar} alt={userName} />
          <AvatarFallback className="text-xl">{userName?.[0] ?? '?'}</AvatarFallback>
        </Avatar>
        <button
          type="button"
          className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
          onClick={() => fileInputRef.current?.click()}
          disabled={isProcessing}
        >
          <Camera className="h-5 w-5 text-white" />
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={handleFileSelect}
      />

      <div className="flex-1 space-y-2">
        <div>
          <p className="text-sm font-medium">Profile Photo</p>
          <p className="text-xs text-muted-foreground">JPEG, PNG, WebP, or GIF. Max 5MB.</p>
        </div>

        {preview ? (
          <div className="flex gap-2">
            <Button size="sm" onClick={handleUpload} disabled={isProcessing}>
              {isProcessing && <Loader2 className="mr-2 h-3 w-3 animate-spin" />}
              Upload
            </Button>
            <Button size="sm" variant="ghost" onClick={handleCancel} disabled={isProcessing}>
              Cancel
            </Button>
          </div>
        ) : (
          <Button
            size="sm"
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            disabled={isProcessing}
          >
            Change Photo
          </Button>
        )}

        {success && (
          <p className="text-xs text-green-600 dark:text-green-400 flex items-center gap-1">
            <CheckCircle2 className="h-3 w-3" />
            Avatar updated!
          </p>
        )}

        {error && (
          <p className="text-xs text-red-500">{error}</p>
        )}
      </div>
    </div>
  )
}
