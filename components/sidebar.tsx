'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { UserButton } from '@clerk/nextjs'
import {
  LayoutDashboard,
  Clock,
  FileText,
  CheckSquare,
  Menu,
  X,
  Shield,
} from 'lucide-react'
import { useState, useEffect } from 'react'
import { Button } from './ui/button'
import { CompanySelector } from './company-selector'

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Time Tracking', href: '/time-tracking', icon: Clock },
  { name: 'Invoices', href: '/invoices', icon: FileText },
  { name: 'Tasks', href: '/tasks', icon: CheckSquare },
]

interface SidebarProps {
  isSuperAdmin: boolean
  companies: Array<{ id: string; name: string }>
  currentCompanyId: string | undefined
}

export function Sidebar({ 
  isSuperAdmin, 
  companies,
  currentCompanyId 
}: SidebarProps) {
  const pathname = usePathname()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  
  // Ensure consistent rendering by not showing company selector until hydrated
  const [isMounted, setIsMounted] = useState(false)
  
  useEffect(() => {
    setIsMounted(true)
  }, [])

  return (
    <>
      {/* Mobile menu button */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-sidebar border-b border-sidebar-border p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center">
            <span className="text-primary-foreground font-bold text-sm">P</span>
          </div>
          <span className="font-semibold text-lg">Portal</span>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </Button>
      </div>

      {/* Mobile menu overlay */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-background/80 backdrop-blur-sm z-40"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed top-0 left-0 z-40 h-screen w-64 transition-transform duration-300 ease-in-out lg:translate-x-0',
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full',
          'bg-sidebar border-r border-sidebar-border flex flex-col'
        )}
      >
        {/* Logo */}
        <div className="p-6 border-b border-sidebar-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-lg">P</span>
            </div>
            <div>
              <h1 className="font-bold text-lg">Portal</h1>
              <p className="text-xs text-muted-foreground">Client Portal</p>
            </div>
          </div>
          {isMounted && isSuperAdmin && (
            <div className="mt-3 flex items-center gap-2 px-3 py-2 bg-purple-500/10 border border-purple-500/20 rounded-lg">
              <Shield className="h-4 w-4 text-purple-400" />
              <span className="text-xs font-medium text-purple-400">Super Admin</span>
            </div>
          )}
        </div>

        {/* Company Selector (Super Admin only) */}
        {isMounted && isSuperAdmin && companies.length > 0 && (
          <CompanySelector 
            companies={companies} 
            currentCompanyId={currentCompanyId}
          />
        )}

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-2">
          {navigation.map((item) => {
            const isActive = pathname === item.href
            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  'flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                    : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                )}
              >
                <item.icon className="h-5 w-5" />
                {item.name}
              </Link>
            )
          })}
        </nav>

        {/* User section */}
        <div className="p-4 border-t border-sidebar-border">
          <div className="flex items-center gap-3 px-2">
            <UserButton
              appearance={{
                elements: {
                  avatarBox: 'w-10 h-10',
                },
              }}
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">Account</p>
              <p className="text-xs text-muted-foreground">Manage settings</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  )
}
