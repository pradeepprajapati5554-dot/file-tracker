import { useState } from 'react'; import { api } from '../api'; import { Badge, MovementTable } from '../components';
export default function Search() {
  const [type, setType] = useState('fileNumber'), [q, setQ] = useState(''), [rows, setRows] = useState([]), [sel, setSel] = useState(), [hist, setHist] = useState([]), [err, setErr] = useState();
  async function go(e) { e.preventDefault(); setErr(); setSel(); setHist([]); try { setRows(await api(`/files/search?type=${type}&q=${encodeURIComponent(q)}`)); } catch (x) { setErr(x.message); } }
  async function open(f) { setSel(f); setHist(await api(`/files/${f._id}/history`)); }
  return <>
    <form onSubmit={go} className="row g-2 mb-3"><div className="col-md-3"><select className="form-select" value={type} onChange={e => setType(e.target.value)}>
      <option value="fileNumber">File number</option><option value="fileName">File name</option><option value="employee">Employee name</option><option value="department">Department</option></select></div>
      <div className="col"><input className="form-control" placeholder="Type to search (leave empty to list all)" value={q} onChange={e => setQ(e.target.value)} /></div><div className="col-auto"><button className="btn btn-primary">Search</button></div></form>
    {err && <div className="alert alert-danger">{err}</div>}
    <div className="table-responsive"><table className="table table-hover bg-white"><thead className="table-light"><tr><th>File No.</th><th>File name</th><th>Department</th><th>Subject</th><th>Status</th><th /></tr></thead>
      <tbody>{rows.map(f => <tr key={f._id}><td className="fw-semibold">{f.fileNumber}</td><td>{f.fileName}</td><td>{f.department}</td><td>{f.subject}</td><td><Badge s={f.status} /></td>
        <td><button className="btn btn-sm btn-outline-primary" onClick={() => open(f)}>View history</button></td></tr>)}
        {!rows.length && <tr><td colSpan="6" className="text-center text-muted">Search to see files</td></tr>}</tbody></table></div>
    {sel && <><h6>Movement history for {sel.fileNumber}</h6><MovementTable rows={hist} /></>}
  </>;
}
