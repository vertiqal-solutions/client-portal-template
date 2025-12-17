import { SidebarWrapper } from '@/components/sidebar-wrapper'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-background">
      <SidebarWrapper />
      <main className="lg:pl-64">
        {/* Add top padding on mobile to account for fixed header */}
        <div className="pt-20 lg:pt-10 px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </div>
      </main>
    </div>
  )
}

