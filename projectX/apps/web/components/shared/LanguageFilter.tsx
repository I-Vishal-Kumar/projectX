'use client'

import { useState } from 'react'
import { Button } from '@workspace/ui/components/button'
import { Badge } from '@workspace/ui/components/badge'

const languages = [
  'JavaScript',
  'TypeScript',
  'Python',
  'Java',
  'C++',
  'Go',
  'Rust',
  'Ruby',
]

export function LanguageFilter() {
  const [selected, setSelected] = useState<string[]>([])

  const toggleLanguage = (lang: string) => {
    setSelected((prev) =>
      prev.includes(lang)
        ? prev.filter((l) => l !== lang)
        : [...prev, lang]
    )
  }

  return (
    <div className="flex flex-wrap gap-2">
      {languages.map((lang) => (
        <Badge
          key={lang}
          variant={selected.includes(lang) ? 'default' : 'outline'}
          className="cursor-pointer"
          onClick={() => toggleLanguage(lang)}
        >
          {lang}
        </Badge>
      ))}
    </div>
  )
}

