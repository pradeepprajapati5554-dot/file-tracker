const r = require('express').Router(), bcrypt = require('bcryptjs'), path = require('path');
const ExcelJS = require('exceljs'), PDF = require('pdfkit');
const { User, FileRec, Movement, Audit } = require('./models');
const { UP, http, wrap, sign, auth, role, log, upload, dropFile } = require('./auth');
const rx = s => new RegExp(String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
const admin = role('admin');

// ---------- Auth & users ----------
const tries = new Map(); // simple brute-force protection: 8 failed logins / 15 min per IP+username
r.post('/auth/login', wrap(async (q, s) => {
  const key = q.ip + ':' + String(q.body.username || '').toLowerCase(), recent = (tries.get(key) || []).filter(t => Date.now() - t < 9e5);
  if (recent.length >= 8) throw http(429, 'Too many failed attempts. Try again in 15 minutes.');
  const u = await User.findOne({ username: String(q.body.username || '').toLowerCase(), active: true });
  if (!u || !(await bcrypt.compare(String(q.body.password || ''), u.password))) { tries.set(key, [...recent, Date.now()]); await log(q, 'LOGIN_FAILED', q.body.username); throw http(401, 'Invalid username or password'); }
  tries.delete(key); q.user = { id: u._id, name: u.name }; await log(q, 'LOGIN', u.username);
  s.json({ token: sign(u), user: { id: u._id, name: u.name, username: u.username, role: u.role, designation: u.designation, mobile: u.mobile } });
}));
r.get('/users', auth, admin, wrap(async (q, s) => s.json(await User.find().select('-password').sort('name'))));
r.post('/users', auth, admin, wrap(async (q, s) => {
  const b = q.body; if (!b.name || !b.username || !b.password || b.password.length < 6) throw http(400, 'Name, username and a password of 6+ characters are required');
  try { const u = await User.create({ ...b, role: b.role === 'admin' ? 'admin' : 'employee', password: await bcrypt.hash(b.password, 10) });
    await log(q, 'USER_CREATED', `${u.username} (${u.role})`); s.status(201).json({ id: u._id });
  } catch (e) { throw e.code === 11000 ? http(409, 'Username already exists') : e; }
}));
r.post('/auth/change-password', auth, wrap(async (q, s) => {
  const { oldPassword = '', newPassword = '' } = q.body, u = await User.findById(q.user.id);
  if (!(await bcrypt.compare(oldPassword, u.password))) throw http(400, 'Current password is wrong');
  if (newPassword.length < 6) throw http(400, 'New password must be at least 6 characters');
  u.password = await bcrypt.hash(newPassword, 10); await u.save(); await log(q, 'PASSWORD_CHANGED', u.username); s.json({ ok: true });
}));
r.patch('/users/:id', auth, admin, wrap(async (q, s) => {
  const u = await User.findById(q.params.id); if (!u) throw http(404, 'User not found');
  const b = q.body, self = String(u._id) === String(q.user.id);
  if (self && (b.active === false || b.role === 'employee')) throw http(400, 'You cannot deactivate or demote your own account');
  ['name', 'designation', 'mobile'].forEach(k => { if (typeof b[k] === 'string') u[k] = b[k].trim(); });
  if (typeof b.active === 'boolean') u.active = b.active;
  if (b.role) u.role = b.role === 'admin' ? 'admin' : 'employee';
  if (b.password) { if (b.password.length < 6) throw http(400, 'Password must be at least 6 characters'); u.password = await bcrypt.hash(b.password, 10); }
  await u.save(); await log(q, 'USER_UPDATED', `${u.username}: ${Object.keys(b).filter(k => k !== 'password').join(', ')}${b.password ? ' password-reset' : ''}`); s.json({ ok: true });
}));
r.get('/audit', auth, admin, wrap(async (q, s) => s.json(await Audit.find().sort('-createdAt').limit(200))));

// ---------- Outgoing / Return ----------
r.post('/movements/out', auth, upload.single('photo'), wrap(async (q, s) => {
  const b = q.body;
  try {
    if (!q.file) throw http(400, 'Photo of the file cover is required');
    for (const k of ['fileNumber', 'employeeName', 'designation', 'mobile']) if (!String(b[k] || '').trim()) throw http(400, `${k} is required`);
    if (!/^\d{10}$/.test(b.mobile.trim())) throw http(400, 'Mobile number must be 10 digits');
    const fileNumber = b.fileNumber.trim().toUpperCase();
    let f = await FileRec.findOne({ fileNumber });
    if (f?.status === 'Outgoing') throw http(409, `File ${fileNumber} is already outgoing. Record its return first.`);
    f = f || new FileRec({ fileNumber });
    ['fileName', 'department', 'subject'].forEach(k => { if (b[k]?.trim()) f[k] = b[k].trim(); });
    await f.save();
    let mvt;
    try {
      mvt = await Movement.create({ file: f._id, fileNumber, fileName: f.fileName, department: f.department, subject: f.subject,
        employeeName: b.employeeName.trim(), designation: b.designation.trim(), mobile: b.mobile.trim(), outBy: q.user.id,
        outAt: new Date(), outPhoto: q.file.filename, outOcr: b.ocrText });
    } catch (e) { throw e.code === 11000 ? http(409, `File ${fileNumber} is already outgoing`) : e; }
    f.status = 'Outgoing'; await f.save();
    await log(q, 'FILE_OUT', `${fileNumber} -> ${mvt.employeeName}`); s.status(201).json(mvt);
  } catch (e) { dropFile(q.file); throw e; }
}));
r.get('/movements/active', auth, wrap(async (q, s) => {
  const m = await Movement.findOne({ fileNumber: String(q.query.fileNumber || '').trim().toUpperCase(), status: 'Outgoing' });
  if (!m) throw http(404, 'No active outgoing record for this file'); s.json(m);
}));
r.post('/movements/return', auth, upload.single('photo'), wrap(async (q, s) => {
  try {
    if (!q.file) throw http(400, 'Photo of the file cover is required');
    const fileNumber = String(q.body.fileNumber || '').trim().toUpperCase(); if (!fileNumber) throw http(400, 'fileNumber is required');
    // atomic: only an Outgoing record can be closed, so a return can never be applied twice
    const m = await Movement.findOneAndUpdate({ fileNumber, status: 'Outgoing' },
      { status: 'Returned', returnedAt: new Date(), returnPhoto: q.file.filename, returnOcr: q.body.ocrText, returnedBy: q.user.id, returnedByName: q.user.name }, { new: true });
    if (!m) throw http(404, `No active outgoing record found for ${fileNumber}`);
    await FileRec.findByIdAndUpdate(m.file, { status: 'Available' }); // the ONLY place a file becomes Available
    await log(q, 'FILE_RETURN', `${fileNumber} (taken by ${m.employeeName})`); s.json(m);
  } catch (e) { dropFile(q.file); throw e; }
}));
r.get('/movements', auth, wrap(async (q, s) => {
  const p = Math.max(+q.query.page || 1, 1), l = 20;
  const [rows, total] = await Promise.all([Movement.find().sort('-outAt').skip((p - 1) * l).limit(l), Movement.countDocuments()]);
  s.json({ rows, total, pages: Math.ceil(total / l) || 1 });
}));
r.get('/images/:name', auth, (q, s) => s.sendFile(path.join(UP, path.basename(q.params.name)), e => e && s.status(404).end()));

// ---------- Search ----------
r.get('/files/search', auth, wrap(async (q, s) => {
  const { type = 'fileNumber', q: t = '' } = q.query; const f = {};
  if (t.trim()) {
    if (type === 'employee') f._id = { $in: await Movement.distinct('file', { employeeName: rx(t.trim()) }) };
    else f[['fileNumber', 'fileName', 'department'].includes(type) ? type : 'fileNumber'] = rx(t.trim());
  }
  s.json(await FileRec.find(f).sort('-updatedAt').limit(100));
}));
r.get('/files/:id/history', auth, wrap(async (q, s) => s.json(await Movement.find({ file: q.params.id }).sort('-outAt'))));

// ---------- Dashboard ----------
r.get('/dashboard', auth, wrap(async (q, s) => {
  const dueDays = +process.env.RETURN_DUE_DAYS || 7, due = new Date(Date.now() - dueDays * 864e5);
  const [total, available, outgoing, returned, pending] = await Promise.all([FileRec.countDocuments(), FileRec.countDocuments({ status: 'Available' }),
    Movement.countDocuments({ status: 'Outgoing' }), Movement.countDocuments({ status: 'Returned' }), Movement.find({ status: 'Outgoing', outAt: { $lt: due } }).sort('outAt')]);
  s.json({ total, available, outgoing, returned, pendingReturns: pending.length, pending, dueDays });
}));

// ---------- Reports ----------
const day = d => { const a = new Date((d || new Date().toISOString().slice(0, 10)) + 'T00:00:00'); return { $gte: a, $lt: new Date(+a + 864e5) }; };
const COLS = ['File No.', 'File Name', 'Department', 'Employee', 'Designation', 'Mobile', 'Out', 'Returned', 'Status'];
async function report(t, q) {
  const T = { 'daily-out': [{ outAt: day(q.date) }, 'Daily Outgoing Register - ' + (q.date || 'today')], 'daily-return': [{ returnedAt: day(q.date) }, 'Daily Return Register - ' + (q.date || 'today')],
    employee: [{ employeeName: rx(q.employee || '') }, 'Employee-wise File Report - ' + (q.employee || 'All')], pending: [{ status: 'Outgoing' }, 'Pending File Report'] }[t];
  if (!T) throw http(400, 'Unknown report type');
  const fmt = d => d ? new Date(d).toLocaleString('en-IN') : '';
  const rows = (await Movement.find(T[0]).sort('outAt')).map(m => [m.fileNumber, m.fileName, m.department, m.employeeName, m.designation, m.mobile, fmt(m.outAt), fmt(m.returnedAt), m.status].map(x => x || ''));
  return { title: T[1], columns: COLS, rows };
}
r.get('/reports/:type', auth, admin, wrap(async (q, s) => {
  const d = await report(q.params.type, q.query), f = q.query.format, name = q.params.type + '-report';
  if (f === 'xlsx') {
    const wb = new ExcelJS.Workbook(), ws = wb.addWorksheet('Report'); ws.addRow([d.title]).font = { bold: true, size: 14 }; ws.addRow([]);
    ws.addRow(d.columns).font = { bold: true }; d.rows.forEach(x => ws.addRow(x)); ws.columns.forEach(c => c.width = 20);
    s.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); s.setHeader('Content-Disposition', `attachment; filename=${name}.xlsx`);
    await log(q, 'REPORT_EXPORT', d.title + ' (xlsx)'); await wb.xlsx.write(s); return s.end();
  }
  if (f === 'pdf') {
    const doc = new PDF({ size: 'A4', layout: 'landscape', margin: 30 }); s.setHeader('Content-Type', 'application/pdf'); s.setHeader('Content-Disposition', `attachment; filename=${name}.pdf`);
    doc.pipe(s); doc.fontSize(14).text(d.title); doc.fontSize(8).text('Generated ' + new Date().toLocaleString('en-IN')); let y = 80; const w = 782 / d.columns.length;
    const line = (c, bold) => { if (y > 540) { doc.addPage(); y = 40; } doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(7.5); c.forEach((v, i) => doc.text(String(v), 30 + i * w, y, { width: w - 4, height: 11, ellipsis: true })); y += 16; };
    line(d.columns, true); d.rows.forEach(x => line(x)); doc.end(); return log(q, 'REPORT_EXPORT', d.title + ' (pdf)');
  }
  s.json(d);
}));
module.exports = r;
