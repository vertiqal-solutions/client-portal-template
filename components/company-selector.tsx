'use client'

import { useRouter } from 'next/navigation'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Building2 } from 'lucide-react'
import Cookies from 'js-cookie'

interface CompanySelectorProps {
  companies: Array<{ id: string; name: string }>
  currentCompanyId?: string
}

export function CompanySelector({ companies, currentCompanyId }: CompanySelectorProps) {
  const router = useRouter()

  const handleCompanyChange = (value: string) => {
    if (value === 'all') {
      Cookies.remove('viewAsCompany')
    } else {
      Cookies.set('viewAsCompany', value, { expires: 7 }) // 7 days
    }
    router.refresh()
  }

  return (
    <div className="px-4 py-3 border-b border-sidebar-border">
      <label className="text-xs text-muted-foreground mb-2 block">
        Viewing as:
      </label>
      <Select
        value={currentCompanyId || 'all'}
        onValueChange={handleCompanyChange}
      >
        <SelectTrigger className="w-full">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4" />
            <SelectValue placeholder="Select company" />
          </div>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">
            <span className="font-semibold">All Companies</span>
          </SelectItem>
          {companies.map((company) => (
            <SelectItem key={company.id} value={company.id}>
              {company.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

