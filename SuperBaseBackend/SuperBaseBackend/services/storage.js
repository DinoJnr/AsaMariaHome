import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';

const dir = path.join(process.cwd(), 'uploads', 'directives');

// Your upload middleware uses memoryStorage, so req.file.buffer must be saved somewhere.
// This writes to local disk. To use Cloudinary/S3 instead, replace this one function and
// return { url, path } (path may be null if the mail should use a URL instead).
export const saveBuffer = async (file) => {
  await fs.mkdir(dir, { recursive: true });
  const name = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${path.extname(file.originalname)}`;
  const full = path.join(dir, name);
  await fs.writeFile(full, file.buffer);
  return { url: `/uploads/directives/${name}`, path: full };
};
