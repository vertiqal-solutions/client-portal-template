import Airtable from 'airtable';
import { unstable_cache } from 'next/cache';
import type {
  AirtableRecord,
  Company,
  Contact,
  Retainer,
  TimeEntry,
  RetainerInvoice,
  CleanCompany,
  CleanContact,
  CleanRetainer,
  CleanTimeEntry,
  CleanInvoice,
} from '@/types/airtable';
import {
  filterRetainersByCompany,
  filterTimeEntriesByRetainer,
  filterTimeEntriesByMonth,
  filterTimeEntriesByInvoice,
  filterInvoicesByRetainer,
  limitRecords,
} from './airtable-filters';

// Initialize Airtable client
const airtable = new Airtable({
  apiKey: process.env.AIRTABLE_API_KEY,
});

const base = airtable.base(process.env.AIRTABLE_BASE_ID!);

// Cache duration: 5 minutes (300 seconds)
const CACHE_REVALIDATE = 300;

// Table IDs from schema
export const TABLES = {
  companies: 'tblCglmIyaciqTRWU',
  contacts: 'tblqBodRA2LNQGdnh',
  retainers: 'tbl5fTpsCR0CEkXJl',
  timeTracking: 'tblWkbnQ0vc9K65dW',
  invoices: 'tblSNXcOUd1YzjaKP',
  tasks: 'tbl11yP3kidg4tdKm',
} as const;

// Field names (as they appear in Airtable UI) for easier reference
// Note: Airtable API returns fields by NAME, not by ID
export const FIELDS = {
  companies: {
    name: 'Name',
    status: 'Status',
    retainers: 'Retainers',
  },
  contacts: {
    fullName: 'Full name',
    email: 'Email',
    companyName: 'Company name',
    position: 'Position',
    phone: 'Phone',
  },
  retainers: {
    name: 'Name',
    companies: 'Companies',
    monthlyValue: 'Monthly Value',
    monthlyHours: 'Consulting Hours Per Month',
    totalHours: 'Total Hours',
    timeTracking: 'Time Tracking',
    invoices: 'Retainer Invoices',
  },
  timeTracking: {
    description: 'Description',
    hours: 'Hours',
    date: 'Date',
    itemType: 'Item Type',
    retainer: 'Retainer',
    taskDescription: 'Task Description',
    invoice: 'Retainer Invoices',
  },
  invoices: {
    name: 'Name',
    invoiceDate: 'Invoice Date',
    status: 'Status',
    retainers: 'Retainers',
    amountInvoiced: 'Amount Invoiced',
    hoursUsed: 'Hours used',
    timeTracking: 'Time Tracking',
    advanceHours: 'Advance Hours',
    overageHours: 'Overage Hours',
    totalHours: 'Total Hours This Invoice',
  },
} as const;

// Transformer functions
function transformCompany(record: AirtableRecord<Company>): CleanCompany {
  const fields = record.fields as any;
  return {
    id: record.id,
    name: fields[FIELDS.companies.name] || fields['Name'] || '',
    status: fields[FIELDS.companies.status] || fields['Status'],
    industry: fields['Industry'],
    website: fields['Website'],
  };
}

function transformContact(record: AirtableRecord<Contact>): CleanContact {
  const fields = record.fields as any;
  return {
    id: record.id,
    fullName: fields[FIELDS.contacts.fullName] || fields['Full name'] || '',
    email: fields[FIELDS.contacts.email] || fields['Email'] || '',
    position: fields[FIELDS.contacts.position] || fields['Position'],
    phone: fields[FIELDS.contacts.phone] || fields['Phone'],
    companyId:
      fields[FIELDS.contacts.companyName]?.[0] || fields['Company name']?.[0],
  };
}

function transformRetainer(record: AirtableRecord<Retainer>): CleanRetainer {
  const fields = record.fields as any;
  const monthlyHours =
    fields[FIELDS.retainers.monthlyHours] ||
    fields['Consulting Hours Per Month'] ||
    0;
  const totalHoursUsed =
    fields[FIELDS.retainers.totalHours] || fields['Total Hours'] || 0;

  return {
    id: record.id,
    name: fields[FIELDS.retainers.name] || fields['Name'] || '',
    companyId:
      fields[FIELDS.retainers.companies]?.[0] || fields['Companies']?.[0],
    monthlyValue:
      fields[FIELDS.retainers.monthlyValue] || fields['Monthly Value'] || 0,
    monthlyHours,
    totalHoursUsed,
    hoursRemaining: Math.max(0, monthlyHours - totalHoursUsed),
  };
}

