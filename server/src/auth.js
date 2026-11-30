const jwt = require('jsonwebtoken'), multer = require('multer'), path = require('path'), fs = require('fs'), crypto = require('crypto');
const { Audit, User } = require('./models');
const UP = process.env.UPLOAD_DIR ? path.resolve(process.env.UPLOAD_DIR) : path.join(__dirname, '..', 'uploads'); fs.mkdirSync(UP, { recursive: true });
const http = (s, m) => Object.assign(new Error(m), { status: s });
const wrap = f => (q, s, n) => Promise.resolve(f(q, s, n)).catch(n);
const sign = u => jwt.sign({ id: u._id, role: u.role, name: u.name }, process.env.JWT_SECRET, { expiresIn: '12h' });
const auth = async (q, s, n) => {
  try { q.user = jwt.verify((q.headers.authorization || '').slice(7), process.env.JWT_SECRET); } catch { return n(http(401, 'Please log in again')); }
  try { const u = await User.findById(q.user.id).select('active role name'); if (!u || !u.active) return n(http(401, 'Account is disabled')); q.user.role = u.role; q.user.name = u.name; n(); } catch (e) { n(e); }
};
const role = (...r) => (q, s, n) => r.includes(q.user.role) ? n() : n(http(403, 'Not permitted for your role'));
const log = (q, action, details) => Audit.create({ user: q.user?.id, userName: q.user?.name, action, details, ip: q.ip }).catch(console.error);
const EXT = { 'image/png': '.png', 'image/webp': '.webp' };
const upload = multer({ limits: { fileSize: 15 * 1024 * 1024 },
  storage: multer.diskStorage({ destination: UP, filename: (q, f, cb) => cb(null, crypto.randomUUID() + (EXT[f.mimetype] || '.jpg')) }),
  fileFilter: (q, f, cb) => f.mimetype.startsWith('image/') ? cb(null, true) : cb(http(400, 'Only image files allowed')) });
const dropFile = f => f && fs.unlink(path.join(UP, f.filename), () => {});
module.exports = { UP, http, wrap, sign, auth, role, log, upload, dropFile };
