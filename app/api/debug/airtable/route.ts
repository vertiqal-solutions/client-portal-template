import { NextResponse } from 'next/server'
import Airtable from 'airtable'

export async function GET() {
  try {
    const airtable = new Airtable({
      apiKey: process.env.AIRTABLE_API_KEY,
    })

    const base = airtable.base(process.env.AIRTABLE_BASE_ID!)

    // Fetch sample data from each table
    const [companies, contacts, retainers, timeTracking, invoices] = await Promise.all([
      base('tblCglmIyaciqTRWU').select().all(), // Get ALL companies
      base('tblqBodRA2LNQGdnh').select({ maxRecords: 3 }).firstPage(),
      base('tbl5fTpsCR0CEkXJl').select().all(), // Get ALL retainers
      base('tblWkbnQ0vc9K65dW').select({ maxRecords: 3 }).firstPage(),
      base('tblSNXcOUd1YzjaKP').select({ maxRecords: 3 }).firstPage(),
    ])

    const debug = {
      companies: companies.map((r: any) => ({
        id: r.id,
        fields: r.fields,
        fieldNames: Object.keys(r.fields),
      })),
      contacts: contacts.map((r: any) => ({
        id: r.id,
        fields: r.fields,
        fieldNames: Object.keys(r.fields),
      })),
      retainers: retainers.map((r: any) => ({
        id: r.id,
        fields: r.fields,
        fieldNames: Object.keys(r.fields),
      })),
      timeTracking: timeTracking.map((r: any) => ({
        id: r.id,
        fields: r.fields,
        fieldNames: Object.keys(r.fields),
      })),
      invoices: invoices.map((r: any) => ({
        id: r.id,
        fields: r.fields,
        fieldNames: Object.keys(r.fields),
      })),
    }

    return NextResponse.json(debug, { status: 200 })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message, stack: error.stack },
      { status: 500 }
    )
  }
}

