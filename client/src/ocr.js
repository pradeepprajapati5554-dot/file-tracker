import Tesseract from 'tesseract.js'; import { parseCover } from './parse';
async function prep(file) { // shrink big phone photos + boost contrast: faster and more accurate OCR
  try { const b = await createImageBitmap(file), s = Math.min(1, 2200 / Math.max(b.width, b.height));
    const c = document.createElement('canvas'); c.width = Math.round(b.width * s); c.height = Math.round(b.height * s);
    const x = c.getContext('2d'); x.filter = 'grayscale(1) contrast(1.4)'; x.drawImage(b, 0, 0, c.width, c.height); return c; } catch { return file; }
}
export async function readCover(file, onProgress) {
  const { data: { text } } = await Tesseract.recognize(await prep(file), 'eng+hin', { logger: m => m.status === 'recognizing text' && onProgress?.(Math.round(m.progress * 100)) });
  return { text, ...parseCover(text) };
}
export async function compress(file) { // phone photos are 4-8 MB: shrink to ~300 KB before upload
  try { const b = await createImageBitmap(file), s = Math.min(1, 1600 / Math.max(b.width, b.height)), c = document.createElement('canvas');
    c.width = Math.round(b.width * s); c.height = Math.round(b.height * s); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
    return (await new Promise(r => c.toBlob(r, 'image/jpeg', 0.82))) || file; } catch { return file; }
}
