import { auth, currentUser } from '@clerk/nextjs/server'
import { cookies } from 'next/headers'
import { getContactByEmail, getCompanyById } from './airtable'
import type { CleanCompany } from '@/types/airtable'

export class UnauthorizedError extends Error {
  constructor(message: string = 'Unauthorized access') {
    super(message)
    this.name = 'UnauthorizedError'
  }
}

// Superadmin emails with full access
const SUPERADMIN_EMAILS = (process.env.SUPERADMIN_EMAILS ?? '')
  .split(',')
  .map((email) => email.trim().toLowerCase())
  .filter(Boolean)

export interface CompanyAccess {
  companyId: string
  company: CleanCompany
  email: string
  userId: string
  isSuperAdmin: boolean
}

/**
 * Gets the company access for the current authenticated user.
 * This function:
 * 1. Verifies the user is authenticated via Clerk
 * 2. Gets the user's email address
 * 3. Checks if user is a superadmin (full access to all data)
 * 4. For regular users: looks up contact in Airtable and returns associated company
 * 5. For superadmins: returns access to all companies
 * 
 * @throws {UnauthorizedError} If user is not authenticated or not found in Airtable
 * @returns {Promise<CompanyAccess>} The company access information
 */
export async function getCompanyAccess(): Promise<CompanyAccess> {
  // Check if user is authenticated
  const { userId } = await auth()
  
  if (!userId) {
    throw new UnauthorizedError('User not authenticated')
  }

  // Get user details from Clerk
  const user = await currentUser()
  
  if (!user || !user.emailAddresses || user.emailAddresses.length === 0) {
    throw new UnauthorizedError('User email not found')
  }

  const email = user.emailAddresses[0].emailAddress

  // Check if user is superadmin
  const isSuperAdmin = SUPERADMIN_EMAILS.includes(email.toLowerCase())

  if (isSuperAdmin) {
    // Check if super admin is viewing as a specific company
    const cookieStore = await cookies()
    const viewAsCompanyId = cookieStore.get('viewAsCompany')?.value

    if (viewAsCompanyId) {
      // Super admin is viewing as a specific company
      const company = await getCompanyById(viewAsCompanyId)
      
      if (company) {
        return {
          companyId: viewAsCompanyId,
          company,
          email,
          userId,
          isSuperAdmin: true, // Still marked as super admin for UI purposes
        }
      }
    }

    // Superadmin viewing all companies (default)
    return {
      companyId: '*', // Special marker for all companies
      company: {
        id: '*',
        name: 'All Companies (Admin)',
        status: 'Active',
      },
      email,
      userId,
      isSuperAdmin: true,
    }
  }

  // Regular user - look up contact in Airtable by email
  const contact = await getContactByEmail(email)

  if (!contact) {
    throw new UnauthorizedError(`No contact found for email: ${email}`)
  }

  if (!contact.companyId) {
    throw new UnauthorizedError('Contact is not associated with a company')
  }

  // Get company details
  const company = await getCompanyById(contact.companyId)

  if (!company) {
    throw new UnauthorizedError('Company not found')
  }

  return {
    companyId: contact.companyId,
    company,
    email,
    userId,
    isSuperAdmin: false,
  }
}

/**
 * Verifies that a resource belongs to the authenticated user's company.
 * Use this to prevent unauthorized access to resources.
 * 
 * @param resourceCompanyId - The company ID associated with the resource
 * @param userCompanyId - The authenticated user's company ID
 * @throws {UnauthorizedError} If the company IDs don't match
 */
export function verifyCompanyAccess(resourceCompanyId: string, userCompanyId: string): void {
  if (resourceCompanyId !== userCompanyId) {
    throw new UnauthorizedError('Access denied: Resource does not belong to your company')
  }
}
