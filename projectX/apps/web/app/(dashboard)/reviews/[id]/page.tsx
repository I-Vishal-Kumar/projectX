
import { ReviewDetailContent } from './ReviewDetailContent';

export default async function ReviewDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div className="p-6">
      <ReviewDetailContent reviewId={id} />
    </div>
  )
}

