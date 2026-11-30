import { useState, useEffect } from 'react'; import { api } from '../api'; import { readCover, compress } from '../ocr'; import { fmt } from '../components';
const blank = { fileNumber: '', fileName: '', department: '', subject: '' };
export default function Capture({ mode, user }) {
  const out = mode === 'out';
  const [f, setF] = useState(blank), [e, setE] = useState({ employeeName: user.name || '', designation: user.designation || '', mobile: user.mobile || '' });
  const [photo, setPhoto] = useState(), [prev, setPrev] = useState(), [ocr, setOcr] = useState(''), [pct, setPct] = useState(null), [match, setMatch] = useState(), [msg, setMsg] = useState(), [busy, setBusy] = useState(false);
  useEffect(() => { // return mode: find the original outgoing record as the file number changes
    if (out || !f.fileNumber.trim()) { setMatch(); return; }
    const t = setTimeout(() => api('/movements/active?fileNumber=' + encodeURIComponent(f.fileNumber.trim())).then(setMatch).catch(() => setMatch(null)), 400);
    return () => clearTimeout(t); }, [f.fileNumber, out]);
  async function onPhoto(ev) {
    const file = ev.target.files[0]; if (!file) return; setPhoto(file); setPrev(URL.createObjectURL(file)); setMsg(); setPct(0);
    try { const r = await readCover(file, setPct); setOcr(r.text); setF({ fileNumber: r.fileNumber, fileName: r.fileName, department: r.department, subject: r.subject });
      if (!r.fileNumber) setMsg({ t: 'warning', m: 'Could not detect a file number. Please type it in.' }); }
    catch { setMsg({ t: 'warning', m: 'Text reading failed. Please enter the details manually.' }); } setPct(null);
  }
  async function submit(ev) {
    ev.preventDefault(); if (!photo) return setMsg({ t: 'danger', m: 'Capture the file cover photo first.' });
    const fd = new FormData(); fd.append('photo', await compress(photo), 'cover.jpg'); fd.append('ocrText', ocr); Object.entries(out ? { ...f, ...e } : f).forEach(([k, v]) => fd.append(k, v));
    setBusy(true);
    try { const r = await api(out ? '/movements/out' : '/movements/return', { method: 'POST', body: fd });
      setMsg({ t: 'success', m: `${r.fileNumber} ${out ? 'recorded as outgoing' : 'returned and marked Available'} at ${fmt(out ? r.outAt : r.returnedAt)}.` });
      setF(blank); setPhoto(); setPrev(); setOcr(''); setMatch(); } catch (x) { setMsg({ t: 'danger', m: x.message }); } setBusy(false);
  }
  const inp = (o, set, k, label, extra = {}) => <div className="col-md-6"><label className="form-label small mb-1">{label}</label><input className="form-control" value={o[k]} onChange={ev => set({ ...o, [k]: ev.target.value })} {...extra} /></div>;
  return <form onSubmit={submit} className="card shadow-sm p-3 p-md-4 mx-auto" style={{ maxWidth: 760 }}>
    <h4>{out ? 'File going out' : 'File return'}</h4>
    <label className="btn btn-primary btn-lg w-100 mb-2">📷 {photo ? 'Retake cover photo' : 'Capture file cover page'}<input type="file" accept="image/*" capture="environment" hidden onChange={onPhoto} /></label>
    {prev && <div className="text-center mb-2"><img src={prev} className="preview" alt="cover" /></div>}
    {pct !== null && <div className="progress mb-2"><div className="progress-bar" style={{ width: pct + '%' }}>Reading text {pct}%</div></div>}
    {msg && <div className={'alert alert-' + msg.t + ' py-2'}>{msg.m}</div>}
    {ocr && <details className="mb-2"><summary className="small text-muted">Text read from the cover</summary><pre className="small bg-light p-2 mb-0" style={{ whiteSpace: 'pre-wrap' }}>{ocr}</pre></details>}
    <div className="row g-2 mb-2">{inp(f, setF, 'fileNumber', 'File number / case no. *', { required: true })}{inp(f, setF, 'fileName', 'File name / petitioner name')}{inp(f, setF, 'department', 'Department')}{inp(f, setF, 'subject', 'Subject')}</div>
    {!out && f.fileNumber && (match ? <div className="alert alert-success py-2 small">Matched outgoing record: taken by <b>{match.employeeName}</b> ({match.designation}, {match.mobile}) on {fmt(match.outAt)}.</div>
      : match === null && <div className="alert alert-danger py-2 small">No active outgoing record for this file number.</div>)}
    {out && <><h6 className="mt-2">Taken by</h6><div className="row g-2 mb-2">{inp(e, setE, 'employeeName', 'Name *', { required: true })}{inp(e, setE, 'designation', 'Designation *', { required: true })}
      {inp(e, setE, 'mobile', 'Mobile number *', { required: true, inputMode: 'numeric', maxLength: 10, pattern: '\\d{10}' })}</div></>}
    <p className="small text-muted mb-2">Date and time are saved automatically when you submit. Check the text read from the cover and correct any mistakes.</p>
    <button className="btn btn-saffron btn-lg" disabled={busy || (!out && !match)}>{busy ? 'Saving…' : out ? 'Record outgoing file' : 'Record return'}</button>
  </form>;
}
