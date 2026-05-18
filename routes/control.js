const express = require('express');
const router  = express.Router();
const db      = require('../db');

const VALID_ACTIONS = {
  pump:   ['on', 'off'],
  servo1: ['open', 'closed'],
  servo2: ['open', 'closed'],
  led:    ['guide', 'standby', 'warning'],
  alarm:  ['on', 'off'],
};

// GET /api/control  — מצב כל הרכיבים
router.get('/', (_req, res) => {
  res.json(db.prepare('SELECT * FROM Components').all());
});

// POST /api/control/reset-all  — איפוס מלא למצב בטוח
// (חייב להיות לפני /:component/:action כדי שלא יתנגש)
router.post('/reset-all', (_req, res) => {
  const u = db.prepare(`UPDATE Components SET state=?, last_updated=datetime('now') WHERE name=?`);
  u.run('off',     'pump');
  u.run('closed',  'servo1');
  u.run('closed',  'servo2');
  u.run('standby', 'led');
  u.run('off',     'alarm');

  const q = db.prepare('INSERT INTO CommandQueue (component, action) VALUES (?,?)');
  q.run('pump',   'off');
  q.run('servo1', 'closed');
  q.run('servo2', 'closed');
  q.run('led',    'standby');
  q.run('alarm',  'off');

  db.prepare(`INSERT INTO ActionLog (action_type, status, details) VALUES ('manual_reset_all','success','Admin reset all components to safe state')`).run();

  res.json({ ok: true });
});

// POST /api/control/:component/:action  — שליטה ברכיב בודד
router.post('/:component/:action', (req, res) => {
  const { component, action } = req.params;

  if (!VALID_ACTIONS[component] || !VALID_ACTIONS[component].includes(action)) {
    return res.status(400).json({ error: `Invalid: ${component}/${action}` });
  }

  db.prepare(`UPDATE Components SET state=?, last_updated=datetime('now') WHERE name=?`)
    .run(action, component);

  db.prepare('INSERT INTO CommandQueue (component, action) VALUES (?,?)')
    .run(component, action);

  db.prepare(`INSERT INTO ActionLog (action_type, status, details) VALUES (?, 'success', ?)`)
    .run(`manual_${component}_${action}`, `Admin: ${component} → ${action}`);

  res.json({ ok: true, component, action });
});

module.exports = router;
