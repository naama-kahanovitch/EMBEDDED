const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'safire.db'));
db.pragma('journal_mode = WAL');

// ── Create tables ──────────────────────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS Buildings (
    building_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT,
    address     TEXT,
    created_date TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS Zones (
    zone_id     INTEGER PRIMARY KEY AUTOINCREMENT,
    building_id INTEGER NOT NULL,
    zone_name   TEXT,
    floor       INTEGER DEFAULT 1,
    x_coord     INTEGER DEFAULT 0,
    y_coord     INTEGER DEFAULT 0,
    is_exit     INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS EvacuationPaths (
    path_id      INTEGER PRIMARY KEY AUTOINCREMENT,
    from_zone_id INTEGER NOT NULL,
    to_zone_id   INTEGER NOT NULL,
    distance     REAL,
    is_primary   INTEGER DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS Alerts (
    alert_id   INTEGER PRIMARY KEY AUTOINCREMENT,
    zone_id    INTEGER NOT NULL,
    alert_type TEXT,
    severity   INTEGER,
    alert_time TEXT DEFAULT (datetime('now')),
    resolved   INTEGER DEFAULT 0,
    resolve_time TEXT NULL,
    temp       REAL,
    smoke      INTEGER,
    gas        INTEGER
  );

  CREATE TABLE IF NOT EXISTS ActionLog (
    action_id   INTEGER PRIMARY KEY AUTOINCREMENT,
    alert_id    INTEGER NULL,
    action_type TEXT,
    action_time TEXT DEFAULT (datetime('now')),
    status      TEXT,
    details     TEXT
  );

  CREATE TABLE IF NOT EXISTS Components (
    component_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name         TEXT UNIQUE,
    state        TEXT DEFAULT 'off',
    last_updated TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS CommandQueue (
    command_id   INTEGER PRIMARY KEY AUTOINCREMENT,
    component    TEXT,
    action       TEXT,
    created_time TEXT DEFAULT (datetime('now')),
    executed     INTEGER DEFAULT 0
  );
`);

// ── Seed building + zones (only on first run) ──────────────────────────────
const { c: buildingCount } = db.prepare('SELECT count(*) as c FROM Buildings').get();
if (buildingCount === 0) {
  db.prepare('INSERT INTO Buildings (name, address) VALUES (?, ?)').run('Building A', '123 Main St');

  const iz = db.prepare(
    'INSERT INTO Zones (building_id, zone_name, floor, x_coord, y_coord, is_exit) VALUES (1,?,1,?,?,?)'
  );
  iz.run('כניסה ראשית', 100, 380, 1);  // zone 1
  iz.run('מסדרון A',    270, 380, 0);  // zone 2
  iz.run('חדר 101',    270, 230, 0);  // zone 3
  iz.run('חדר 102',    440, 230, 0);  // zone 4
  iz.run('מסדרון B',    440, 380, 0);  // zone 5
  iz.run('יציאת חירום', 610, 380, 1); // zone 6
  iz.run('חדר שרת',    440,  80, 0);  // zone 7
  iz.run('משרד מנהל',  270,  80, 0);  // zone 8

  const ip = db.prepare(
    'INSERT INTO EvacuationPaths (from_zone_id, to_zone_id, distance) VALUES (?,?,?)'
  );
  ip.run(2, 1, 10);  // מסדרון A  → כניסה ראשית
  ip.run(3, 2, 8);   // חדר 101   → מסדרון A
  ip.run(4, 5, 8);   // חדר 102   → מסדרון B
  ip.run(5, 6, 10);  // מסדרון B  → יציאת חירום
  ip.run(2, 5, 12);  // מסדרון A  → מסדרון B
  ip.run(7, 5, 10);  // חדר שרת   → מסדרון B
  ip.run(8, 2, 10);  // משרד מנהל → מסדרון A
}

// ── Seed components (only on first run) ────────────────────────────────────
const { c: compCount } = db.prepare('SELECT count(*) as c FROM Components').get();
if (compCount === 0) {
  const ic = db.prepare('INSERT INTO Components (name, state) VALUES (?,?)');
  ic.run('pump',   'off');
  ic.run('servo1', 'closed');
  ic.run('servo2', 'closed');
  ic.run('led',    'standby');
  ic.run('alarm',  'off');
}

module.exports = db;
