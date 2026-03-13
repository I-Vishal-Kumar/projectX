'use client'

import { use } from 'react'
import { ProfileEnhanced } from '@/components/profile/ProfileEnhanced'
import { useSession } from 'next-auth/react'

export default function ProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const { data: session } = useSession()
  const isOwnProfile = session?.user?.id === id

  return (
    <div className="p-6">
      <ProfileEnhanced userId={id} isOwnProfile={isOwnProfile} />
    </div>
  )
}

