import { getDay } from 'date-fns'

export const VENUES = {
  VALLEY_HUB: 'Valley Hub',
  EAGLES_4040: 'Eagles 4040'
}

export function getAvailableTimeSlots(venue: string, date: Date) {
  const dayOfWeek = getDay(date);
  if (venue === VENUES.EAGLES_4040 && dayOfWeek === 2) return [];

  const slots: string[] = [];
  const startHour = 10;
  const endHour = venue === VENUES.VALLEY_HUB ? 24 : 22;

  for (let hour = startHour; hour <= endHour; hour++) {
    const period = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour;
    slots.push(`${displayHour}:00 ${period}`);
    if (hour !== endHour) slots.push(`${displayHour}:30 ${period}`);
  }
  return slots;
}
