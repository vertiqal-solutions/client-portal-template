import { getCompanyAccess } from '@/lib/auth'
import { getInvoiceById, getTimeEntriesForInvoice } from '@/lib/airtable'
import { PageHeader } from '@/components/page-header'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DataTable } from '@/components/data-table'
import { StatusBadge } from '@/components/status-badge'
import { MarkdownRenderer } from '@/components/markdown-renderer'
import { Separator } from '@/components/ui/separator'
import { format } from 'date-fns'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { ArrowLeft } from 'lucide-react'

interface InvoiceDetailPageProps {
  params: Promise<{ id: string }>
}

export default async function InvoiceDetailPage({
  params,
}: InvoiceDetailPageProps) {
  const { id } = await params
  const { companyId, isSuperAdmin } = await getCompanyAccess()
  const viewingAllCompanies = isSuperAdmin && companyId === '*'

  const invoice = await getInvoiceById(id, companyId, viewingAllCompanies)

  if (!invoice) {
    notFound()
  }

  const timeEntries = await getTimeEntriesForInvoice(id)

  const hourlyRate = 1500 // R1,500 per hour as per plan

  return (
    <div>
      <div className="mb-6">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/invoices">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Invoices
          </Link>
        </Button>
      </div>

      <PageHeader title={invoice.invoiceNumber}>
        <StatusBadge status={invoice.status} />
      </PageHeader>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Billing Summary */}
          <Card>
            <CardHeader>
              <CardTitle>Billing Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between py-2">
                <span className="text-muted-foreground">Advance Hours</span>
                <span className="font-mono">
                  {invoice.advanceHours.toFixed(1)} × R{hourlyRate.toLocaleString()} ={' '}
                  <span className="font-semibold">
                    R{(invoice.advanceHours * hourlyRate).toLocaleString()}
                  </span>
                </span>
              </div>
              {invoice.overageHours > 0 && (
                <div className="flex items-center justify-between py-2">
                  <span className="text-muted-foreground">Overage Hours</span>
                  <span className="font-mono">
                    {invoice.overageHours.toFixed(1)} × R{hourlyRate.toLocaleString()} ={' '}
                    <span className="font-semibold">
                      R{(invoice.overageHours * hourlyRate).toLocaleString()}
                    </span>
                  </span>
                </div>
              )}
              <Separator />
              <div className="flex items-center justify-between py-2">
                <span className="font-semibold text-lg">Total</span>
                <span className="font-mono font-bold text-xl">
                  R{invoice.amountInvoiced.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <span>Total Hours</span>
                <span className="font-mono">{invoice.totalHours.toFixed(1)}h</span>
              </div>
            </CardContent>
          </Card>

          {/* Time Entries */}
          <DataTable
            title="Time Entries"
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
              <p className="text-muted-foreground text-center">
                No time entries for this invoice
              </p>
            }
            footer={
              <div className="flex items-center justify-between font-semibold">
                <span>Total Hours Used</span>
                <span className="font-mono text-lg">
                  {invoice.hoursUsed.toFixed(2)}
                </span>
              </div>
            }
          />
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Invoice Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Invoice Date</p>
                <p className="font-medium">
                  {invoice.invoiceDate
                    ? format(new Date(invoice.invoiceDate), 'PPP')
                    : 'No date'}
                </p>
              </div>
              <Separator />
              <div>
                <p className="text-sm text-muted-foreground mb-1">Status</p>
                <StatusBadge status={invoice.status} />
              </div>
              <Separator />
              <div>
                <p className="text-sm text-muted-foreground mb-1">Amount Due</p>
                <p className="font-mono font-bold text-xl">
                  R{invoice.amountInvoiced.toLocaleString()}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Hours Breakdown</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Advance Hours</span>
                <span className="font-mono font-medium">
                  {invoice.advanceHours.toFixed(1)}
                </span>
              </div>
              {invoice.overageHours > 0 && (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Overage Hours</span>
                  <span className="font-mono font-medium">
                    {invoice.overageHours.toFixed(1)}
                  </span>
                </div>
              )}
              <Separator />
              <div className="flex items-center justify-between">
                <span className="font-semibold">Total Hours</span>
                <span className="font-mono font-bold">
                  {invoice.totalHours.toFixed(1)}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
