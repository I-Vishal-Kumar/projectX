'use server'

import { auth } from '@/lib/auth'
import {
  scoringService,
  PointTransactionType,
  type PointTransactionTypeType,
} from '@workspace/server'

export async function awardPoints(
  amount: number,
  type: PointTransactionTypeType,
  relatedId?: string,
  description?: string
) {
  const session = await auth()
  if (!session?.user) {
    throw new Error('Unauthorized')
  }

  if (!session?.user?.id) {
    throw new Error('Unauthorized')
  }
  
  return scoringService.awardPoints(
    session.user.id,
    amount,
    type,
    relatedId,
    description
  )
}

