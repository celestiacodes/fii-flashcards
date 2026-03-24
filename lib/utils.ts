import { Attendee, SwipeRecord } from './types';

const PICKS_KEY = 'fii-flashcards-picks';

export function getPicks(): SwipeRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(PICKS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function savePick(record: SwipeRecord): void {
  const picks = getPicks();
  // Avoid duplicates
  const exists = picks.some(p => p.attendeeNumber === record.attendeeNumber);
  if (!exists) {
    picks.unshift(record);
    localStorage.setItem(PICKS_KEY, JSON.stringify(picks));
  }
}

export function removePick(attendeeNumber: number): void {
  const picks = getPicks().filter(p => p.attendeeNumber !== attendeeNumber);
  localStorage.setItem(PICKS_KEY, JSON.stringify(picks));
}

export function clearPicks(): void {
  localStorage.removeItem(PICKS_KEY);
}

export function getPickedNumbers(): Set<number> {
  return new Set(getPicks().map(p => p.attendeeNumber));
}

export function filterAttendees(
  attendees: Attendee[],
  category: string | null,
  pickedNumbers: Set<number>
): Attendee[] {
  let filtered = attendees.filter(a => !pickedNumbers.has(a.number));
  if (category && category !== 'all') {
    filtered = filtered.filter(a => a.category === category);
  }
  return filtered;
}

export const CATEGORIES = [
  'all',
  'Investors',
  'Tech/AI',
  'EdTech',
  'AI/EdTech',
  'Investors/VC',
  'Investors/Crypto',
  'Investors/Finance',
  'Investors/Development',
  'Middle East',
  'Middle East/Investors',
  'Longevity/Health',
  'Tech/Crypto',
  'Tech/Manufacturing',
  'Other',
];

export function triggerHaptic(pattern: number | number[] = 10): void {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(pattern);
    } catch {
      // ignore
    }
  }
}
