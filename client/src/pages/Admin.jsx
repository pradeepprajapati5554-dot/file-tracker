import { useEffect, useState } from 'react'; import { api } from '../api'; import { fmt } from '../components';
const blank = { name: '', username: '', password: '', role: 'employee', designation: '', mobile: '' };
export default function Admin() {
  const [users, setUsers] = useState([]), [audit, setAudit] = useState([]), [f, setF] = useState(blank), [err, setErr] = useState();
  const load = () => { api('/users').then(setUsers); api('/audit').then(setAudit); }; useEffect(load, []);
  const run = async fn => { setErr(); try { await fn(); load(); } catch (x) { setErr(x.message); } };
  const add = e => { e.preventDefault(); run(async () => { await api('/users', { method: 'POST', body: f }); setF(blank); }); };
  const upd = (u, body) => run(() => api('/users/' + u._id, { method: 'PATCH', body }));
  const reset = u => { const p = prompt('New password for ' + u.username + ' (6+ characters)'); if (p) upd(u, { password: p }); };
  const i = (k, ph, t = 'text') => <div className="col-md-4"><input className="form-control" type={t} placeholder={ph} value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} /></div>;
  return <>
    <h6>Add user</h6>{err && <div className="alert alert-danger py-2">{err}</div>}
    <form onSubmit={add} className="row g-2 mb-4">{i('name', 'Full name')}{i('username', 'Username')}{i('password', 'Password (6+ characters)', 'password')}{i('designation', 'Designation')}{i('mobile', 'Mobile')}
      <div className="col-md-2"><select className="form-select" value={f.role} onChange={e => setF({ ...f, role: e.target.value })}><option value="employee">Employee</option><option value="admin">Admin</option></select></div><div className="col-auto"><button className="btn btn-primary">Add user</button></div></form>
    <div className="table-responsive mb-4"><table className="table table-sm align-middle bg-white"><thead className="table-light"><tr><th>Name</th><th>Username</th><th>Role</th><th>Designation</th><th>Status</th><th>Actions</th></tr></thead>
      <tbody>{users.map(u => <tr key={u._id}><td>{u.name}</td><td>{u.username}</td><td>{u.role}</td><td>{u.designation}</td><td><span className={'badge bg-' + (u.active ? 'success' : 'secondary')}>{u.active ? 'Active' : 'Disabled'}</span></td>
        <td className="text-nowrap"><button className="btn btn-sm btn-outline-primary me-1" onClick={() => reset(u)}>Reset password</button>
          <button className="btn btn-sm btn-outline-danger me-1" onClick={() => upd(u, { active: !u.active })}>{u.active ? 'Disable' : 'Enable'}</button>
          <button className="btn btn-sm btn-outline-secondary" onClick={() => upd(u, { role: u.role === 'admin' ? 'employee' : 'admin' })}>Make {u.role === 'admin' ? 'employee' : 'admin'}</button></td></tr>)}</tbody></table></div>
    <h6>Audit log (latest 200)</h6><div className="table-responsive"><table className="table table-sm table-striped bg-white"><thead className="table-light"><tr><th>Time</th><th>User</th><th>Action</th><th>Details</th><th>IP</th></tr></thead>
      <tbody>{audit.map(a => <tr key={a._id}><td>{fmt(a.createdAt)}</td><td>{a.userName}</td><td>{a.action}</td><td>{a.details}</td><td>{a.ip}</td></tr>)}</tbody></table></div>
  </>;
}
