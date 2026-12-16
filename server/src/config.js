import path from 'node:path';
import fs from 'node:fs';

if (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'change-me') {
  console.error('Set a real JWT_SECRET in server/.env before starting the server.');
  process.exit(1);
}

export const JWT_SECRET = process.env.JWT_SECRET;
export const IS_PROD = process.env.NODE_ENV === 'production';
export const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || './uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });
