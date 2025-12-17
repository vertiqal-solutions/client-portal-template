import { CleanInvoice, CleanTimeEntry } from '@/types/airtable'
import { startOfMonth, endOfMonth, isWithinInterval, parseISO } from 'date-fns'

export interface RetainerStats {
  monthlyAllocation: number
  prepaidHoursThisMonth: number
  hoursUsedThisMonth: number
  prepaidBalance: number
  projectedOverage: number
  lastInvoiceDate: string | null
  nextBillingCycle: string
}

/**
 * Calculate the current retainer statistics for display on the dashboard
 * 
 * @param monthlyHours - The monthly hour allocation from the retainer
 * @param invoices - All invoices for this retainer, sorted by date (newest first)
 * @param timeEntries - All time entries for this retainer
 * @returns RetainerStats object with all calculated values
 */
export function calculateRetainerStats(
  monthlyHours: number,
  invoices: CleanInvoice[],
  timeEntries: CleanTimeEntry[]
): RetainerStats {
  // Sort invoices by date (newest first)
  const sortedInvoices = [...invoices].sort((a, b) => {
    const dateA = a.invoiceDate ? new Date(a.invoiceDate).getTime() : 0
    const dateB = b.invoiceDate ? new Date(b.invoiceDate).getTime() : 0
    return dateB - dateA
  })

  // Get the most recent invoice
  const lastInvoice = sortedInvoices[0]
  const lastInvoiceDate = lastInvoice?.invoiceDate || null

  // Calculate prepaid hours (50% of monthly allocation, or from last invoice's advance hours)
  const prepaidHoursThisMonth = lastInvoice?.advanceHours || (monthlyHours * 0.5)

  // Get current month's date range
  const now = new Date()
  const currentMonthStart = startOfMonth(now)
  const currentMonthEnd = endOfMonth(now)

  // Calculate hours used THIS MONTH only
  const hoursUsedThisMonth = timeEntries
    .filter((entry) => {
      if (!entry.date) return false
      try {
        const entryDate = parseISO(entry.date)
        return isWithinInterval(entryDate, {
          start: currentMonthStart,
          end: currentMonthEnd,
        })
      } catch {
        return false
      }
    })
    .reduce((sum, entry) => sum + entry.hours, 0)

  // Calculate prepaid balance (can be negative if over)
  const prepaidBalance = prepaidHoursThisMonth - hoursUsedThisMonth

  // Calculate projected overage (0 if under prepaid amount)
  const projectedOverage = Math.max(0, hoursUsedThisMonth - prepaidHoursThisMonth)

  // Estimate next billing cycle (approximately 1 month from last invoice)
  let nextBillingCycle = 'TBD'
  if (lastInvoiceDate) {
    const nextDate = new Date(lastInvoiceDate)
    nextDate.setMonth(nextDate.getMonth() + 1)
    nextBillingCycle = nextDate.toLocaleDateString('en-ZA', {
      month: 'short',
      year: 'numeric',
    })
  }

  return {
    monthlyAllocation: monthlyHours,
    prepaidHoursThisMonth,
    hoursUsedThisMonth,
    prepaidBalance,
    projectedOverage,
    lastInvoiceDate,
    nextBillingCycle,
  }
}

/**
 * Format hours for display with appropriate precision
 */
export function formatHours(hours: number): string {
  return hours.toFixed(1)
}

/**
 * Get a description for the prepaid balance stat
 */
export function getPrepaidBalanceDescription(balance: number): string {
  if (balance > 0) {
    return `${formatHours(balance)}h remaining from prepaid`
  } else if (balance < 0) {
    return `${formatHours(Math.abs(balance))}h over prepaid amount`
  } else {
    return 'Exactly at prepaid amount'
  }
}

