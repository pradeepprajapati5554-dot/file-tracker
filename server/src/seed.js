require('dotenv').config(); const m = require('mongoose'), bcrypt = require('bcryptjs'), { User } = require('./models');
(async () => { await m.connect(process.env.MONGO_URI);
  for (const u of [{ name: 'Administrator', username: 'admin', password: process.env.ADMIN_PASSWORD || 'admin123', role: 'admin', designation: 'Section Officer' }, { name: 'Demo Employee', username: 'employee', password: process.env.EMPLOYEE_PASSWORD || 'emp123', role: 'employee', designation: 'Clerk', mobile: '9999999999' }])
    if (!(await User.findOne({ username: u.username }))) await User.create({ ...u, password: await bcrypt.hash(u.password, 10) });
  console.log('Seeded: admin/admin123 and employee/emp123 (change these passwords!)'); process.exit(0); })();
