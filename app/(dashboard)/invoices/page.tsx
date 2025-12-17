import { getCompanyAccess } from '@/lib/auth'
import { getRetainerForCompany, getInvoices } from '@/lib/airtable'
import { PageHeader } from '@/components/page-header'
import { Card, CardContent } from '@/components/ui/card'
import { DataTable } from '@/components/data-table'
import { StatusBadge } from '@/components/status-badge'
import { format } from 'date-fns'
import { FileText } from 'lucide-react'
import Link from 'next/link'

export default async function InvoicesPage() {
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

  const invoices = await getInvoices(retainer.id, viewingAllCompanies)

  const totalInvoiced = invoices.reduce((sum, inv) => sum + inv.amountInvoiced, 0)
  const totalHours = invoices.reduce((sum, inv) => sum + inv.totalHours, 0)

  return (
    <div>
      <PageHeader
        title="Invoices"
        description={viewingAllCompanies ? "View all retainer invoices across all companies" : "View all your retainer invoices and payment status"}
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardContent className="pt-6">
            <div className="text-sm font-medium text-muted-foreground mb-1">
              Total Invoiced
            </div>
            <div className="text-2xl font-bold font-mono">
              R{totalInvoiced.toLocaleString()}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-sm font-medium text-muted-foreground mb-1">
              Total Hours Billed
            </div>
            <div className="text-2xl font-bold font-mono">
              {totalHours.toFixed(1)}h
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-sm font-medium text-muted-foreground mb-1">
              Total Invoices
            </div>
            <div className="text-2xl font-bold font-mono">{invoices.length}</div>
          </CardContent>
        </Card>
      </div>

      {/* Invoices Table */}
      <DataTable
        data={invoices}
        keyExtractor={(invoice) => invoice.id}
        columns={[
          {
            header: 'Invoice Number',
            accessor: (invoice) => (
              <Link 
                href={`/invoices/${invoice.id}`}
                className="hover:underline font-medium"
              >
                {invoice.invoiceNumber}
              </Link>
            ),
          },
          {
            header: 'Date',
            accessor: (invoice) => (
              <Link 
                href={`/invoices/${invoice.id}`}
                className="block"
              >
                {invoice.invoiceDate
                  ? format(new Date(invoice.invoiceDate), 'MMM dd, yyyy')
                  : 'No date'}
              </Link>
            ),
          },
          {
            header: 'Amount',
            accessor: (invoice) => (
              <Link 
                href={`/invoices/${invoice.id}`}
                className="block font-mono font-semibold"
              >
                R{invoice.amountInvoiced.toLocaleString()}
              </Link>
            ),
            className: 'text-right',
          },
          {
            header: 'Hours',
            accessor: (invoice) => (
              <Link 
                href={`/invoices/${invoice.id}`}
                className="block font-mono"
              >
                {invoice.totalHours.toFixed(1)}
              </Link>
            ),
            className: 'text-right',
          },
          {
            header: 'Status',
            accessor: (invoice) => (
              <Link 
                href={`/invoices/${invoice.id}`}
                className="block"
              >
                <StatusBadge status={invoice.status} />
              </Link>
            ),
          },
        ]}
        mobileCard={(invoice) => (
          <Link
            href={`/invoices/${invoice.id}`}
            className="block hover:bg-accent/50 transition-colors -m-4 p-4 rounded-lg"
          >
            <div className="flex items-start justify-between gap-4 mb-3">
              <div>
                <p className="font-medium">{invoice.invoiceNumber}</p>
                <p className="text-sm text-muted-foreground">
                  {invoice.invoiceDate
                    ? format(new Date(invoice.invoiceDate), 'MMM dd, yyyy')
                    : 'No date'}
                </p>
              </div>
              <StatusBadge status={invoice.status} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                {invoice.totalHours.toFixed(1)} hours
              </span>
              <span className="font-mono font-semibold">
                R{invoice.amountInvoiced.toLocaleString()}
              </span>
            </div>
          </Link>
        )}
        emptyState={
          <div className="flex flex-col items-center justify-center gap-4">
            <FileText className="h-12 w-12 text-muted-foreground" />
            <p className="text-muted-foreground text-center">
              No invoices yet
            </p>
          </div>
        }
      />
    </div>
  )
}

