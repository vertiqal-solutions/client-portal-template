import { getCompanyAccess } from '@/lib/auth';
import { getAllCompanies } from '@/lib/airtable';
import { Sidebar } from './sidebar';
import { cookies } from 'next/headers';

export async function SidebarWrapper() {
  try {
    const { isSuperAdmin } = await getCompanyAccess();

    let companies: Array<{ id: string; name: string }> = [];
    let currentCompanyId: string | undefined;

    if (isSuperAdmin) {
      // Fetch all companies for the selector
      const allCompanies = await getAllCompanies();
      companies = allCompanies.map((c) => ({ id: c.id, name: c.name }));

      // Get current selected company from cookie
      const cookieStore = await cookies();
      currentCompanyId = cookieStore.get('viewAsCompany')?.value;
    }

    return (
      <Sidebar
        isSuperAdmin={isSuperAdmin}
        companies={companies}
        currentCompanyId={currentCompanyId}
      />
    );
  } catch (error) {
    console.error('Error in SidebarWrapper:', error);
    // Fallback to basic sidebar
    return (
      <Sidebar
        isSuperAdmin={false}
        companies={[]}
        currentCompanyId={undefined}
      />
    );
  }
}
