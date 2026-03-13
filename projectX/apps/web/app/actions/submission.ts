'use server'

import { auth } from '@/lib/auth'
import {
  submissionService,
  SubmissionStatus,
  type SubmissionStatusType,
} from '@workspace/server'

export async function createSubmission(data: {
  title: string
  description: string
  code: string
  language: string
  githubUrl?: string
}) {
  const session = await auth()
  if (!session?.user) {
    throw new Error('Unauthorized')
  }

  return submissionService.create({
    ...data,
    authorId: session.user.id || '',
  })
}

export async function updateSubmission(
  id: string,
  updates: {
    title?: string
    description?: string
    code?: string
    status?: SubmissionStatusType
  }
) {
  const session = await auth()
  if (!session?.user) {
    throw new Error('Unauthorized')
  }

  return submissionService.update(id, updates)
}

