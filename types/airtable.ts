// Airtable Field IDs and Types based on schema

export interface AirtableRecord<T> {
  id: string
  fields: T
  createdTime: string
}

// Companies Table (tblCglmIyaciqTRWU)
export interface Company {
  [key: string]: unknown
  fldBJZF29kLsxuZfH?: string // Name
  fldkdBNuNUYIaNjyv?: 'Cold' | 'Past Client' | 'Prospective' | 'Active' | 'Lost' // Status
  flddl0zwMdpR9e1nd?: string // Industry
  fldvIMySpI1xOTtpd?: string // Website
  fldQFmEUbMChw9XAG?: string // Drive Folder
  fldC90oymFxIGM1xR?: string[] // Contacts (linked records)
  fldUwKECClfVdeM7w?: string[] // Deals (linked records)
  fldhmjb7XjvFwaYEQ?: string[] // Projects (linked records)
  fldzOuJAEBWf8cqPS?: string[] // Retainers (linked records)
}

// Contacts Table (tblqBodRA2LNQGdnh)
export interface Contact {
  [key: string]: unknown
  fldjQ4OiZx2i42lan?: string // Full name
  fldRm8JjZhnUeZwKi?: string[] // Company name (linked record)
  fldMZaYcyKyytRjYq?: string[] // Status (from Company name) - lookup
  fldCoj411wqZe19aH?: string // Position
  fldk1OilGM8KxqHGj?: string // Email
  fldwrvTH94Rmrxvq0?: string // Phone
  fldPjVf1q4Mt5evYP?: string // LinkedIn
}

// Retainers Table (tbl5fTpsCR0CEkXJl)
export interface Retainer {
  [key: string]: unknown
  fld7426HOe1GHulXQ?: string // Name
  fld0e03N9FUcUXMJF?: string[] // Companies (linked record)
  fldvj7urHI3h2P0R9?: string[] // Primary Contact (lookup)
  fldoCIxmI4KPg46uv?: number // Monthly Value (currency)
  fldF6wryuwKBaq8Ex?: number // Consulting Hours Per Month
  fldK7Xp2eeFtfjy8p?: number // Total Hours (rollup)
  fldWfZk6hiGLx4ShC?: string[] // Deal (linked records)
  fldJXuNoUJmqGg3Ah?: string[] // Time Tracking (linked records)
  fldgGBD5yh2Zowyl3?: string[] // Tasks (linked records)
  fldbCULMYPdFWgWkS?: string[] // Retainer Invoices (linked records)
}

// Time Tracking Table (tblWkbnQ0vc9K65dW)
export interface TimeEntry {
  [key: string]: unknown
  fld5sVkLqftw0H5e1?: string // Description
  fldst94GdwVHOzUij?: number // Hours
  fldbi21QtkffJNZVf?: string // Date
  fldT8Qekq8G643Vm8?: 'Consult' | 'Task' // Item Type
  fldMwdxsKwuGCyg20?: string[] // Retainer (linked record)
  fldwGQgvKQHWCeM63?: string // Task Description (rich text)
  fldiz8vZFPxCi2f3h?: string[] // Related Tasks (linked records)
  fldHpiAogc8t7vuLw?: string[] // Retainer Invoices (linked record)
}

// Retainer Invoices Table (tblSNXcOUd1YzjaKP)
export interface RetainerInvoice {
  [key: string]: unknown
  fldfx62sCItICgBqk?: string // Name (Invoice number)
  fldncksTQUZPm1DdM?: string // Invoice Date
  fldcDuNOWBGDwmKRu?: 'Late' | 'Sent' | 'Paid' // Status
  fldpW88HGck7scYLG?: string[] // Retainers (linked record)
  fldE8QjXsq8buVMjr?: number[] // Consulting Hours Per Month (from Retainers) - lookup
  fldZWAX3U2ntVs7rf?: string[] // Companies (from Retainers) - lookup
  fldN6abWfvq8pcaQ5?: number // Amount Invoiced (currency)
  fldBssQppuM9mQhSz?: number // Hours used (rollup)
  fldpW1SDpXnnpXsPW?: string[] // Time Tracking (linked records)
  fldSYTW3aZUYb9DBT?: number // Advance Hours (formula)
  fldmSfEVdVfPJVT4u?: string[] // Previous Invoice (linked record)
  fldzToCC4VPla8nKt?: number[] // Previous Month Hours Used (lookup)
  fld4w7ug6AAuaJ8bG?: number // Overage Hours (formula)
  fldyWOV5EICrA3WBJ?: number // Total Hours This Invoice (formula)
  fldeNfs6Gji84EMnh?: string[] // From field: Previous Invoice (auto-created reverse link)
}

// Tasks Table (tbl11yP3kidg4tdKm)
export interface Task {
  [key: string]: unknown
  fldaL6Ewi7OSyXSks?: string // Name
  fldTqX7wdYARZVwXq?: string // Headline (Description) - AI text
  fldMlv60lEu9ZXZCu?: 'Todo' | 'In progress' | 'Done' // Status
  fldXktAyU1wY5dves?: string // Date Finished
  fldw0E5WxpqYq2mD7?: string // Description (rich text)
  fldhHk8zsWURpPHN6?: string[] // Related Client Retainer (linked records)
  flde2GF1v37wnZpKd?: string[] // Time Tracking (linked records)
}

// Helper types for cleaner API responses
export interface CleanCompany {
  id: string
  name: string
  status?: string
  industry?: string
  website?: string
}

export interface CleanContact {
  id: string
  fullName: string
  email: string
  position?: string
  phone?: string
  companyId?: string
}

export interface CleanRetainer {
  id: string
  name: string
  companyId?: string
  monthlyValue: number
  monthlyHours: number
  totalHoursUsed: number
  hoursRemaining: number
}

export interface CleanTimeEntry {
  id: string
  description: string
  hours: number
  date: string
  itemType?: string
  taskDescription?: string
}

export interface CleanInvoice {
  id: string
  invoiceNumber: string
  invoiceDate: string
  status: 'Late' | 'Sent' | 'Paid'
  amountInvoiced: number
  hoursUsed: number
  advanceHours: number
  overageHours: number
  totalHours: number
}

export interface CleanTask {
  id: string
  name: string
  headline?: string
  status: 'Todo' | 'In progress' | 'Done'
  dateFinished?: string
  description?: string
}
