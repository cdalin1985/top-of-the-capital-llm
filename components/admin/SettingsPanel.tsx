'use client'
import { useState } from 'react'
import { Settings, Save } from 'lucide-react'
import { updateLeagueSettings } from '@/app/actions/admin'
import { LeagueSettings } from '@/types/database'

interface SettingsPanelProps {
  settings: LeagueSettings | null
}

export default function SettingsPanel({ settings }: SettingsPanelProps) {
  const [challengeRange, setChallengeRange] = useState(settings?.challenge_range ?? 5)
  const [expiryDays, setExpiryDays] = useState(settings?.challenge_expiry_days ?? 14)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [saved, setSaved] = useState(false)

  const handleSave = async () => {
    setIsSubmitting(true)
    try {
      await updateLeagueSettings({
        challenge_range: challengeRange,
        challenge_expiry_days: expiryDays,
      })
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } catch (error) {
      console.error('Failed to save settings:', error)
      alert('Failed to save settings')
    } finally {
      setIsSubmitting(false)
    }
  }

  const hasChanges =
    challengeRange !== (settings?.challenge_range ?? 5) ||
    expiryDays !== (settings?.challenge_expiry_days ?? 14)

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-black uppercase">League Settings</h2>

      <div className="bg-[#121721] p-6 rounded-2xl border border-white/5 space-y-6">
        {/* Challenge Range */}
        <div>
          <label className="block text-sm font-bold mb-2">Challenge Range</label>
          <p className="text-[10px] text-slate-500 mb-3">
            Players can challenge opponents within this many ranks of their position.
            The #1 ranked player can always challenge anyone regardless of this setting.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
            <input
              type="range"
              min={1}
              max={20}
              value={challengeRange}
              onChange={(e) => setChallengeRange(parseInt(e.target.value))}
              className="w-full flex-1 accent-emerald-500"
            />
            <div className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-center sm:w-20">
              <span className="text-xl font-black">±{challengeRange}</span>
            </div>
          </div>
        </div>

        {/* Challenge Expiry */}
        <div>
          <label className="block text-sm font-bold mb-2">Challenge Expiry (Days)</label>
          <p className="text-[10px] text-slate-500 mb-3">
            If a defender does not respond to a challenge within this many days,
            they forfeit and the challenger wins by default.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
            <input
              type="range"
              min={3}
              max={30}
              value={expiryDays}
              onChange={(e) => setExpiryDays(parseInt(e.target.value))}
              className="w-full flex-1 accent-emerald-500"
            />
            <div className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-center sm:w-20">
              <span className="text-xl font-black">{expiryDays}</span>
            </div>
          </div>
        </div>

        {/* Save Button */}
        <button
          onClick={handleSave}
          disabled={isSubmitting || !hasChanges}
          className={`w-full py-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-colors ${
            saved
              ? 'bg-emerald-500 text-white'
              : hasChanges
              ? 'bg-emerald-500/20 border border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/30'
              : 'bg-white/5 text-slate-500'
          }`}
        >
          {saved ? (
            <>
              <Save className="w-4 h-4" />
              Saved!
            </>
          ) : isSubmitting ? (
            'Saving...'
          ) : (
            <>
              <Settings className="w-4 h-4" />
              Save Settings
            </>
          )}
        </button>
      </div>

      {/* Info Card */}
      <div className="bg-blue-500/10 border border-blue-500/30 p-4 rounded-2xl">
        <p className="text-xs text-blue-400">
          <strong>Note:</strong> Changes to these settings apply to new challenges only.
          Existing challenges will use the settings that were active when they were created.
        </p>
      </div>
    </div>
  )
}

