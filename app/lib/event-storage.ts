import fs from 'fs'
import path from 'path'

export interface EventData {
  eventName: string
  eventDate: string
  eventTime: string
  meetupPoint: string
  destination: string
  isEventActive: boolean
  earlyBirdPrice: number
  earlyBirdCutoff: string
  regularPrice: number
  currency: string
  contactPhone: string
  tillNumber: string
}

// Default event data
const DEFAULT_EVENT: EventData = {
  eventName: "Vibe to Guide - Nairobi Edition",
  eventDate: "Saturday, 27th June 2025",
  eventTime: "7:00 AM",
  meetupPoint: "Archives CBD, Nairobi",
  destination: "Ngong Hills, Kajiado County",
  isEventActive: false,
  earlyBirdPrice: 1500,
  earlyBirdCutoff: "2025-06-15",
  regularPrice: 1500,
  currency: "KES",
  contactPhone: "0717156825",
  tillNumber: "6596362",
}

// Path to persistent storage file
const DATA_DIR = path.join(process.cwd(), '.data')
const EVENT_FILE = path.join(DATA_DIR, 'event-data.json')

// Ensure data directory exists
function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true })
  }
}

// Load event data from file
function loadFromFile(): EventData {
  try {
    ensureDataDir()
    if (fs.existsSync(EVENT_FILE)) {
      const data = fs.readFileSync(EVENT_FILE, 'utf-8')
      return JSON.parse(data)
    }
  } catch (error) {
    console.error('[Event Storage] Error loading from file:', error)
  }
  return { ...DEFAULT_EVENT }
}

// Save event data to file
function saveToFile(data: EventData) {
  try {
    ensureDataDir()
    fs.writeFileSync(EVENT_FILE, JSON.stringify(data, null, 2), 'utf-8')
  } catch (error) {
    console.error('[Event Storage] Error saving to file:', error)
  }
}

// In-memory cache
let cachedEvent = loadFromFile()

export function getEventData(): EventData {
  return { ...cachedEvent }
}

export function updateEventData(updates: Partial<EventData>): EventData {
  cachedEvent = { ...cachedEvent, ...updates }
  saveToFile(cachedEvent)
  return { ...cachedEvent }
}

export function resetEventData(): EventData {
  cachedEvent = { ...DEFAULT_EVENT }
  saveToFile(cachedEvent)
  return { ...cachedEvent }
}
