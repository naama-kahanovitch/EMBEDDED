const express = require('express');
const router  = express.Router();
const db      = require('../db');

// GET /api/alerts?active=1
router.get('/', (req, res) => {
  const whereClause = req.query.active === '1' ? 'WHERE resolved = 0' : '';
  const alerts = db.prepare(`
    SELECT * FROM Alerts ${whereClause} ORDER BY alert_time DESC LIMIT 50
  `).all();
  res.json(alerts);
});

// POST /api/alerts/:id/resolve
router.post('/:id/resolve', (req, res) => {
  db.prepare(`
    UPDATE Alerts SET resolved = 1, resolve_time = datetime('now') WHERE alert_id = ?
  `).run(req.params.id);
  res.json({ ok: true });
});

module.exports = router;
