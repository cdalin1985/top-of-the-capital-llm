import { createClient } from '@/utils/supabase/server'
import Link from 'next/link'
import { Users, AlertTriangle, MapPin, Clock } from 'lucide-react'

export default async function AdminPage() {
  const supabase = await createClient()

  // Fetch stats
  const [playersRes, disputesRes, venuesRes, pendingRes] = await Promise.all([
    supabase.from('profiles').select('id', { count: 'exact' }),
    supabase.from('matches').select('id', { count: 'exact' }).eq('status', 'disputed'),
    supabase.from('venues').select('id', { count: 'exact' }).eq('is_active', true),
    supabase.from('matches').select('id', { count: 'exact' }).eq('status', 'challenged'),
  ])

  const stats = [
    {
      label: 'Total Players',
      value: playersRes.count || 0,
      icon: Users,
      href: '/admin/players',
      color: 'text-blue-500',
      bgColor: 'bg-blue-500/10',
    },
    {
      label: 'Disputes',
      value: disputesRes.count || 0,
      icon: AlertTriangle,
      href: '/admin/disputes',
      color: disputesRes.count ? 'text-red-500' : 'text-slate-500',
      bgColor: disputesRes.count ? 'bg-red-500/10' : 'bg-white/5',
    },
    {
      label: 'Active Venues',
      value: venuesRes.count || 0,
      icon: MapPin,
      href: '/admin/venues',
      color: 'text-emerald-500',
      bgColor: 'bg-emerald-500/10',
    },
    {
      label: 'Pending Challenges',
      value: pendingRes.count || 0,
      icon: Clock,
      href: '/admin',
      color: 'text-yellow-500',
      bgColor: 'bg-yellow-500/10',
    },
  ]

  // Fetch recent matches
  const { data: recentMatches } = await supabase
    .from('matches')
    .select(`
      *,
      challenger:profiles!matches_challenger_id_fkey(full_name),
      defender:profiles!matches_defender_id_fkey(full_name)
    `)
    .order('updated_at', { ascending: false })
    .limit(5)

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className={`${stat.bgColor} p-4 rounded-2xl border border-white/5 hover:border-white/10 transition-colors`}
          >
            <div className="flex items-center justify-between mb-2">
              <stat.icon className={`w-5 h-5 ${stat.color}`} />
              <span className={`text-2xl font-black ${stat.color}`}>{stat.value}</span>
            </div>
            <p className="text-xs text-slate-500 font-bold uppercase">{stat.label}</p>
          </Link>
        ))}
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-[10px] font-black uppercase text-slate-500 tracking-[0.3em] mb-3">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Link
            href="/admin/players?action=add"
            className="bg-emerald-500/10 border border-emerald-500/30 p-4 rounded-2xl text-center hover:bg-emerald-500/20 transition-colors"
          >
            <Users className="w-6 h-6 text-emerald-500 mx-auto mb-2" />
            <p className="text-sm font-bold">Add Player</p>
          </Link>
          <Link
            href="/admin/venues?action=add"
            className="bg-blue-500/10 border border-blue-500/30 p-4 rounded-2xl text-center hover:bg-blue-500/20 transition-colors"
          >
            <MapPin className="w-6 h-6 text-blue-500 mx-auto mb-2" />
            <p className="text-sm font-bold">Add Venue</p>
          </Link>
        </div>
      </div>

      {/* Recent Activity */}
      <div>
        <h2 className="text-[10px] font-black uppercase text-slate-500 tracking-[0.3em] mb-3">Recent Matches</h2>
        <div className="space-y-2">
          {recentMatches?.map((match) => (
            <div
              key={match.id}
              className="bg-[#121721] p-3 rounded-xl border border-white/5 flex items-center justify-between"
            >
              <div>
                <p className="text-sm font-bold">
                  {match.challenger?.full_name} vs {match.defender?.full_name}
                </p>
                <p className="text-[10px] text-slate-500 uppercase font-black">
                  {match.discipline} • {match.status}
                </p>
              </div>
              <div className={`px-2 py-1 rounded-lg text-[10px] font-black uppercase ${
                match.status === 'completed' ? 'bg-emerald-500/20 text-emerald-500' :
                match.status === 'disputed' ? 'bg-red-500/20 text-red-500' :
                match.status === 'scheduled' ? 'bg-blue-500/20 text-blue-500' :
                'bg-yellow-500/20 text-yellow-500'
              }`}>
                {match.status}
              </div>
            </div>
          ))}
          {!recentMatches?.length && (
            <p className="text-sm text-slate-500 text-center py-4">No recent matches</p>
          )}
        </div>
      </div>
    </div>
  )
}
