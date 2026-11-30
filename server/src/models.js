const m = require('mongoose'), { Schema } = m, ref = n => ({ type: Schema.Types.ObjectId, ref: n });
const User = m.model('User', new Schema({
  name: String, username: { type: String, unique: true, lowercase: true, trim: true }, password: String,
  role: { type: String, enum: ['admin', 'employee'], default: 'employee' }, designation: String, mobile: String,
  active: { type: Boolean, default: true } }, { timestamps: true }));
const FileRec = m.model('FileRec', new Schema({
  fileNumber: { type: String, unique: true, uppercase: true, trim: true, required: true },
  fileName: String, department: String, subject: String,
  status: { type: String, enum: ['Available', 'Outgoing'], default: 'Available' } }, { timestamps: true }));
const mv = new Schema({
  file: ref('FileRec'), fileNumber: String, fileName: String, department: String, subject: String,
  employeeName: String, designation: String, mobile: String, outBy: ref('User'),
  outAt: Date, outPhoto: String, outOcr: String,
  status: { type: String, enum: ['Outgoing', 'Returned'], default: 'Outgoing' },
  returnedAt: Date, returnPhoto: String, returnOcr: String, returnedBy: ref('User'), returnedByName: String }, { timestamps: true });
// DB-level guard: only ONE active (Outgoing) movement per file
mv.index({ file: 1 }, { unique: true, partialFilterExpression: { status: 'Outgoing' } });
const Movement = m.model('Movement', mv);
const Audit = m.model('Audit', new Schema({ user: ref('User'), userName: String, action: String, details: String, ip: String }, { timestamps: true }));
module.exports = { User, FileRec, Movement, Audit };
