const express = require('express');
const cors    = require('cors');
const app     = express();

app.use(cors());
app.use(express.json());

app.use('/api/esp32',   require('./routes/esp32'));
app.use('/api/zones',   require('./routes/zones'));
app.use('/api/alerts',  require('./routes/alerts'));
app.use('/api/control', require('./routes/control'));

app.get('/api/health', (_req, res) => res.json({ status: 'ok', time: new Date() }));

const PORT = 3001;
app.listen(PORT, () => {
  console.log(`SaFire server running on http://localhost:${PORT}`);
  console.log('Endpoints:');
  console.log('  POST /api/esp32/alert      <- ESP32 sends fire alert here');
  console.log('  GET  /api/esp32/commands   <- ESP32 polls for pending commands');
  console.log('  GET  /api/zones            <- building map zones');
  console.log('  GET  /api/zones/paths      <- evacuation paths');
  console.log('  GET  /api/alerts           <- alert feed');
  console.log('  GET  /api/control          <- component states');
  console.log('  POST /api/control/:c/:a    <- admin sends command');
});
