import { getCompanyAccess } from '@/lib/auth'
import { getRetainerForCompany, getTimeEntries, getInvoices } from '@/lib/airtable'
import { calculateRetainerStats, formatHours, getPrepaidBalanceDescription } from '@/lib/retainer-calculations'
import { PageHeader } from '@/components/page-header'
import { StatCard } from '@/components/stat-card'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { StatusBadge } from '@/components/status-badge'
import { MarkdownRenderer } from '@/components/markdown-renderer'
import { Clock, DollarSign, TrendingUp, FileText, AlertCircle } from 'lucide-react'
import { format } from 'date-fns'
import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default async function DashboardPage() {
  const { company, companyId, isSuperAdmin } = await getCompanyAccess()
  
  // When viewing as specific company (even as super admin), show as that company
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

  // Get recent time entries and invoices
  const [recentTimeEntries, allInvoices, allTimeEntries] = await Promise.all([
    getTimeEntries(retainer.id, { limit: 5, isSuperAdmin: viewingAllCompanies }),
    getInvoices(retainer.id, viewingAllCompanies),
    getTimeEntries(retainer.id, { isSuperAdmin: viewingAllCompanies }),
  ])

  // Calculate retainer statistics
  const stats = calculateRetainerStats(retainer.monthlyHours, allInvoices, allTimeEntries)

  const recentInvoices = allInvoices.slice(0, 3)
  const outstandingInvoices = allInvoices.filter(
    (inv) => inv.status === 'Sent' || inv.status === 'Late'
  )
  const outstandingAmount = outstandingInvoices.reduce(
    (sum, inv) => sum + inv.amountInvoiced,
    0
  )

  const usagePercentage = stats.prepaidHoursThisMonth > 0
    ? Math.round((stats.hoursUsedThisMonth / stats.prepaidHoursThisMonth) * 100)
    : 0

  return (
    <div>
      <PageHeader
        title={`Welcome${viewingAllCompanies ? ', Admin' : `, ${company.name}`}`}
        description={viewingAllCompanies ? 'Viewing all retainer data across all companies' : 'View your retainer summary, recent activity, and invoices'}
      />

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard
          title="Monthly Retainer"
          value={formatHours(stats.monthlyAllocation)}
          description="Total hours in your plan"
          icon={Clock}
        />
        <StatCard
          title="Prepaid This Month"
          value={formatHours(stats.prepaidHoursThisMonth)}
          description="Hours already paid for"
          icon={DollarSign}
        />
        <StatCard
          title="Hours Used This Month"
          value={formatHours(stats.hoursUsedThisMonth)}
          description={`${usagePercentage}% of prepaid amount`}
          icon={TrendingUp}
        />
        <StatCard
          title={stats.prepaidBalance >= 0 ? "Prepaid Balance" : "Projected Overage"}
          value={formatHours(Math.abs(stats.prepaidBalance))}
          description={
            stats.prepaidBalance >= 0
              ? "Hours remaining from prepaid"
              : "Hours over prepaid amount"
          }
          icon={stats.prepaidBalance >= 0 ? Clock : AlertCircle}
        />
      </div>

      {/* Recent Time Entries */}
      <Card className="mb-8">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent Time Entries</CardTitle>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/time-tracking">View All</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {recentTimeEntries.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">
              No time entries yet
            </p>
          ) : (
            <div className="space-y-4">
              {recentTimeEntries.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-start justify-between border-b border-border pb-4 last:border-0 last:pb-0"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium">{entry.description}</p>
                    <p className="text-sm text-muted-foreground">
                      {entry.date ? format(new Date(entry.date), 'PPP') : 'No date'}
                      {entry.itemType && ` • ${entry.itemType}`}
                    </p>
                    {entry.taskDescription && (
                      <div className="mt-2">
                        <MarkdownRenderer 
                          content={entry.taskDescription} 
                          className="text-sm text-muted-foreground"
                        />
                      </div>
                    )}
                  </div>
                  <div className="ml-4 font-mono text-sm font-semibold flex-shrink-0">
                    {entry.hours.toFixed(1)}h
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Invoices */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent Invoices</CardTitle>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/invoices">View All</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {recentInvoices.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">
              No invoices yet
            </p>
          ) : (
            <div className="space-y-4">
              {recentInvoices.map((invoice) => (
                <Link
                  key={invoice.id}
                  href={`/invoices/${invoice.id}`}
                  className="flex items-center justify-between border-b border-border pb-4 last:border-0 last:pb-0 hover:bg-accent/50 -mx-4 px-4 rounded-lg transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <FileText className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="font-medium">{invoice.invoiceNumber}</p>
                      <p className="text-sm text-muted-foreground">
                        {invoice.invoiceDate
                          ? format(new Date(invoice.invoiceDate), 'PPP')
                          : 'No date'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="font-mono font-semibold">
                        R{invoice.amountInvoiced.toLocaleString()}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {invoice.totalHours.toFixed(1)}h
                      </p>
                    </div>
                    <StatusBadge status={invoice.status} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

