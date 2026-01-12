'use client'
import { useState } from 'react'
import { MapPin, Plus, Edit2, Trash2, X, Check } from 'lucide-react'
import { createVenue, updateVenue, deleteVenue } from '@/app/actions/admin'
import { Venue } from '@/types/database'

interface VenueManagerProps {
  venues: Venue[]
}

export default function VenueManager({ venues }: VenueManagerProps) {
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingVenue, setEditingVenue] = useState<Venue | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Add venue form state
  const [newName, setNewName] = useState('')
  const [newAddress, setNewAddress] = useState('')

  const handleAddVenue = async () => {
    if (!newName) return
    setIsSubmitting(true)
    try {
      await createVenue(newName, newAddress)
      setShowAddForm(false)
      setNewName('')
      setNewAddress('')
    } catch (error) {
      console.error('Failed to add venue:', error)
      alert('Failed to add venue')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleUpdateVenue = async () => {
    if (!editingVenue) return
    setIsSubmitting(true)
    try {
      await updateVenue(editingVenue.id, {
        name: editingVenue.name,
        address: editingVenue.address || undefined,
        is_active: editingVenue.is_active,
      })
      setEditingVenue(null)
    } catch (error) {
      console.error('Failed to update venue:', error)
      alert('Failed to update venue')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteVenue = async (venueId: string) => {
    if (!confirm('Deactivate this venue?')) return
    setIsSubmitting(true)
    try {
      await deleteVenue(venueId)
    } catch (error) {
      console.error('Failed to delete venue:', error)
      alert('Failed to delete venue')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleReactivate = async (venue: Venue) => {
    setIsSubmitting(true)
    try {
      await updateVenue(venue.id, { is_active: true })
    } catch (error) {
      console.error('Failed to reactivate venue:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-black uppercase">Venue Management</h2>
        <button
          onClick={() => setShowAddForm(true)}
          className="flex w-full items-center justify-center gap-2 bg-emerald-500 px-4 py-2 rounded-xl font-bold text-sm sm:w-auto"
        >
          <Plus className="w-4 h-4" /> Add Venue
        </button>
      </div>

      {/* Add Venue Form */}
      {showAddForm && (
        <div className="bg-[#121721] p-4 rounded-2xl border border-emerald-500/30 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-bold">Add New Venue</h3>
            <button onClick={() => setShowAddForm(false)} className="p-1 hover:bg-white/10 rounded">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-3">
            <input
              type="text"
              placeholder="Venue Name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm"
            />
            <input
              type="text"
              placeholder="Address"
              value={newAddress}
              onChange={(e) => setNewAddress(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm"
            />
            <button
              onClick={handleAddVenue}
              disabled={isSubmitting || !newName}
              className="w-full bg-emerald-500 py-3 rounded-xl font-bold text-sm disabled:opacity-50"
            >
              {isSubmitting ? 'Adding...' : 'Add Venue'}
            </button>
          </div>
        </div>
      )}

      {/* Venue List */}
      <div className="space-y-2">
        {venues.map((venue) => (
          <div
            key={venue.id}
            className={`bg-[#121721] p-4 rounded-2xl border flex flex-col gap-3 sm:flex-row sm:items-center ${
              venue.is_active ? 'border-white/5' : 'border-red-500/30 opacity-60'
            }`}
          >
            {/* Icon */}
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
              venue.is_active ? 'bg-emerald-500/20' : 'bg-red-500/20'
            }`}>
              <MapPin className={`w-5 h-5 ${venue.is_active ? 'text-emerald-500' : 'text-red-400'}`} />
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              {editingVenue?.id === venue.id ? (
                <div className="space-y-2">
                  <input
                    type="text"
                    value={editingVenue.name}
                    onChange={(e) => setEditingVenue({ ...editingVenue, name: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    value={editingVenue.address || ''}
                    onChange={(e) => setEditingVenue({ ...editingVenue, address: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm"
                    placeholder="Address"
                  />
                </div>
              ) : (
                <>
                  <p className="font-bold text-sm truncate">
                    {venue.name}
                    {!venue.is_active && <span className="text-red-400 ml-2">(Inactive)</span>}
                  </p>
                  <p className="text-[10px] text-slate-500 uppercase font-black">
                    {venue.address || 'No address'}
                  </p>
                </>
              )}
            </div>

            {/* Actions */}
            {editingVenue?.id === venue.id ? (
              <div className="flex gap-2">
                <button
                  onClick={handleUpdateVenue}
                  disabled={isSubmitting}
                  className="p-2 bg-emerald-500/20 rounded-lg hover:bg-emerald-500/30"
                >
                  <Check className="w-4 h-4 text-emerald-500" />
                </button>
                <button
                  onClick={() => setEditingVenue(null)}
                  className="p-2 bg-white/5 rounded-lg hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex gap-1">
                <button
                  onClick={() => setEditingVenue(venue)}
                  className="p-2 bg-white/5 rounded-lg hover:bg-white/10"
                  title="Edit"
                >
                  <Edit2 className="w-4 h-4 text-slate-400" />
                </button>
                {venue.is_active ? (
                  <button
                    onClick={() => handleDeleteVenue(venue.id)}
                    className="p-2 bg-white/5 rounded-lg hover:bg-red-500/20"
                    title="Deactivate"
                  >
                    <Trash2 className="w-4 h-4 text-red-400" />
                  </button>
                ) : (
                  <button
                    onClick={() => handleReactivate(venue)}
                    className="p-2 bg-emerald-500/20 rounded-lg hover:bg-emerald-500/30"
                    title="Reactivate"
                  >
                    <Check className="w-4 h-4 text-emerald-500" />
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {venues.length === 0 && (
        <div className="text-center py-10">
          <MapPin className="w-10 h-10 text-slate-700 mx-auto mb-3" />
          <p className="text-slate-500">No venues yet</p>
        </div>
      )}
    </div>
  )
}
