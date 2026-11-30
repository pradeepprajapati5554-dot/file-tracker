// Reads court-case cover text (Hindi + English) and finds: case number, petitioner name, subject, department
const DEV = '०१२३४५६७८९';
const norm = t => t.replace(/\r/g, '').replace(/[०-९]/g, c => DEV.indexOf(c));
const W = 'ड[बव]्?ल्?[यु]?[ूु]'; // Hindi "double-u" (डब्ल्यू)
const TYPES = [
  ['WPS', '(?:' + W + '\\s*[.,]?\\s*पी\\s*[.,]?\\s*एस|W\\s*\\.?\\s*P\\s*\\.?\\s*S)'],
  ['WP', '(?:' + W + '\\s*[.,]?\\s*(?:पी|पि)|W\\s*\\.?\\s*P)'],
  ['WA', '(?:' + W + '\\s*[.,]?\\s*(?:ए|ऐ)|W\\s*\\.?\\s*A)'],
  ['CONC', '(?:कॉ?न्?क|कान्क|कोन्क|कन्क|C\\s*\\.?\\s*O\\s*\\.?\\s*N\\s*\\.?\\s*C)'],
  ['CONT', '(?:कन्टेम्ट|कान्टेम्ट|कंटेम्ट|CONT)'],
  ['MCRC', '(?:M\\s*\\.?\\s*CR\\s*\\.?\\s*C)'],
  ['RP', '(?:R\\s*\\.?\\s*P)'], ['MP', '(?:M\\s*\\.?\\s*P)']];
const NUM = '[\\s.,:\\-]*(\\d{1,6})\\s*[\\/|\\\\]\\s*(20\\d{2})';
export function caseNo(raw) {
  const t = norm(raw);
  for (const [n, re] of TYPES) { const m = t.match(new RegExp('(?:^|[^A-Za-z])' + re + NUM, 'i')); if (m) return `${n} ${m[1]}/${m[2]}`; }
  const m = t.match(/\b(\d{3,6})\s*[\/|]\s*(20\d{2})\b/);
  return m ? `${m[1]}/${m[2]}` : '';
}
const STOP = /विषय|निर्णय|जबाबदावा|प्रभारी|क्रमांक|कमांक|कार्यालय|subject/i;
const VS = /विर[ुू]?द्?[धघ]|^\s*(?:vs|v\/s|versus)\.?\s*$/i;
const clean = s => s.replace(/[|_~=]+/g, ' ').replace(/\s+/g, ' ').trim();
export function petitioner(raw) {
  const t = norm(raw), lines = t.split('\n').map(l => l.trim()).filter(Boolean);
  const vi = lines.findIndex(l => l.length < 25 && VS.test(l));
  if (vi > 0) { // block just above "विरुद्ध": first line is the petitioner
    let i = vi - 1, n = 0; while (i >= 0 && n < 5 && !STOP.test(lines[i])) { i--; n++; }
    const block = lines.slice(i + 1, vi); if (block.length) return clean(block[0]);
  }
  const m = t.match(/Petitioner\W*s?\W*(?:\n\s*)?1?\s*([A-Z][A-Za-z. ]{4,60}?)\s*(?:\n|S\s*\/\s*D|W\s*\/\s*O|C\s*\/\s*O)/);
  return m ? clean(m[1]) : '';
}
const L = { fileNumber: 'file\\s*(?:no|number)|फ़?ाइल\\s*(?:क्र\\S*|नं\\S*)', fileName: 'file\\s*name|फ़?ाइल\\s*का\\s*नाम',
  department: 'department|dept|विभाग|शाखा', subject: 'subject|विषय' };
const pick = (t, k) => { const m = t.match(new RegExp('(?:' + L[k] + ')[ \\t]*[.:\\-–]+[ \\t]*([^\\n]+)', 'i')); return m ? clean(m[1]) : ''; };
export function parseCover(raw) {
  const t = norm(raw);
  return { fileNumber: caseNo(t) || pick(t, 'fileNumber'), fileName: petitioner(t) || pick(t, 'fileName'), department: pick(t, 'department'), subject: pick(t, 'subject') };
}
