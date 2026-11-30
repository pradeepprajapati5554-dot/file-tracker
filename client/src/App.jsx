import { useState } from 'react'; import { BrowserRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import Login from './pages/Login'; import Dashboard from './pages/Dashboard'; import Capture from './pages/Capture';
import Search from './pages/Search'; import Reports from './pages/Reports'; import Admin from './pages/Admin'; import Account from './pages/Account';
export default function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user') || 'null')), [open, setOpen] = useState(false);
  if (!user) return <Login onLogin={setUser} />;
  const isAdmin = user.role === 'admin', logout = () => { localStorage.clear(); setUser(null); };
  const L = ({ to, children }) => <NavLink end={to === '/'} to={to} className="nav-link" onClick={() => setOpen(false)}>{children}</NavLink>;
  return <BrowserRouter>
    <nav className="navbar navbar-expand-lg gov-bar navbar-dark"><div className="container">
      <span className="navbar-brand fw-bold">📁 Department File Register</span>
      <button className="navbar-toggler" onClick={() => setOpen(!open)}><span className="navbar-toggler-icon" /></button>
      <div className={'collapse navbar-collapse ' + (open ? 'show' : '')}>
        <div className="navbar-nav me-auto"><L to="/">Dashboard</L><L to="/out">File going out</L><L to="/return">File return</L><L to="/search">Search</L><L to="/account">My account</L>
          {isAdmin && <><L to="/reports">Reports</L><L to="/admin">Users & audit</L></>}</div>
        <span className="text-white-50 me-3 small">{user.name} ({user.role})</span><button className="btn btn-sm btn-outline-light" onClick={logout}>Log out</button>
      </div></div></nav>
    <div className="container py-4"><Routes>
      <Route path="/" element={<Dashboard />} /><Route path="/out" element={<Capture mode="out" user={user} />} /><Route path="/return" element={<Capture mode="return" user={user} />} />
      <Route path="/search" element={<Search />} /><Route path="/account" element={<Account />} />
      {isAdmin && <><Route path="/reports" element={<Reports />} /><Route path="/admin" element={<Admin />} /></>}
      <Route path="*" element={<Navigate to="/" />} /></Routes></div>
  </BrowserRouter>;
}