function transformTimeEntry(record: AirtableRecord<TimeEntry>): CleanTimeEntry {
  const fields = record.fields as any;
  return {
    id: record.id,
    description:
      fields[FIELDS.timeTracking.description] || fields['Description'] || '',
    hours: fields[FIELDS.timeTracking.hours] || fields['Hours'] || 0,
    date: fields[FIELDS.timeTracking.date] || fields['Date'] || '',
    itemType: fields[FIELDS.timeTracking.itemType] || fields['Item Type'],
    taskDescription:
      fields[FIELDS.timeTracking.taskDescription] || fields['Task Description'],
  };
}

function transformInvoice(
  record: AirtableRecord<RetainerInvoice>
): CleanInvoice {
  const fields = record.fields as any;
  return {
    id: record.id,
    invoiceNumber: fields[FIELDS.invoices.name] || fields['Name'] || '',
    invoiceDate:
      fields[FIELDS.invoices.invoiceDate] || fields['Invoice Date'] || '',
    status: (fields[FIELDS.invoices.status] || fields['Status'] || 'Sent') as
      | 'Late'
      | 'Sent'
      | 'Paid',
    amountInvoiced:
      fields[FIELDS.invoices.amountInvoiced] || fields['Amount Invoiced'] || 0,
    hoursUsed: fields[FIELDS.invoices.hoursUsed] || fields['Hours used'] || 0,
    advanceHours:
      fields[FIELDS.invoices.advanceHours] || fields['Advance Hours'] || 0,
    overageHours:
      fields[FIELDS.invoices.overageHours] || fields['Overage Hours'] || 0,
    totalHours:
      fields[FIELDS.invoices.totalHours] ||
      fields['Total Hours This Invoice'] ||
      0,
  };
}

// Query functions with company filtering

// Cached contact lookup by email
const _getContactByEmail = async (
  email: string
): Promise<CleanContact | null> => {
  try {
    const records = await base(TABLES.contacts)
      .select({
        filterByFormula: `LOWER({Email}) = LOWER('${email}')`,
        maxRecords: 1,
      })
      .firstPage();

    if (records.length === 0) return null;

    return transformContact(records[0] as unknown as AirtableRecord<Contact>);
  } catch (error) {
    console.error('Error fetching contact by email:', error);
    throw error;
  }
};

export const getContactByEmail = unstable_cache(
  _getContactByEmail,
  ['contact-by-email'],
  { revalidate: CACHE_REVALIDATE, tags: ['contacts'] }
);

// Cached company lookup by ID
const _getCompanyById = async (
  companyId: string
): Promise<CleanCompany | null> => {
  try {
    const record = await base(TABLES.companies).find(companyId);
    return transformCompany(record as unknown as AirtableRecord<Company>);
  } catch (error) {
    console.error('Error fetching company:', error);
    return null;
  }
};

export const getCompanyById = unstable_cache(
  _getCompanyById,
  ['company-by-id'],
  { revalidate: CACHE_REVALIDATE, tags: ['companies'] }
);

// Cached fetch all companies
const _getAllCompanies = async (): Promise<CleanCompany[]> => {
  try {
    const records = (await base(TABLES.companies)
      .select({
        sort: [{ field: 'Name', direction: 'asc' }],
      })
      .all()) as unknown as AirtableRecord<Company>[];

    return records.map((record) => transformCompany(record));
  } catch (error) {
    console.error('Error fetching all companies:', error);
    return [];
  }
};

export const getAllCompanies = unstable_cache(
  _getAllCompanies,
  ['all-companies'],
  { revalidate: CACHE_REVALIDATE, tags: ['companies'] }
);

// Cached fetch all retainers
const _getAllRetainers = async (): Promise<AirtableRecord<Retainer>[]> => {
  const allRetainers = (await base(TABLES.retainers)
    .select()
    .all()) as unknown as AirtableRecord<Retainer>[];
  return allRetainers;
};

const getAllRetainers = unstable_cache(_getAllRetainers, ['all-retainers'], {
  revalidate: CACHE_REVALIDATE,
  tags: ['retainers'],
});

export async function getRetainerForCompany(
  companyId: string,
  _isSuperAdmin: boolean = false
): Promise<CleanRetainer | null> {
  try {
    const allRetainers = await getAllRetainers();
    const matchingRetainers = filterRetainersByCompany(allRetainers, companyId);

    if (matchingRetainers.length === 0) return null;

    return transformRetainer(matchingRetainers[0]);
  } catch (error) {
    console.error('Error fetching retainer:', error);
    throw error;
  }
}

