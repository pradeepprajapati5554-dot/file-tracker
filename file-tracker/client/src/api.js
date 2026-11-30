export const api = async (path, { method = 'GET', body, raw } = {}) => {
  const h = {}, t = localStorage.getItem('token'); if (t) h.Authorization = 'Bearer ' + t;
  let b = body; if (body && !(body instanceof FormData)) { h['Content-Type'] = 'application/json'; b = JSON.stringify(body); }
  const r = await fetch('/api' + path, { method, headers: h, body: b });
  if (r.status === 401 && !path.startsWith('/auth/login')) { localStorage.clear(); location.reload(); }
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).message || r.statusText);
  return raw ? r.blob() : r.json();
};
export const download = async (path, name) => { const b = await api(path, { raw: true }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); };
