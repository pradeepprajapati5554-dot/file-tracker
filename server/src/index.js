require('dotenv').config();
process.env.TZ = process.env.TZ || 'Asia/Kolkata';
const express = require('express'), mongoose = require('mongoose'), cors = require('cors'), helmet = require('helmet'), path = require('path'), fs = require('fs');
const app = express(); app.set('trust proxy', 1);
// CSP is off so the in-browser OCR (Tesseract workers) and blob photo previews work
app.use(helmet({ crossOriginResourcePolicy: false, contentSecurityPolicy: false }), cors(), express.json());
app.use('/api', require('./routes'));
const dist = path.join(__dirname, '../../client/dist'); // single-server mode: serve the built React app
if (fs.existsSync(dist)) { app.use(express.static(dist)); app.get(/^(?!\/api).*/, (q, s) => s.sendFile(path.join(dist, 'index.html'))); }
app.use((e, q, s, n) => { if (!e.status) console.error(e); s.status(e.status || 500).json({ message: e.message || 'Server error' }); });
mongoose.connect(process.env.MONGO_URI).then(async () => {
  await require('./models').Movement.syncIndexes(); // enforces one active outgoing record per file
  app.listen(process.env.PORT || 5000, () => console.log('Running on port ' + (process.env.PORT || 5000)));
}).catch(e => { console.error('MongoDB connection failed:', e.message); process.exit(1); });
