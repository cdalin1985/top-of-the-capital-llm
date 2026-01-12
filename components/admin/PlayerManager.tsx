'use client'
import { useState } from 'react'
import { Users, Plus, Edit2, Trash2, Crown, ArrowUp, X, Check } from 'lucide-react'
import { createPlayer, updatePlayer, removePlayer, adjustRanking } from '@/app/actions/admin'
import { Profile } from '@/types/database'

interface PlayerManagerProps {
  players: Profile[]
}

export default function PlayerManager({ players }: PlayerManagerProps) {
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingPlayer, setEditingPlayer] = useState<Profile | null>(null)
  const [adjustingRank, setAdjustingRank] = useState<string | null>(null)
  const [newRank, setNewRank] = useState<number>(1)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Add player form state
  const [newEmail, setNewEmail] = useState('')
  const [newName, setNewName] = useState('')
  const [newFargo, setNewFargo] = useState(400)

  const handleAddPlayer = async () => {
    if (!newEmail || !newName) return
    setIsSubmitting(true)
    try {
      await createPlayer(newEmail, newName, newFargo)
      setShowAddForm(false)
      setNewEmail('')
      setNewName('')
      setNewFargo(400)
    } catch (error) {
      console.error('Failed to add player:', error)
      alert('Failed to add player')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleUpdatePlayer = async () => {
    if (!editingPlayer) return
    setIsSubmitting(true)
    try {
      await updatePlayer(editingPlayer.id, {
        full_name: editingPlayer.full_name,
        fargo_rating: editingPlayer.fargo_rating,
        role: editingPlayer.role,
      })
      setEditingPlayer(null)
    } catch (error) {
      console.error('Failed to update player:', error)
      alert('Failed to update player')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleRemovePlayer = async (playerId: string) => {
    if (!confirm('Remove this player from the ladder?')) return
    setIsSubmitting(true)
    try {
      await removePlayer(playerId)
    } catch (error) {
      console.error('Failed to remove player:', error)
      alert('Failed to remove player')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleAdjustRank = async (playerId: string) => {
    setIsSubmitting(true)
    try {
      await adjustRanking(playerId, newRank)
      setAdjustingRank(null)
    } catch (error) {
      console.error('Failed to adjust rank:', error)
      alert('Failed to adjust rank')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-black uppercase">Player Management</h2>
        <button
          onClick={() => setShowAddForm(true)}
          className="flex w-full items-center justify-center gap-2 bg-emerald-500 px-4 py-2 rounded-xl font-bold text-sm sm:w-auto"
        >
          <Plus className="w-4 h-4" /> Add Player
        </button>
      </div>

      {/* Add Player Form */}
      {showAddForm && (
        <div className="bg-[#121721] p-4 rounded-2xl border border-emerald-500/30 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-bold">Add New Player</h3>
            <button onClick={() => setShowAddForm(false)} className="p-1 hover:bg-white/10 rounded">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-3">
            <input
              type="email"
              placeholder="Email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm"
            />
            <input
              type="text"
              placeholder="Full Name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm"
            />
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="number"
                placeholder="Fargo Rating"
                value={newFargo}
                onChange={(e) => setNewFargo(parseInt(e.target.value) || 400)}
                className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm"
              />
              <button
                onClick={handleAddPlayer}
                disabled={isSubmitting || !newEmail || !newName}
                className="w-full bg-emerald-500 px-6 py-3 rounded-xl font-bold text-sm disabled:opacity-50 sm:w-auto"
              >
                {isSubmitting ? 'Adding...' : 'Add'}
              </button>
            </div>
          </div>
          <p className="text-[10px] text-slate-500">Default password: ChangeMe123!</p>
        </div>
      )}

      {/* Player List */}
      <div className="space-y-2">
        {players.map((player, index) => (
          <div
            key={player.id}
            className={`bg-[#121721] p-4 rounded-2xl border flex flex-col gap-3 sm:flex-row sm:items-center ${
              player.role === 'admin' ? 'border-emerald-500/30' : 'border-white/5'
            }`}
          >
            {/* Rank */}
            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-sm ${
              index === 0 ? 'bg-yellow-500/20 text-yellow-500' :
              player.role === 'admin' ? 'bg-emerald-500/20 text-emerald-500' :
              'bg-white/5 text-slate-500'
            }`}>
              {index === 0 ? <Crown className="w-5 h-5" /> : player.ladder_rank || '-'}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              {editingPlayer?.id === player.id ? (
                <div className="space-y-2">
                  <input
                    type="text"
                    value={editingPlayer.full_name}
                    onChange={(e) => setEditingPlayer({ ...editingPlayer, full_name: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm"
                  />
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={editingPlayer.fargo_rating}
                      onChange={(e) => setEditingPlayer({ ...editingPlayer, fargo_rating: parseInt(e.target.value) || 400 })}
                      className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm"
                      placeholder="Fargo"
                    />
                    <select
                      value={editingPlayer.role}
                      onChange={(e) => setEditingPlayer({ ...editingPlayer, role: e.target.value as 'player' | 'admin' })}
                      className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm"
                    >
                      <option value="player">Player</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                </div>
              ) : (
                <>
                  <p className="font-bold text-sm truncate">
                    {player.full_name}
                    {player.role === 'admin' && <span className="text-emerald-500 ml-2">(Admin)</span>}
                  </p>
                  <p className="text-[10px] text-slate-500 uppercase font-black">
                    Fargo {player.fargo_rating} • {player.email}
                  </p>
                </>
              )}
            </div>

            {/* Rank Adjustment */}
            {adjustingRank === player.id ? (
              <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center">
                <input
                  type="number"
                  value={newRank}
                  onChange={(e) => setNewRank(parseInt(e.target.value) || 1)}
                  min={1}
                  max={players.length}
                  className="w-20 bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-sm text-center"
                />
                <div className="flex gap-2">
                  <button
                    onClick={() => handleAdjustRank(player.id)}
                    disabled={isSubmitting}
                    className="p-2 bg-emerald-500/20 rounded-lg hover:bg-emerald-500/30"
                  >
                    <Check className="w-4 h-4 text-emerald-500" />
                  </button>
                  <button
                    onClick={() => setAdjustingRank(null)}
                    className="p-2 bg-white/5 rounded-lg hover:bg-white/10"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : editingPlayer?.id === player.id ? (
              <div className="flex gap-2">
                <button
                  onClick={handleUpdatePlayer}
                  disabled={isSubmitting}
                  className="p-2 bg-emerald-500/20 rounded-lg hover:bg-emerald-500/30"
                >
                  <Check className="w-4 h-4 text-emerald-500" />
                </button>
                <button
                  onClick={() => setEditingPlayer(null)}
                  className="p-2 bg-white/5 rounded-lg hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap gap-1">
                <button
                  onClick={() => {
                    setAdjustingRank(player.id)
                    setNewRank(player.ladder_rank || 1)
                  }}
                  className="p-2 bg-white/5 rounded-lg hover:bg-white/10"
                  title="Adjust Rank"
                >
                  <ArrowUp className="w-4 h-4 text-blue-500" />
                </button>
                <button
                  onClick={() => setEditingPlayer(player)}
                  className="p-2 bg-white/5 rounded-lg hover:bg-white/10"
                  title="Edit"
                >
                  <Edit2 className="w-4 h-4 text-slate-400" />
                </button>
                <button
                  onClick={() => handleRemovePlayer(player.id)}
                  className="p-2 bg-white/5 rounded-lg hover:bg-red-500/20"
                  title="Remove from Ladder"
                >
                  <Trash2 className="w-4 h-4 text-red-400" />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {players.length === 0 && (
        <div className="text-center py-10">
          <Users className="w-10 h-10 text-slate-700 mx-auto mb-3" />
          <p className="text-slate-500">No players yet</p>
        </div>
      )}
    </div>
  )
}
