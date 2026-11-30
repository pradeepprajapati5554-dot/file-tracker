require('dotenv').config();
process.env.TZ = process.env.TZ || 'Asia/Kolkata';
const express = require('express'), mongoose = require('mongoose'), cors = require('cors'), helmet = require('helmet');
const app = express();
app.use(helmet({ crossOriginResourcePolicy: false }), cors(), express.json());
app.use('/api', require('./routes'));
const path = require('path'), dist = path.join(__dirname, '../../client/dist');
app.use(express.static(dist));
app.get('*', (q, s) => s.sendFile(path.join(dist, 'index.html')));
app.use((e, q, s, n) => { if (e.status !== 401 && !e.status) console.error(e); s.status(e.status || 500).json({ message: e.message || 'Server error' }); });
mongoose.connect(process.env.MONGO_URI).then(async () => {
  await require('./models').Movement.syncIndexes(); // enforces one active outgoing record per file
  app.listen(process.env.PORT || 5000, () => console.log('API running on port ' + (process.env.PORT || 5000)));
}).catch(e => { console.error('MongoDB connection failed:', e.message); process.exit(1); });
