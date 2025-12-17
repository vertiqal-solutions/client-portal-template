import { NextResponse } from 'next/server'
import { getCompanyAccess } from '@/lib/auth'
import { getRetainerForCompany, getInvoices, getTimeEntries } from '@/lib/airtable'

export async function GET() {
  try {
    const accessInfo = await getCompanyAccess()
    
    if (!accessInfo) {
      return NextResponse.json({ error: 'Cannot get company access' }, { status: 401 })
    }

    const { companyId, company, isSuperAdmin } = accessInfo
    const viewingAllCompanies = isSuperAdmin && companyId === '*'
    
    const retainer = await getRetainerForCompany(companyId, viewingAllCompanies)
    
    if (!retainer) {
      return NextResponse.json({ 
        error: 'No retainer found',
        companyId,
        companyName: company?.name,
        viewingAllCompanies 
      }, { status: 404 })
    }

    const [invoices, allTimeEntries] = await Promise.all([
      getInvoices(retainer.id, viewingAllCompanies),
      getTimeEntries(retainer.id, { isSuperAdmin: viewingAllCompanies }),
    ])

    // Calculate totals
    const totalTimeTrackedHours = (allTimeEntries || []).reduce((sum, entry) => sum + (entry?.hours || 0), 0)
    const totalInvoiceAdvanceHours = (invoices || []).reduce((sum, inv) => sum + (inv?.advanceHours || 0), 0)
    const totalInvoiceHoursUsed = (invoices || []).reduce((sum, inv) => sum + (inv?.hoursUsed || 0), 0)
    const totalInvoiceOverageHours = (invoices || []).reduce((sum, inv) => sum + (inv?.overageHours || 0), 0)
    const totalInvoiceTotalHours = (invoices || []).reduce((sum, inv) => sum + (inv?.totalHours || 0), 0)

    return NextResponse.json({
      retainer: {
        id: retainer?.id || 'N/A',
        name: retainer?.name || 'N/A',
        monthlyHours: retainer?.monthlyHours || 0,
        monthlyValue: retainer?.monthlyValue || 0,
        totalHoursUsed: retainer?.totalHoursUsed || 0,
        hoursRemaining: retainer?.hoursRemaining || 0,
      },
      invoices: (invoices || []).map(inv => ({
        id: inv?.id || 'N/A',
        invoiceNumber: inv?.invoiceNumber || 'N/A',
        invoiceDate: inv?.invoiceDate || 'N/A',
        status: inv?.status || 'N/A',
        amountInvoiced: inv?.amountInvoiced || 0,
        advanceHours: inv?.advanceHours || 0,
        hoursUsed: inv?.hoursUsed || 0,
        overageHours: inv?.overageHours || 0,
        totalHours: inv?.totalHours || 0,
      })),
      summary: {
        companyName: company?.name || 'N/A',
        totalInvoices: (invoices || []).length,
        totalTimeEntriesCount: (allTimeEntries || []).length,
        totalTimeTrackedHours,
        totalInvoiceAdvanceHours,
        totalInvoiceHoursUsed,
        totalInvoiceOverageHours,
        totalInvoiceTotalHours,
        retainerMonthlyHours: retainer?.monthlyHours || 0,
        retainerTotalHoursUsed: retainer?.totalHoursUsed || 0,
        retainerHoursRemaining: retainer?.hoursRemaining || 0,
      },
      explanation: {
        advanceHours: "50% of monthly allocation charged upfront for the upcoming month",
        hoursUsed: "Actual hours from time tracking entries that were billed",
        overageHours: "Hours that exceeded the previous advance payment",
        totalHours: "advanceHours + hoursUsed (which includes overage from prev month)",
        issue: "Dashboard shows 'totalHoursUsed' from retainer table, which is a rollup of ALL time entries ever, not just current period",
      }
    }, null, 2)
  } catch (error) {
    console.error('Error in invoice debug:', error)
    return NextResponse.json({ 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }, { status: 500 })
  }
}

