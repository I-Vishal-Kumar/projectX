import { SubmissionDetail } from '@/components/submissions/SubmissionDetail'

export default async function SubmissionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="p-6">
      <SubmissionDetail submissionId={(await params).id} />
    </div>
  )
}

