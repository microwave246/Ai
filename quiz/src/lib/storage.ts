import type { Friend, HistoryEntry, Profile } from './types'

const KEYS = {
  profile: 'mindclash.profile',
  friends: 'mindclash.friends',
  history: 'mindclash.history',
  sound: 'mindclash.sound',
}

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage full or blocked — non-fatal */
  }
}

export const loadProfile = () => read<Profile | null>(KEYS.profile, null)
export const saveProfile = (p: Profile) => write(KEYS.profile, p)
export const loadFriends = () => read<Friend[]>(KEYS.friends, [])
export const saveFriends = (f: Friend[]) => write(KEYS.friends, f)
export const loadHistory = () => read<HistoryEntry[]>(KEYS.history, [])
export const saveHistory = (h: HistoryEntry[]) => write(KEYS.history, h.slice(0, 100))
export const loadSound = () => read<boolean>(KEYS.sound, true)
export const saveSound = (on: boolean) => write(KEYS.sound, on)

// Unambiguous alphabet: no 0/O, 1/I/L.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

export function generateCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8))
  const chars = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length])
  return `${chars.slice(0, 4).join('')}-${chars.slice(4).join('')}`
}

/** Normalises user input like "abcd efgh" / "ABCDEFGH" / "abcd-efgh" → "ABCD-EFGH". */
export function normalizeCode(input: string): string | null {
  const clean = input.toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (clean.length !== 8) return null
  if ([...clean].some((c) => !ALPHABET.includes(c))) return null
  return `${clean.slice(0, 4)}-${clean.slice(4)}`
}

export function uid(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(16).padStart(2, '0')).join('')
}
