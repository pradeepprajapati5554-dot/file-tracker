import { useEffect, useState } from 'react'; import { api } from './api';
export const fmt = d => d ? new Date(d).toLocaleString('en-IN') : '—';
export const Badge = ({ s }) => <span className={'badge bg-' + (s === 'Available' || s === 'Returned' ? 'success' : 'warning text-dark')}>{s}</span>;
export function Img({ name }) {
  const [u, setU] = useState();
  useEffect(() => { if (!name) return; let x; api('/images/' + name, { raw: true }).then(b => { x = URL.createObjectURL(b); setU(x); }).catch(() => {}); return () => x && URL.revokeObjectURL(x); }, [name]);
  return u ? <a href={u} target="_blank" rel="noreferrer"><img src={u} className="thumb" alt="proof" /></a> : <span className="text-muted">—</span>;
}
export const MovementTable = ({ rows }) => (
  <div className="table-responsive"><table className="table table-sm table-hover align-middle bg-white mb-0">
    <thead className="table-light"><tr><th>File No.</th><th>File name</th><th>Dept.</th><th>Employee</th><th>Out</th><th>Returned</th><th>Status</th><th>Proof</th></tr></thead>
    <tbody>{rows.map(m => <tr key={m._id}><td className="fw-semibold">{m.fileNumber}</td><td>{m.fileName}</td><td>{m.department}</td>
      <td>{m.employeeName}<br /><small className="text-muted">{m.designation}, {m.mobile}</small></td><td>{fmt(m.outAt)}</td><td>{fmt(m.returnedAt)}</td>
      <td><Badge s={m.status} /></td><td className="text-nowrap"><Img name={m.outPhoto} /> <Img name={m.returnPhoto} /></td></tr>)}
      {!rows.length && <tr><td colSpan="8" className="text-center text-muted py-3">No records yet</td></tr>}</tbody></table></div>
);
