import Tesseract from 'tesseract.js';
const L = {
  fileNumber: 'file\\s*(?:no|number)|f\\.?\\s*no|फ़?ाइल\\s*(?:क्र\\S*|नं\\S*)',
  fileName: 'file\\s*name|name\\s*of\\s*file|फ़?ाइल\\s*का\\s*नाम',
  department: 'department|dept|section|विभाग|शाखा',
  subject: 'subject|विषय' };
const pick = (t, k) => { const m = t.match(new RegExp('(?:' + L[k] + ')\\s*[.:\\-–]*\\s*([^\\n]+)', 'i')); return m ? m[1].trim() : ''; };
export async function readCover(file, onProgress) {
  const { data: { text } } = await Tesseract.recognize(file, 'eng+hin', { logger: m => m.status === 'recognizing text' && onProgress?.(Math.round(m.progress * 100)) });
  return { text, fileNumber: pick(text, 'fileNumber'), fileName: pick(text, 'fileName'), department: pick(text, 'department'), subject: pick(text, 'subject') };
}
