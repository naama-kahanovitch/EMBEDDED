const express = require('express');
const router  = express.Router();
const db      = require('../db');

// POST /api/esp32/alert  — ESP32 שולח התראת שריפה
router.post('/alert', (req, res) => {
  const { event, temp, smoke, gas, zone_id = 2 } = req.body;

  if (event === 'FIRE_DETECTED') {
    const result = db.prepare(`
      INSERT INTO Alerts (zone_id, alert_type, severity, temp, smoke, gas)
      VALUES (?, 'fire', 5, ?, ?, ?)
    `).run(zone_id, temp || 0, smoke || 0, gas || 0);

    db.prepare(`
      INSERT INTO ActionLog (alert_id, action_type, status, details)
      VALUES (?, 'fire_detected', 'success', ?)
    `).run(result.lastInsertRowid, `Temp:${temp} Smoke:${smoke} Gas:${gas}`);

    // קיוו פקודות אוטומטיות לרכיבים
    const q = db.prepare('INSERT INTO CommandQueue (component, action) VALUES (?,?)');
    q.run('pump',   'on');
    q.run('servo1', 'open');
    q.run('servo2', 'open');
    q.run('led',    'guide');

    // עדכון מצב רכיבים
    const u = db.prepare(`UPDATE Components SET state=?, last_updated=datetime('now') WHERE name=?`);
    u.run('on',    'pump');
    u.run('open',  'servo1');
    u.run('open',  'servo2');
    u.run('guide', 'led');
  }

  res.json({ ok: true });
});

// GET /api/esp32/commands  — ESP32 מקבל פקודות ממתינות
router.get('/commands', (_req, res) => {
  const cmds = db.prepare(`
    SELECT * FROM CommandQueue WHERE executed = 0 ORDER BY command_id ASC
  `).all();

  db.prepare('UPDATE CommandQueue SET executed = 1 WHERE executed = 0').run();

  res.json(cmds);
});

module.exports = router;
