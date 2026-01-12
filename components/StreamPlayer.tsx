'use client'

import MuxPlayer from '@mux/mux-player-react'

export default function StreamPlayer({ playbackId }: { playbackId: string }) {
  if (!playbackId) return null

  return (
    <div className="aspect-video w-full bg-black rounded-2xl overflow-hidden shadow-2xl mb-6">
      <MuxPlayer
        playbackId={playbackId}
        streamType="live"
        metadata={{ video_title: 'League Match' }}
        primaryColor="#10b981"
        secondaryColor="#000000"
      />
    </div>
  )
}
