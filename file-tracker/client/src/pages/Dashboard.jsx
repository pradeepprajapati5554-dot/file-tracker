import { useEffect, useState } from 'react'; import { Link } from 'react-router-dom'; import { api } from '../api'; import { MovementTable } from '../components';
export default function Dashboard() {
  const [d, setD] = useState(), [h, setH] = useState({ rows: [], pages: 1 }), [p, setP] = useState(1);
  useEffect(() => { api('/dashboard').then(setD); }, []); useEffect(() => { api('/movements?page=' + p).then(setH); }, [p]);
  const cards = d ? [['Total files', d.total, '#1b365d'], ['Available', d.available, '#198754'], ['Outgoing', d.outgoing, '#f59a23'], ['Returned', d.returned, '#0dcaf0'], [`Pending returns (over ${d.dueDays} days)`, d.pendingReturns, '#dc3545']] : [];
  return <>
    <div className="d-flex flex-wrap gap-2 mb-3"><Link to="/out" className="btn btn-saffron btn-lg flex-fill">📤 File going out</Link><Link to="/return" className="btn btn-primary btn-lg flex-fill">📥 File return</Link></div>
    <div className="row g-3 mb-4">{cards.map(([t, v, c]) => <div className="col-6 col-lg" key={t}><div className="card stat p-3" style={{ borderLeftColor: c }}><div className="text-muted small">{t}</div><h2 className="mb-0">{v}</h2></div></div>)}</div>
    {d?.pending.length > 0 && <><h6>Pending returns</h6><div className="mb-4"><MovementTable rows={d.pending} /></div></>}
    <h6>Complete file movement history</h6><MovementTable rows={h.rows} />
    <div className="d-flex justify-content-between align-items-center mt-2"><button className="btn btn-sm btn-outline-secondary" disabled={p <= 1} onClick={() => setP(p - 1)}>Previous</button>
      <span className="small text-muted">Page {p} of {h.pages}</span><button className="btn btn-sm btn-outline-secondary" disabled={p >= h.pages} onClick={() => setP(p + 1)}>Next</button></div>
  </>;
}
