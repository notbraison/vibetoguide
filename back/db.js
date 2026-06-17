import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import { Database } from 'bun:sqlite' //  Native Bun SQLite

const __dirname = dirname(fileURLToPath(import.meta.url))
const DB_PATH = process.env.DB_PATH ?? join(__dirname, 'data.db')

// This connects directly to your physical file on disk, just like node-sqlite3 did!
export const db = new Database(DB_PATH)

// Pragmas (executed synchronously)
db.run("PRAGMA journal_mode = WAL")
db.run("PRAGMA foreign_keys = ON")
db.run("PRAGMA synchronous = NORMAL")

// ── Schema ────────────────────────────────────────────────────────────────────
db.run(`
  CREATE TABLE IF NOT EXISTS payments (
    checkout_request_id  TEXT PRIMARY KEY,
    merchant_request_id  TEXT,
    phone                TEXT,
    amount               REAL,
    ticket_type          TEXT,
    name                 TEXT,
    email                TEXT,
    status               TEXT NOT NULL DEFAULT 'PENDING',
    transaction_id       TEXT,
    error                TEXT,
    created_at           TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at           TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )
`);

db.run(`
  CREATE TABLE IF NOT EXISTS test_emails (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    payload     TEXT NOT NULL,
    captured_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )
`);

db.run(`
  CREATE TABLE IF NOT EXISTS event_config (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
  )
`);

db.run(`
  CREATE TABLE IF NOT EXISTS events (
    id                  INTEGER PRIMARY KEY CHECK (id = 1),
    name                TEXT NOT NULL,
    destination         TEXT NOT NULL,
    date                TEXT NOT NULL,
    time                TEXT NOT NULL,
    meetup_location     TEXT NOT NULL,
    meetup_point        TEXT,
    contact_phone       TEXT NOT NULL,
    early_bird_price    REAL NOT NULL,
    early_bird_cutoff   TEXT NOT NULL,
    regular_price       REAL NOT NULL,
    active              INTEGER NOT NULL DEFAULT 1
  )
`);

db.run(`
  CREATE TRIGGER IF NOT EXISTS payments_set_updated_at
  AFTER UPDATE ON payments
  BEGIN
    UPDATE payments
       SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
     WHERE checkout_request_id = NEW.checkout_request_id;
  END
`);

// Prepared statements for massive performance gains
const stmtInsertPayment = db.query(`INSERT INTO payments (checkout_request_id, merchant_request_id, phone, amount, ticket_type, name, email, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
const stmtGetPayment = db.query(`SELECT * FROM payments WHERE checkout_request_id = ?`)
const stmtUpdatePayment = db.query(`UPDATE payments SET status = ?, transaction_id = ?, error = ? WHERE checkout_request_id = ?`)
const stmtListPayments = db.query(`SELECT * FROM payments ORDER BY created_at DESC`)
const stmtClearPayments = db.query(`DELETE FROM payments`)
const stmtInsertEmail = db.query(`INSERT INTO test_emails (payload) VALUES (?)`)
const stmtListEmails = db.query(`SELECT id, payload, captured_at FROM test_emails ORDER BY captured_at DESC`)
const stmtClearEmails = db.query(`DELETE FROM test_emails`)
const stmtGetConfig = db.query(`SELECT value FROM event_config WHERE key = ?`)
const stmtUpsertConfig = db.query(`INSERT INTO event_config (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`)

const stmtGetEvent = db.query(`SELECT * FROM events WHERE id = 1`)
const stmtInsertEvent = db.query(`
  INSERT INTO events (
    id, name, destination, date, time, meetup_location, meetup_point,
    contact_phone, early_bird_price, early_bird_cutoff, regular_price, active
  ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`)
const stmtUpdateEvent = db.query(`
  UPDATE events SET
    name = ?,
    destination = ?,
    date = ?,
    time = ?,
    meetup_location = ?,
    meetup_point = ?,
    contact_phone = ?,
    early_bird_price = ?,
    early_bird_cutoff = ?,
    regular_price = ?,
    active = ?
  WHERE id = 1
`)
const stmtDeleteEvent = db.query(`DELETE FROM events WHERE id = 1`)

// ── Helper statements (Kept async so you don't break your API elsewhere) ───────
export const stmts = {
  insertPayment: async (params) => stmtInsertPayment.run(params.checkoutRequestId, params.merchantRequestId, params.phone, params.amount, params.ticketType, params.name, params.email, params.status),
  getPayment: async (checkoutRequestId) => stmtGetPayment.get(checkoutRequestId),
  updatePayment: async (params) => stmtUpdatePayment.run(params.status, params.transactionId, params.error, params.checkoutRequestId),
  listPayments: async () => stmtListPayments.all(),
  clearPayments: async () => stmtClearPayments.run(),

  insertEmail: async (payload) => stmtInsertEmail.run(payload),
  listEmails: async () => stmtListEmails.all(),
  clearEmails: async () => stmtClearEmails.run(),

  getConfig: async (key) => stmtGetConfig.get(key),
  upsertConfig: async (key, value) => stmtUpsertConfig.run(key, value),

  getEvent: async () => stmtGetEvent.get(),
  insertEvent: async (params) => stmtInsertEvent.run(
    params.name,
    params.destination,
    params.date,
    params.time,
    params.meetupLocation,
    params.meetupPoint,
    params.contactPhone,
    params.earlyBirdPrice,
    params.earlyBirdCutoff,
    params.regularPrice,
    params.active ? 1 : 0
  ),
  updateEvent: async (params) => stmtUpdateEvent.run(
    params.name,
    params.destination,
    params.date,
    params.time,
    params.meetupLocation,
    params.meetupPoint,
    params.contactPhone,
    params.earlyBirdPrice,
    params.earlyBirdCutoff,
    params.regularPrice,
    params.active ? 1 : 0
  ),
  deleteEvent: async () => stmtDeleteEvent.run()
}