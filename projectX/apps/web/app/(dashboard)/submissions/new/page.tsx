import { SubmissionForm } from '@/components/submissions/SubmissionForm'

export default function NewSubmissionPage() {
  return (
    <div className="container mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-heading font-bold">New Submission</h1>
        <p className="text-muted-foreground">
          Submit your code for peer review
        </p>
      </div>
      <SubmissionForm />
    </div>
  )
}

