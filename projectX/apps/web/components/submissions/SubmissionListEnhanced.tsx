'use client'

import { useState } from 'react'
import { Search, Filter, Plus } from 'lucide-react'
import Link from 'next/link'
import { Input } from '@workspace/ui/components/input'
import { Button } from '@workspace/ui/components/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@workspace/ui/components/select'
import { SubmissionCardEnhanced } from './SubmissionCardEnhanced'
import { trpc } from '@/lib/trpc'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { FadeIn } from '@/components/shared/FadeIn'

export function SubmissionListEnhanced() {
  const [filters, setFilters] = useState<{ status?: string; language?: string }>({})
  const [searchQuery, setSearchQuery] = useState('')
  const submissionsQuery = trpc.submission.list.useQuery({
    status: filters.status as any,
    page: 1,
    limit: 20,
  })

  const filteredSubmissions = (submissionsQuery.data?.data ?? []).filter((sub) => {
    const matchesSearch = 
      sub.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sub.description.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesStatus = !filters.status || sub.status === filters.status
    const matchesLanguage = !filters.language || sub.language === filters.language
    return matchesSearch && matchesStatus && matchesLanguage
  })

  return (
    <div className="space-y-6">
      <FadeIn>
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div>
            <h1 className="text-3xl font-heading font-bold">Submissions</h1>
            <p className="text-muted-foreground mt-1">
              Browse code submissions from the community
            </p>
          </div>
          <Button asChild>
            <Link href="/submissions/new">
              <Plus className="mr-2 h-4 w-4" />
              New Submission
            </Link>
          </Button>
        </div>
      </FadeIn>

      <FadeIn delay={0.1}>
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search submissions..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select
            value={filters.status || 'all'}
            onValueChange={(value) =>
              setFilters((prev) => ({
                ...prev,
                status: value === 'all' ? undefined : (value as any),
              }))
            }
          >
            <SelectTrigger className="w-full sm:w-[180px]">
              <Filter className="mr-2 h-4 w-4" />
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="in_review">In Review</SelectItem>
              <SelectItem value="reviewed">Reviewed</SelectItem>
              <SelectItem value="archived">Archived</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={filters.language || 'all'}
            onValueChange={(value) =>
              setFilters((prev) => ({
                ...prev,
                language: value === 'all' ? undefined : value,
              }))
            }
          >
            <SelectTrigger className="w-full sm:w-[180px]">
              <SelectValue placeholder="Filter by language" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Languages</SelectItem>
              <SelectItem value="JavaScript">JavaScript</SelectItem>
              <SelectItem value="TypeScript">TypeScript</SelectItem>
              <SelectItem value="Python">Python</SelectItem>
              <SelectItem value="Go">Go</SelectItem>
              <SelectItem value="Rust">Rust</SelectItem>
              <SelectItem value="Java">Java</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </FadeIn>

      {submissionsQuery.isLoading ? (
        <div className="flex items-center justify-center py-12">
          <LoadingSpinner size="lg" />
        </div>
      ) : filteredSubmissions.length === 0 ? (
        <FadeIn delay={0.2}>
          <div className="text-center py-12">
            <p className="text-muted-foreground">No submissions found</p>
            <Button variant="outline" className="mt-4" asChild>
              <Link href="/submissions/new">Create your first submission</Link>
            </Button>
          </div>
        </FadeIn>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredSubmissions.map((submission, index) => (
            <SubmissionCardEnhanced
              key={submission.id}
              submission={submission}
              index={index}
            />
          ))}
        </div>
      )}
    </div>
  )
}
