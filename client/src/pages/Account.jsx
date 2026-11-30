import { useState } from 'react'; import { api } from '../api';
export default function Account() {
  const [f, setF] = useState({ oldPassword: '', newPassword: '', again: '' }), [msg, setMsg] = useState();
  async function save(e) { e.preventDefault(); if (f.newPassword !== f.again) return setMsg({ t: 'danger', m: 'The two new passwords do not match.' });
    try { await api('/auth/change-password', { method: 'POST', body: f }); setMsg({ t: 'success', m: 'Password changed.' }); setF({ oldPassword: '', newPassword: '', again: '' }); } catch (x) { setMsg({ t: 'danger', m: x.message }); } }
  const i = (k, ph) => <input className="form-control mb-2" type="password" placeholder={ph} value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} required />;
  return <form onSubmit={save} className="card shadow-sm p-4 mx-auto" style={{ maxWidth: 420 }}><h5>Change my password</h5>
    {msg && <div className={'alert alert-' + msg.t + ' py-2'}>{msg.m}</div>}{i('oldPassword', 'Current password')}{i('newPassword', 'New password (6+ characters)')}{i('again', 'Type the new password again')}
    <button className="btn btn-primary">Save password</button></form>;
}
