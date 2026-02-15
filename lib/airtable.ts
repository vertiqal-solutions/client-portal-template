import Airtable from 'airtable';
import type {
  AirtableRecord,
  Company,
  Contact,
  Retainer,
  TimeEntry,
  RetainerInvoice,
  Task,
  CleanCompany,
  CleanContact,
  CleanRetainer,
  CleanTimeEntry,
  CleanInvoice,
  CleanTask,
} from '@/types/airtable';
import {
  filterRetainersByCompany,
  filterTimeEntriesByRetainer,
  filterTimeEntriesByMonth,
  filterTimeEntriesByInvoice,
  filterInvoicesByRetainer,
  filterTasksByRetainer,
  limitRecords,
} from './airtable-filters';
import { cache, CACHE_TTL } from './airtable/cache';
import { rateLimiter } from './airtable/rate-limiter';

// Initialize Airtable client
const airtable = new Airtable({
  apiKey: process.env.AIRTABLE_API_KEY,
});

const base = airtable.base(process.env.AIRTABLE_BASE_ID!);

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
  tasks: {
    name: 'Name',
    headline: 'Headline (Description)',
    status: 'Status',
    dateFinished: 'Date Finished',
    description: 'Description',
    relatedRetainer: 'Related Client Retainer',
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

function transformTask(record: AirtableRecord<Task>): CleanTask {
  const fields = record.fields as Record<string, unknown>;

  const statusValue = fields[FIELDS.tasks.status] || fields['Status'];
  const dateFinishedValue =
    fields[FIELDS.tasks.dateFinished] || fields['Date Finished'];
  const status =
    statusValue === 'Todo' ||
    statusValue === 'In progress' ||
    statusValue === 'Done'
      ? statusValue
      : 'Todo';
  return {
    id: record.id,
    name:
      (fields[FIELDS.tasks.name] as string) ||
      (fields['Name'] as string) ||
      '',
    headline: ((
      fields[FIELDS.tasks.headline] ||
      fields['Headline (Description)'] ||
      fields['Headline']) as string | undefined),
    status,
    dateFinished: (dateFinishedValue as string) || '',
    description: (fields[FIELDS.tasks.description] ||
      fields['Description']) as string | undefined,
  };
}

// Query functions with company filtering

export async function getContactByEmail(
  email: string
): Promise<CleanContact | null> {
  const cacheKey = `contacts:email:${email.toLowerCase()}`;

  // Check cache first
  const cached = cache.get<CleanContact | null>(cacheKey);
  if (cached !== null) return cached;

  try {
    // Rate limit before API call
    await rateLimiter.acquire();

    const records = await base(TABLES.contacts)
      .select({
        filterByFormula: `LOWER({Email}) = LOWER('${email}')`,
        maxRecords: 1,
      })
      .firstPage();

    const result =
      records.length === 0
        ? null
        : transformContact(records[0] as unknown as AirtableRecord<Contact>);

    // Store in cache
    cache.set(cacheKey, result, CACHE_TTL.CONTACTS);

    return result;
  } catch (error) {
    console.error('Error fetching contact by email:', error);
    throw error;
  }
}

export async function getCompanyById(
  companyId: string
): Promise<CleanCompany | null> {
  const cacheKey = `companies:id:${companyId}`;

  // Check cache first
  const cached = cache.get<CleanCompany | null>(cacheKey);
  if (cached !== null) return cached;

  try {
    // Rate limit before API call
    await rateLimiter.acquire();

    const record = await base(TABLES.companies).find(companyId);
    const result = transformCompany(
      record as unknown as AirtableRecord<Company>
    );

    // Store in cache
    cache.set(cacheKey, result, CACHE_TTL.COMPANIES);

    return result;
  } catch (error) {
    console.error('Error fetching company:', error);
    return null;
  }
}

export async function getAllCompanies(): Promise<CleanCompany[]> {
  const cacheKey = 'companies:all';

  // Check cache first
  const cached = cache.get<CleanCompany[]>(cacheKey);
  if (cached !== null) return cached;

  try {
    // Rate limit before API call
    await rateLimiter.acquire();

    const records = (await base(TABLES.companies)
      .select({
        sort: [{ field: 'Name', direction: 'asc' }],
      })
      .all()) as unknown as AirtableRecord<Company>[];

    const result = records.map((record) => transformCompany(record));

    // Store in cache
    cache.set(cacheKey, result, CACHE_TTL.COMPANIES);

    return result;
  } catch (error) {
    console.error('Error fetching all companies:', error);
    return [];
  }
}

async function getAllRetainers(): Promise<AirtableRecord<Retainer>[]> {
  const cacheKey = 'retainers:all';

  // Check cache first
  const cached = cache.get<AirtableRecord<Retainer>[]>(cacheKey);
  if (cached !== null) return cached;

  // Rate limit before API call
  await rateLimiter.acquire();

  const allRetainers = (await base(TABLES.retainers)
    .select()
    .all()) as unknown as AirtableRecord<Retainer>[];

  // Store in cache
  cache.set(cacheKey, allRetainers, CACHE_TTL.RETAINERS);

  return allRetainers;
}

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

async function getAllTimeEntries(): Promise<AirtableRecord<TimeEntry>[]> {
  const cacheKey = 'timeTracking:all';

  // Check cache first
  const cached = cache.get<AirtableRecord<TimeEntry>[]>(cacheKey);
  if (cached !== null) return cached;

  // Rate limit before API call
  await rateLimiter.acquire();

  const allRecords = (await base(TABLES.timeTracking)
    .select({
      sort: [{ field: 'Date', direction: 'desc' }],
    })
    .all()) as unknown as AirtableRecord<TimeEntry>[];

  // Store in cache
  cache.set(cacheKey, allRecords, CACHE_TTL.TIME_ENTRIES);

  return allRecords;
}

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

async function getAllInvoices(): Promise<AirtableRecord<RetainerInvoice>[]> {
  const cacheKey = 'invoices:all';

  // Check cache first
  const cached = cache.get<AirtableRecord<RetainerInvoice>[]>(cacheKey);
  if (cached !== null) return cached;

  // Rate limit before API call
  await rateLimiter.acquire();

  const allRecords = (await base(TABLES.invoices)
    .select({
      sort: [{ field: 'Invoice Date', direction: 'desc' }],
    })
    .all()) as unknown as AirtableRecord<RetainerInvoice>[];

  // Store in cache
  cache.set(cacheKey, allRecords, CACHE_TTL.INVOICES);

  return allRecords;
}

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
    // Rate limit before API call
    await rateLimiter.acquire();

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

    // Rate limit before API call
    await rateLimiter.acquire();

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
    // Rate limit before API call
    await rateLimiter.acquire();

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

async function getAllTasks(): Promise<AirtableRecord<Task>[]> {
  const cacheKey = 'tasks:all';

  // Check cache first
  const cached = cache.get<AirtableRecord<Task>[]>(cacheKey);
  if (cached !== null) return cached;

  // Rate limit before API call
  await rateLimiter.acquire();

  const allRecords = (await base(TABLES.tasks)
    .select({
      sort: [{ field: 'Date Finished', direction: 'desc' }],
    })
    .all()) as unknown as AirtableRecord<Task>[];

  // Store in cache
  cache.set(cacheKey, allRecords, CACHE_TTL.TASKS);

  return allRecords;
}

export async function getTasks(
  retainerId: string | null,
  isSuperAdmin: boolean = false
): Promise<CleanTask[]> {
  try {
    const allRecords = await getAllTasks();

    // Use centralized filter function (skip if super admin viewing all)
    const filtered =
      !isSuperAdmin && retainerId
        ? filterTasksByRetainer(allRecords, retainerId)
        : allRecords;

    return filtered.map((record) => transformTask(record));
  } catch (error) {
    console.error('Error fetching tasks:', error);
    throw error;
  }
}
