const express = require('express');
const router  = express.Router();
const db      = require('../db');

// GET /api/zones
router.get('/', (_req, res) => {
  res.json(db.prepare('SELECT * FROM Zones ORDER BY zone_id').all());
});

// GET /api/zones/paths
router.get('/paths', (_req, res) => {
  res.json(db.prepare('SELECT * FROM EvacuationPaths').all());
});

module.exports = router;
