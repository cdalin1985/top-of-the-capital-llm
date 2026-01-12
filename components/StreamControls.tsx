'use client'

import { useState, useEffect } from 'react'
import { startMatchStream, endMatchStream, getStreamCredentials } from '@/app/actions/streaming'
import { Video, StopCircle, Copy, Check } from 'lucide-react'

interface StreamControlsProps {
  matchId: string
  isLive: boolean
  isParticipant: boolean
}

export default function StreamControls({
  matchId,
  isLive,
  isParticipant
}: StreamControlsProps) {
  const [loading, setLoading] = useState(false)
  const [streamData, setStreamData] = useState<{ serverUrl: string; streamKey: string } | null>(null)
  const [copied, setCopied] = useState(false)

  // If live and participant, fetch existing credentials
  useEffect(() => {
    if (isLive && isParticipant && !streamData) {
      getStreamCredentials(matchId).then(data => {
        if (data) setStreamData(data)
      })
    }
  }, [isLive, isParticipant, matchId, streamData])

  const handleStartStream = async () => {
    setLoading(true)
    try {
      const data = await startMatchStream(matchId)
      setStreamData(data)
    } catch (err) {
      console.error(err)
      alert('Failed to start stream. Check console.')
    } finally {
      setLoading(false)
    }
  }

  const handleEndStream = async () => {
    if (!confirm('Are you sure you want to stop the stream?')) return
    setLoading(true)
    try {
      await endMatchStream(matchId)
      setStreamData(null)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (!isParticipant) {
    if (isLive) {
      return (
        <div className="flex items-center gap-2 text-red-500 font-bold animate-pulse mb-4">
          <div className="w-2 h-2 bg-red-500 rounded-full" />
          LIVE NOW
        </div>
      )
    }
    return null
  }

  return (
    <div className="bg-[#121721] border border-white/10 rounded-2xl p-4 mb-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-black uppercase text-slate-400">Stream Controls</h3>
        {isLive && (
          <div className="flex items-center gap-2 text-red-500 text-xs font-bold px-2 py-1 bg-red-500/10 rounded-lg">
            <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
            ON AIR
          </div>
        )}
      </div>

      {!isLive ? (
        <button
          onClick={handleStartStream}
          disabled={loading}
          className="w-full bg-blue-600 hover:bg-blue-500 py-3 rounded-xl flex items-center justify-center gap-2 font-bold transition-all"
        >
          {loading ? 'Setting up...' : (
            <>
              <Video size={18} />
              Start Live Stream
            </>
          )}
        </button>
      ) : (
        <div className="space-y-4">
          {streamData ? (
            <div className="space-y-3">
              <div className="bg-black/40 p-3 rounded-xl border border-white/5">
                <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">Server URL</p>
                <div className="flex items-center justify-between gap-2">
                  <code className="text-xs text-blue-300 truncate select-all">{streamData.serverUrl}</code>
                  <button onClick={() => copyToClipboard(streamData.serverUrl)} className="text-slate-400 hover:text-white">
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                  </button>
                </div>
              </div>

              <div className="bg-black/40 p-3 rounded-xl border border-white/5">
                <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">Stream Key</p>
                <div className="flex items-center justify-between gap-2">
                  <code className="text-xs text-emerald-300 truncate select-all">
                    {streamData.streamKey}
                  </code>
                  <button onClick={() => copyToClipboard(streamData.streamKey)} className="text-slate-400 hover:text-white">
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                  </button>
                </div>
              </div>

              <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl">
                <p className="text-xs text-blue-200">
                  Enter these details into your broadcasting app (Larix, Streamlabs, OBS) to go live.
                </p>
              </div>
            </div>
          ) : (
            <div className="text-center py-4">
              <p className="text-sm text-slate-400">Loading credentials...</p>
            </div>
          )}

          <button
            onClick={handleEndStream}
            disabled={loading}
            className="w-full bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 py-3 rounded-xl flex items-center justify-center gap-2 font-bold transition-all"
          >
            <StopCircle size={18} />
            End Stream
          </button>
        </div>
      )}
    </div>
  )
}
