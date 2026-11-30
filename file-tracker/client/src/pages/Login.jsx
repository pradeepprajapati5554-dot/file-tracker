import { useState } from 'react'; import { api } from '../api';
export default function Login({ onLogin }) {
  const [f, setF] = useState({ username: '', password: '' }), [err, setErr] = useState();
  async function go(e) { e.preventDefault(); setErr(); try { const d = await api('/auth/login', { method: 'POST', body: f }); localStorage.setItem('token', d.token); localStorage.setItem('user', JSON.stringify(d.user)); onLogin(d.user); } catch (x) { setErr(x.message); } }
  return <div className="login-wrap"><form onSubmit={go} className="card shadow-sm p-4" style={{ width: 360, maxWidth: '92vw', borderTop: '5px solid #f59a23' }}>
    <h4 className="mb-1">Department File Register</h4><p className="text-muted small">Sign in to record or track files</p>
    {err && <div className="alert alert-danger py-2">{err}</div>}
    <input className="form-control mb-2" placeholder="Username" autoFocus value={f.username} onChange={e => setF({ ...f, username: e.target.value })} />
    <input className="form-control mb-3" type="password" placeholder="Password" value={f.password} onChange={e => setF({ ...f, password: e.target.value })} />
    <button className="btn btn-primary">Sign in</button></form></div>;
}
