import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Shield, Users, AlertTriangle, MapPin, Settings, ArrowLeft } from 'lucide-react'

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/')

  // Check if user is admin
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'admin') {
    redirect('/dashboard')
  }

  const navItems = [
    { href: '/admin', icon: Shield, label: 'Overview' },
    { href: '/admin/players', icon: Users, label: 'Players' },
    { href: '/admin/disputes', icon: AlertTriangle, label: 'Disputes' },
    { href: '/admin/venues', icon: MapPin, label: 'Venues' },
    { href: '/admin/settings', icon: Settings, label: 'Settings' },
  ]

  return (
    <div className="min-h-screen bg-[#06080f] text-white">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-[#06080f]/95 backdrop-blur-md border-b border-white/5 px-4 py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Link href="/dashboard" className="p-2 hover:bg-white/5 rounded-full">
              <ArrowLeft className="w-5 h-5 text-slate-400" />
            </Link>
            <div>
              <h1 className="text-xl font-black italic uppercase tracking-tighter">
                Admin <span className="text-emerald-500">Panel</span>
              </h1>
            </div>
          </div>
          <Shield className="w-6 h-6 text-emerald-500" />
        </div>
      </header>

      {/* Navigation */}
      <nav className="px-4 py-3 border-b border-white/5 overflow-x-auto sm:overflow-visible">
        <div className="flex flex-wrap gap-2 sm:flex-nowrap">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 transition-colors text-sm font-bold whitespace-nowrap"
            >
              <item.icon className="w-4 h-4 text-emerald-500" />
              {item.label}
            </Link>
          ))}
        </div>
      </nav>

      {/* Content */}
      <main className="p-4">
        {children}
      </main>
    </div>
  )
}
