import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';

const dir = path.join(process.cwd(), 'uploads', 'directives');

export const saveBuffer = async (file) => {
  await fs.mkdir(dir, { recursive: true });
  const name = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${path.extname(file.originalname)}`;
  const full = path.join(dir, name);
  await fs.writeFile(full, file.buffer);
  return { url: `/uploads/directives/${name}`, path: full };
};