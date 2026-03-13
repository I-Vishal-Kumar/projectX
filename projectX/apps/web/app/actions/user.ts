'use server'

import { auth } from '@/lib/auth'
import { User } from '@workspace/server'

export async function updateProfile(data: {
  name?: string
  githubUsername?: string
  avatar?: string
}) {
  const session = await auth()
  if (!session?.user) {
    throw new Error('Unauthorized')
  }

  return User.findByIdAndUpdate(
    session.user.id,
    { $set: data },
    { new: true }
  ).lean()
}

