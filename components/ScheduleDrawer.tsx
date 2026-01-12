'use client'
import { useState } from 'react'
import { X, MapPin, Calendar, Clock, Check, XCircle } from 'lucide-react'
import { finalizeMatch } from '@/app/actions/matches'
import { format, addDays } from 'date-fns'

interface Venue {
  id: string
  name: string
  address: string
}

interface Profile {
  id: string
  full_name: string
  ladder_rank: number | null
}

interface Match {
  id: string
  challenger_id: string
  discipline: string
  race_to: number
}

interface ScheduleDrawerProps {
  match: Match
  profiles: Profile[]
  venues: Venue[]
  onClose: () => void
  onDecline: () => void
}

export default function ScheduleDrawer({ match, profiles, venues, onClose, onDecline }: ScheduleDrawerProps) {
  const [selectedVenue, setSelectedVenue] = useState<Venue | null>(null)
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [selectedTime, setSelectedTime] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const challenger = profiles?.find((p) => p.id === match.challenger_id)

  // Generate next 7 days
  const availableDates = Array.from({ length: 7 }, (_, i) => addDays(new Date(), i + 1))

  // Generate time slots (simplified version)
  const getTimeSlots = () => {
    if (!selectedVenue || !selectedDate) return []

    const dayOfWeek = selectedDate.getDay()
    // Eagles 4040 closed on Tuesdays
    if (selectedVenue.name === 'Eagles 4040' && dayOfWeek === 2) return []

    const slots: string[] = []
    const startHour = 10
    const endHour = selectedVenue.name === 'Valley Hub' ? 24 : 22

    for (let hour = startHour; hour < endHour; hour++) {
      const period = hour >= 12 ? 'PM' : 'AM'
      const displayHour = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour
      slots.push(`${displayHour}:00 ${period}`)
      slots.push(`${displayHour}:30 ${period}`)
    }
    return slots
  }

  const timeSlots = getTimeSlots()
  const canSubmit = selectedVenue && selectedDate && selectedTime

  const handleAccept = async () => {
    if (!canSubmit) return
    setIsSubmitting(true)
    try {
      // Combine date and time into ISO string
      const [time, period] = selectedTime!.split(' ')
      const [hours, minutes] = time.split(':').map(Number)
      let hour24 = hours
      if (period === 'PM' && hours !== 12) hour24 += 12
      if (period === 'AM' && hours === 12) hour24 = 0

      const scheduledTime = new Date(selectedDate!)
      scheduledTime.setHours(hour24, minutes, 0, 0)

      await finalizeMatch(match.id, selectedVenue!.id, scheduledTime.toISOString())
      onClose()
    } catch (error) {
      console.error('Failed to schedule match:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-md bg-[#06080f] rounded-t-[3rem] p-8 border-t border-emerald-500/30 max-h-[85vh] overflow-y-auto animate-scale-in origin-bottom">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-black uppercase italic">Accept Challenge</h2>
          <button onClick={onClose} className="p-2 bg-white/5 rounded-full hover:bg-white/10 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Challenger Info */}
        <div className="bg-white/5 p-4 rounded-2xl border border-white/5 mb-6">
          <p className="text-[10px] text-slate-500 uppercase font-black mb-1">Challenge From</p>
          <p className="font-bold text-lg">{challenger?.full_name}</p>
          <p className="text-[10px] text-slate-500 uppercase font-black">
            {match.discipline} • Race to {match.race_to} • Rank #{challenger?.ladder_rank}
          </p>
        </div>

        {/* Venue Selection */}
        <div className="mb-6">
          <p className="text-[10px] text-slate-500 uppercase font-black mb-3 flex items-center gap-2">
            <MapPin className="w-3 h-3" /> Select Venue
          </p>
          <div className="space-y-2">
            {venues?.map((venue: Venue) => (
              <button
                key={venue.id}
                onClick={() => {
                  setSelectedVenue(venue)
                  setSelectedTime(null) // Reset time when venue changes
                }}
                className={`w-full p-4 rounded-2xl border text-left transition-all active:scale-[0.98] ${
                  selectedVenue?.id === venue.id
                    ? 'border-emerald-500 bg-emerald-500/10 shadow-lg shadow-emerald-900/20'
                    : 'border-white/5 bg-white/5 hover:bg-white/10'
                }`}
              >
                <p className="font-bold text-sm">{venue.name}</p>
                <p className="text-[10px] text-slate-500">{venue.address}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Date Selection */}
        {selectedVenue && (
          <div className="mb-6 animate-fade-in-up">
            <p className="text-[10px] text-slate-500 uppercase font-black mb-3 flex items-center gap-2">
              <Calendar className="w-3 h-3" /> Select Date
            </p>
            <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
              {availableDates.map((date) => {
                const isClosed = selectedVenue.name === 'Eagles 4040' && date.getDay() === 2
                return (
                  <button
                    key={date.toISOString()}
                    onClick={() => {
                      if (!isClosed) {
                        setSelectedDate(date)
                        setSelectedTime(null)
                      }
                    }}
                    disabled={isClosed}
                    className={`flex-shrink-0 p-3 rounded-xl text-center min-w-[70px] transition-all active:scale-95 ${
                      selectedDate?.toDateString() === date.toDateString()
                        ? 'border-emerald-500 bg-emerald-500/10 border shadow-lg shadow-emerald-900/20'
                        : isClosed
                        ? 'bg-white/5 opacity-30 cursor-not-allowed'
                        : 'border-white/5 bg-white/5 border hover:bg-white/10'
                }`}
                  >
                    <p className="text-[10px] text-slate-500 uppercase">{format(date, 'EEE')}</p>
                    <p className="font-bold">{format(date, 'd')}</p>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Time Selection */}
        {selectedDate && timeSlots.length > 0 && (
          <div className="mb-6 animate-fade-in-up delay-75">
            <p className="text-[10px] text-slate-500 uppercase font-black mb-3 flex items-center gap-2">
              <Clock className="w-3 h-3" /> Select Time
            </p>
            <div className="grid grid-cols-4 gap-2 max-h-40 overflow-y-auto no-scrollbar">
              {timeSlots.map((slot) => (
                <button
                  key={slot}
                  onClick={() => setSelectedTime(slot)}
                  className={`p-2 rounded-xl text-xs font-bold transition-all active:scale-95 ${
                    selectedTime === slot
                      ? 'border-emerald-500 bg-emerald-500/10 border shadow-lg shadow-emerald-900/20'
                      : 'border-white/5 bg-white/5 border hover:bg-white/10'
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Closed message */}
        {selectedDate && timeSlots.length === 0 && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-2xl animate-scale-in">
            <p className="text-xs text-red-400 font-bold">This venue is closed on Tuesdays</p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3">
          <button
            onClick={onDecline}
            className="flex-1 bg-white/5 py-4 rounded-2xl font-black uppercase tracking-widest text-sm flex items-center justify-center gap-2 hover:bg-red-500/20 transition-all active:scale-95"
          >
            <XCircle className="w-4 h-4" /> Decline
          </button>
          <button
            onClick={handleAccept}
            disabled={!canSubmit || isSubmitting}
            className="flex-1 bg-emerald-600 hover:bg-emerald-500 py-4 rounded-2xl font-black uppercase tracking-widest text-sm flex items-center justify-center gap-2 disabled:opacity-20 transition-all active:scale-95 shadow-[0_0_30px_rgba(16,185,129,0.2)]"
          >
            <Check className="w-4 h-4" /> {isSubmitting ? 'Accepting...' : 'Accept'}
          </button>
        </div>
      </div>
    </div>
  )
}
