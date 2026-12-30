import multer from 'multer';
import path from 'node:path';
import crypto from 'node:crypto';
import { config } from '../config.js';
import { badRequest } from '../errors.js';
import { saveFile } from '../repositories/index.js';

const ALLOWED: Record<string, string[]> = { '.pdf': ['application/pdf'], '.docx': ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/octet-stream'], '.doc': ['application/msword', 'application/octet-stream'], '.txt': ['text/plain'], '.md': ['text/markdown', 'text/plain'] };

export const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: config.uploadMaxMb * 1024 * 1024, files: 1 } });

/** Validates extension, MIME type and magic bytes without storing anything. */
export function checkUpload(file: Express.Multer.File | undefined, allowed = Object.keys(ALLOWED)) {
  if (!file) throw badRequest('No file uploaded');
  const ext = path.extname(file.originalname).toLowerCase();
  if (!allowed.includes(ext)) throw badRequest(`Unsupported file type ${ext || '(none)'}. Allowed: ${allowed.join(', ')}`);
  if (!ALLOWED[ext].includes(file.mimetype)) throw badRequest('File content type does not match its extension');
  const head = file.buffer.subarray(0, 4).toString('latin1');
  if (ext === '.pdf' && !head.startsWith('%PDF')) throw badRequest('File is not a valid PDF');
  if (ext === '.docx' && !head.startsWith('PK')) throw badRequest('File is not a valid DOCX');
  if (file.size === 0) throw badRequest('File is empty');
  return { ext, buffer: file.buffer, file };
}
/** Validates a file, then stores it with a random name. */
export async function storeUpload(upload: Express.Multer.File | undefined, allowed?: string[]) {
  const { ext, file } = checkUpload(upload, allowed);
  const stored = `${crypto.randomUUID()}${ext}`;
  await saveFile(stored, file.buffer);
  return { storedName: stored, originalName: path.basename(file.originalname).replace(/[^\w.\- ]/g, '_'), ext, size: file.size, buffer: file.buffer };
}
