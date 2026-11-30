import { useState } from 'react'; import { api, download } from '../api';
const T = { 'daily-out': 'Daily outgoing register', 'daily-return': 'Daily return register', employee: 'Employee-wise file report', pending: 'Pending file report' };
export default function Reports() {
  const [type, setType] = useState('daily-out'), [date, setDate] = useState(new Date().toLocaleDateString('en-CA')), [emp, setEmp] = useState(''), [d, setD] = useState(), [err, setErr] = useState();
  const qs = f => `?date=${date}&employee=${encodeURIComponent(emp)}${f ? '&format=' + f : ''}`;
  const view = async () => { setErr(); try { setD(await api(`/reports/${type}` + qs())); } catch (x) { setErr(x.message); } };
  const exp = async f => { setErr(); try { await download(`/reports/${type}` + qs(f), `${type}-${date}.${f}`); } catch (x) { setErr(x.message); } };
  return <>
    <div className="row g-2 mb-3"><div className="col-md-4"><select className="form-select" value={type} onChange={e => { setType(e.target.value); setD(); }}>{Object.entries(T).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
      {type.startsWith('daily') && <div className="col-md-3"><input type="date" className="form-control" value={date} onChange={e => setDate(e.target.value)} /></div>}
      {type === 'employee' && <div className="col-md-3"><input className="form-control" placeholder="Employee name (blank = all)" value={emp} onChange={e => setEmp(e.target.value)} /></div>}
      <div className="col-auto d-flex gap-2"><button className="btn btn-primary" onClick={view}>View</button><button className="btn btn-success" onClick={() => exp('xlsx')}>Excel</button><button className="btn btn-danger" onClick={() => exp('pdf')}>PDF</button></div></div>
    {err && <div className="alert alert-danger">{err}</div>}
    {d && <><h6>{d.title} <span className="text-muted fw-normal">({d.rows.length} records)</span></h6><div className="table-responsive"><table className="table table-sm table-striped bg-white"><thead className="table-light"><tr>{d.columns.map(c => <th key={c}>{c}</th>)}</tr></thead>
      <tbody>{d.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}{!d.rows.length && <tr><td colSpan={d.columns.length} className="text-center text-muted">No records for this report</td></tr>}</tbody></table></div></>}
  </>;
}
