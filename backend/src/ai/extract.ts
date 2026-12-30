import mammoth from 'mammoth';
import { getDocumentProxy } from 'unpdf';

const MAX_PAGES = 15;
const MAX_CHARS = 20_000;
const MAX_UNZIPPED = 30 * 1024 * 1024;

export interface Line { text: string; size: number }
/** A LinkedIn "Save to PDF" export: a narrow side column (contact, skills) and a main column (experience, education). */
export interface LinkedInDoc { side: Line[]; main: Line[] }
interface Item { str: string; x: number; y: number; width: number; size: number }

/** Rebuilds visual lines from positioned PDF text, so headings and bullets stay on their own lines. */
function toLines(items: Item[]): Line[] {
  const out: Line[] = [];
  let line = ''; let size = 0; let y: number | null = null; let endX = 0;
  const flush = () => { out.push({ text: line.trim(), size }); line = ''; size = 0; };
  for (const it of items) {
    if (y !== null && Math.abs(it.y - y) > Math.max(3, (it.size || 10) * 0.5)) flush();
    else if (line && it.x - endX > 1 && !line.endsWith(' ') && !it.str.startsWith(' ')) line += it.x - endX > 24 ? '   ' : ' ';
    line += it.str; if (it.str.trim()) size = Math.max(size, it.size); y = it.y; endX = it.x + it.width;
  }
  flush();
  return out;
}
async function pdfDocument(buffer: Buffer): Promise<{ text: string; linkedin?: LinkedInDoc }> {
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const pages: { items: Item[]; width: number }[] = [];
  for (let n = 1; n <= Math.min(pdf.numPages, MAX_PAGES); n++) {
    const page = await pdf.getPage(n);
    const raw = (await page.getTextContent()).items as { str?: string; transform: number[]; width: number; height: number }[];
    pages.push({ width: page.getViewport({ scale: 1 }).width, items: raw.filter((i) => i.str).map((i) => ({ str: i.str!, x: i.transform[4], y: i.transform[5], width: i.width, size: Math.round((i.height || Math.abs(i.transform[3])) * 10) / 10 })) });
  }
  const all = pages.map((p) => toLines(p.items).map((l) => l.text).join('\n')).join('\n');
  if (!(/linkedin\.com\/in\//i.test(all.replace(/\n/g, '')) && /Page \d+ of \d+/.test(all) && /^(Contact|Top Skills)\b/m.test(all))) return { text: all };
  const column = (side: boolean) => pages.flatMap((p) => toLines(p.items.filter((i) => (i.x < p.width * 0.33) === side))).filter((l) => l.text && !/^Page \d+ of \d+$/.test(l.text));
  const linkedin = { side: column(true), main: column(false) };
  return { linkedin, text: [...linkedin.main, { text: '', size: 0 }, ...linkedin.side].map((l) => l.text).join('\n') };
}
/** Sums the sizes declared in the zip directory; refuses documents that would unpack to an unreasonable size. */
function unzippedSize(b: Buffer) {
  let size = 0;
  for (let i = b.indexOf('PK\x01\x02', 0, 'latin1'); i >= 0 && i + 28 <= b.length; i = b.indexOf('PK\x01\x02', i + 4, 'latin1')) size += b.readUInt32LE(i + 24);
  return size;
}
export const extractText = async (buffer: Buffer, ext: string) => (await extractDocument(buffer, ext)).text;
/** Text of an uploaded document, or '' when it cannot be read (scanned PDF, legacy .doc, damaged file). */
export async function extractDocument(buffer: Buffer, ext: string): Promise<{ text: string; linkedin?: LinkedInDoc }> {
  let t = '';
  let linkedin: LinkedInDoc | undefined;
  try {
    if (ext === '.txt' || ext === '.md') t = buffer.toString('utf8');
    else if (ext === '.pdf') ({ text: t, linkedin } = await pdfDocument(buffer));
    else if (ext === '.docx' && unzippedSize(buffer) <= MAX_UNZIPPED) t = (await mammoth.convertToHtml({ buffer })).value.replace(/<li>/g, '\n• ').replace(/<br\s*\/?>|<\/(p|h\d|li|tr)>/g, '\n').replace(/<\/td>/g, '   ').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  } catch { return { text: '' }; }
  // eslint-disable-next-line no-control-regex
  const text = t.replace(/\r/g, '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, MAX_CHARS);
  return { text, linkedin };
}
