'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { format, subMonths, startOfMonth } from 'date-fns'

export function MonthFilter({ currentMonth }: { currentMonth?: string }) {
  const router = useRouter()
  const searchParams = useSearchParams()

  // Generate last 12 months
  const months = Array.from({ length: 12 }, (_, i) => {
    const date = subMonths(startOfMonth(new Date()), i)
    return {
      value: format(date, 'yyyy-MM'),
      label: format(date, 'MMMM yyyy'),
    }
  })

  const handleMonthChange = (value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value === 'all') {
      params.delete('month')
    } else {
      params.set('month', value)
    }
    router.push(`/time-tracking?${params.toString()}`)
  }

  return (
    <Select
      value={currentMonth || 'all'}
      onValueChange={handleMonthChange}
    >
      <SelectTrigger className="w-[200px]">
        <SelectValue placeholder="All time" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">All time</SelectItem>
        {months.map((month) => (
          <SelectItem key={month.value} value={month.value}>
            {month.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

