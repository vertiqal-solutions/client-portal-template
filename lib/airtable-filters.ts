/**
 * Centralized filtering utilities for Airtable data
 * These functions handle the filtering logic consistently across the app
 */

import type {
  AirtableRecord,
  Retainer,
  TimeEntry,
  RetainerInvoice,
  Task,
} from '@/types/airtable'

/**
 * Filter retainers by company ID
 */
export function filterRetainersByCompany(
  records: AirtableRecord<Retainer>[],
  companyId: string
): AirtableRecord<Retainer>[] {
  // If viewing all companies (super admin), return all
  if (companyId === '*') {
    return records
  }

  // Filter for retainers where Companies field includes this company ID
  return records.filter((record: any) => {
    const companies = record.fields['Companies'] || []
    return companies.includes(companyId)
  })
}

/**
 * Filter time entries by retainer ID
 */
export function filterTimeEntriesByRetainer(
  records: AirtableRecord<TimeEntry>[],
  retainerId: string | null
): AirtableRecord<TimeEntry>[] {
  // If no retainer specified, return all
  if (!retainerId) {
    return records
  }

  // Filter for entries where Retainer field includes this retainer ID
  return records.filter((record: any) => {
    const retainers = record.fields['Retainer'] || []
    return retainers.includes(retainerId)
  })
}

/**
 * Filter time entries by month (YYYY-MM format)
 */
export function filterTimeEntriesByMonth(
  records: AirtableRecord<TimeEntry>[],
  month: string | undefined
): AirtableRecord<TimeEntry>[] {
  // If no month specified, return all
  if (!month) {
    return records
  }

  // Filter for entries in the specified month
  return records.filter((record: any) => {
    const date = record.fields['Date']
    if (!date) return false
    
    // Extract YYYY-MM from YYYY-MM-DD
    const entryMonth = date.substring(0, 7)
    return entryMonth === month
  })
}

/**
 * Filter time entries by invoice ID
 */
export function filterTimeEntriesByInvoice(
  records: AirtableRecord<TimeEntry>[],
  invoiceId: string
): AirtableRecord<TimeEntry>[] {
  return records.filter((record: any) => {
    const invoices = record.fields['Retainer Invoices'] || []
    return invoices.includes(invoiceId)
  })
}

/**
 * Filter invoices by retainer ID
 */
export function filterInvoicesByRetainer(
  records: AirtableRecord<RetainerInvoice>[],
  retainerId: string | null
): AirtableRecord<RetainerInvoice>[] {
  // If no retainer specified, return all
  if (!retainerId) {
    return records
  }

  // Filter for invoices where Retainers field includes this retainer ID
  return records.filter((record: any) => {
    const retainers = record.fields['Retainers'] || []
    return retainers.includes(retainerId)
  })
}

/**
 * Filter tasks by retainer ID
 */
export function filterTasksByRetainer(
  records: AirtableRecord<Task>[],
  retainerId: string | null
): AirtableRecord<Task>[] {
  // If no retainer specified, return all
  if (!retainerId) {
    return records
  }

  // Filter for tasks where Related Client Retainer field includes this retainer ID
  return records.filter((record) => {
    const fields = record.fields as Record<string, unknown>
    const retainers = Array.isArray(fields['Related Client Retainer'])
      ? (fields['Related Client Retainer'] as string[])
      : []
    return retainers.includes(retainerId)
  })
}

/**
 * Apply limit to records
 */
export function limitRecords<T>(records: T[], limit?: number): T[] {
  if (!limit || limit <= 0) {
    return records
  }
  return records.slice(0, limit)
}