// Cached fetch all time entries
const _getAllTimeEntries = async (): Promise<AirtableRecord<TimeEntry>[]> => {
  const allRecords = (await base(TABLES.timeTracking)
    .select({
      sort: [{ field: 'Date', direction: 'desc' }],
    })
    .all()) as unknown as AirtableRecord<TimeEntry>[];
  return allRecords;
};

const getAllTimeEntries = unstable_cache(
  _getAllTimeEntries,
  ['all-time-entries'],
  { revalidate: CACHE_REVALIDATE, tags: ['timeTracking'] }
);

export async function getTimeEntries(
  retainerId: string | null,
  options?: {
    month?: string; // Format: YYYY-MM
    limit?: number;
    isSuperAdmin?: boolean;
  }
): Promise<CleanTimeEntry[]> {
  try {
    const allRecords = await getAllTimeEntries();

    // Apply filters using centralized functions
    let filtered = allRecords;

    // Filter by retainer (skip if super admin viewing all)
    if (!options?.isSuperAdmin && retainerId) {
      filtered = filterTimeEntriesByRetainer(filtered, retainerId);
    }

    // Filter by month if specified
    filtered = filterTimeEntriesByMonth(filtered, options?.month);

    // Apply limit if specified
    filtered = limitRecords(filtered, options?.limit);

    return filtered.map((record) => transformTimeEntry(record));
  } catch (error) {
    console.error('Error fetching time entries:', error);
    throw error;
  }
}

// Cached fetch all invoices
const _getAllInvoices = async (): Promise<
  AirtableRecord<RetainerInvoice>[]
> => {
  const allRecords = (await base(TABLES.invoices)
    .select({
      sort: [{ field: 'Invoice Date', direction: 'desc' }],
    })
    .all()) as unknown as AirtableRecord<RetainerInvoice>[];
  return allRecords;
};

const getAllInvoices = unstable_cache(_getAllInvoices, ['all-invoices'], {
  revalidate: CACHE_REVALIDATE,
  tags: ['invoices'],
});

export async function getInvoices(
  retainerId: string | null,
  isSuperAdmin: boolean = false
): Promise<CleanInvoice[]> {
  try {
    const allRecords = await getAllInvoices();

    // Use centralized filter function (skip if super admin viewing all)
    const filtered =
      !isSuperAdmin && retainerId
        ? filterInvoicesByRetainer(allRecords, retainerId)
        : allRecords;

    return filtered.map((record) => transformInvoice(record));
  } catch (error) {
    console.error('Error fetching invoices:', error);
    throw error;
  }
}

export async function getInvoiceById(
  invoiceId: string,
  companyId: string,
  isSuperAdmin: boolean = false
): Promise<CleanInvoice | null> {
  try {
    const record = await base(TABLES.invoices).find(invoiceId);
    const invoice = transformInvoice(
      record as unknown as AirtableRecord<RetainerInvoice>
    );

    // Superadmin can access any invoice
    if (isSuperAdmin) {
      return invoice;
    }

    // Verify this invoice belongs to the company's retainer
    const fields = (record as unknown as AirtableRecord<RetainerInvoice>)
      .fields as any;
    const retainerId = fields['Retainers']?.[0];
    if (!retainerId) return null;

    const retainer = await base(TABLES.retainers).find(retainerId);
    const retainerFields = (retainer as unknown as AirtableRecord<Retainer>)
      .fields as any;
    const retainerCompanyId = retainerFields['Companies']?.[0];

    if (retainerCompanyId !== companyId) {
      // Invoice doesn't belong to this company
      return null;
    }

    return invoice;
  } catch (error) {
    console.error('Error fetching invoice:', error);
    return null;
  }
}

export async function getTimeEntriesForInvoice(
  invoiceId: string
): Promise<CleanTimeEntry[]> {
  try {
    // Fetch all time entries sorted by date (ascending for invoice detail)
    const allRecords = await base(TABLES.timeTracking)
      .select({
        sort: [{ field: 'Date', direction: 'asc' }],
      })
      .all();

    // Use centralized filter function
    const filtered = filterTimeEntriesByInvoice(
      allRecords as unknown as AirtableRecord<TimeEntry>[],
      invoiceId
    );

    return filtered.map((record) => transformTimeEntry(record));
  } catch (error) {
    console.error('Error fetching invoice time entries:', error);
    throw error;
  }
}
