import { getCompanyAccess } from '@/lib/auth'
import { getRetainerForCompany, getTimeEntries } from '@/lib/airtable'
import { PageHeader } from '@/components/page-header'
import { DataTable } from '@/components/data-table'
import { MarkdownRenderer } from '@/components/markdown-renderer'
import { format } from 'date-fns'
import { Clock } from 'lucide-react'
import { MonthFilter } from './month-filter'
import Link from 'next/link'

interface TimeTrackingPageProps {
  searchParams: Promise<{ month?: string }>
}

export default async function TimeTrackingPage({
  searchParams,
}: TimeTrackingPageProps) {
  const params = await searchParams
  const selectedMonth = params.month

  const { companyId, isSuperAdmin } = await getCompanyAccess()
  const viewingAllCompanies = isSuperAdmin && companyId === '*'
  
  const retainer = await getRetainerForCompany(companyId, viewingAllCompanies)

  if (!retainer) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <h2 className="text-2xl font-bold">No Active Retainer</h2>
        <p className="text-muted-foreground">
          {viewingAllCompanies 
            ? 'No retainers found in the system.'
            : 'Your company does not have an active retainer at this time.'}
        </p>
      </div>
    )
  }

  const timeEntries = await getTimeEntries(retainer.id, {
    month: selectedMonth,
    isSuperAdmin: viewingAllCompanies,
  })

  const totalHours = timeEntries.reduce((sum, entry) => sum + entry.hours, 0)

  return (
    <div>
      <PageHeader
        title="Time Tracking"
        description={viewingAllCompanies ? "View all time entries across all retainers" : "View all time entries for your retainer"}
      >
        <MonthFilter currentMonth={selectedMonth} />
      </PageHeader>

      <DataTable
        data={timeEntries}
        keyExtractor={(entry) => entry.id}
        columns={[
          {
            header: 'Date',
            accessor: (entry) => entry.date
              ? format(new Date(entry.date), 'MMM dd, yyyy')
              : 'No date',
            className: 'font-medium whitespace-nowrap',
            width: '150px',
          },
          {
            header: 'Description',
            accessor: (entry) => (
              <div className="w-full overflow-hidden">
                <p className="font-medium break-words">{entry.description}</p>
                {entry.taskDescription && (
                  <div className="mt-2">
                    <MarkdownRenderer 
                      content={entry.taskDescription} 
                      className="text-sm text-muted-foreground"
                    />
                  </div>
                )}
              </div>
            ),
            width: 'auto',
          },
          {
            header: 'Type',
            accessor: (entry) => entry.itemType ? (
              <span className="text-sm text-muted-foreground">
                {entry.itemType}
              </span>
            ) : null,
            width: '150px',
          },
          {
            header: 'Hours',
            accessor: (entry) => (
              <span className="font-mono font-semibold">
                {entry.hours.toFixed(2)}
              </span>
            ),
            className: 'text-right',
            width: '100px',
          },
        ]}
        mobileCard={(entry) => (
          <>
            <div className="flex items-start justify-between gap-4 mb-2">
              <div className="flex-1 min-w-0">
                <p className="font-medium break-words">{entry.description}</p>
                <p className="text-sm text-muted-foreground">
                  {entry.date
                    ? format(new Date(entry.date), 'MMM dd, yyyy')
                    : 'No date'}
                  {entry.itemType && ` • ${entry.itemType}`}
                </p>
              </div>
              <div className="font-mono text-sm font-semibold flex-shrink-0">
                {entry.hours.toFixed(2)}h
              </div>
            </div>
            {entry.taskDescription && (
              <div className="mt-2">
                <MarkdownRenderer 
                  content={entry.taskDescription} 
                  className="text-sm text-muted-foreground"
                />
              </div>
            )}
          </>
        )}
        emptyState={
          <div className="flex flex-col items-center justify-center gap-4">
            <Clock className="h-12 w-12 text-muted-foreground" />
            <p className="text-muted-foreground text-center">
              {selectedMonth
                ? 'No time entries for this month'
                : 'No time entries yet'}
            </p>
          </div>
        }
        footer={
          <div className="flex items-center justify-between font-semibold">
            <span>Total Hours</span>
            <span className="font-mono text-lg">{totalHours.toFixed(2)}</span>
          </div>
        }
      />
    </div>
  )
}

