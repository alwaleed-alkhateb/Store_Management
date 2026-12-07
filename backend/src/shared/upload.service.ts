import { Injectable } from '@nestjs/common';
import { v2 as cloudinary } from 'cloudinary';
import * as crypto from 'node:crypto';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import multer from 'multer';
import { env } from '../config/env';
import { badRequest } from '../common/errors';

export const UPLOAD_DIR = path.resolve('uploads');

const EXT: Record<string, string> = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };
const cloudOn = !!(env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret);
if (cloudOn) {
  cloudinary.config({ cloud_name: env.cloudinary.cloudName, api_key: env.cloudinary.apiKey, api_secret: env.cloudinary.apiSecret });
}

/** Multer options (5 MB, one file, memory storage) for image uploads: @UseInterceptors(FileInterceptor('file', imageUploadOptions)) */
export const imageUploadOptions: multer.Options = {
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => (EXT[file.mimetype] ? cb(null, true) : cb(badRequest('Only JPG, PNG, WEBP or GIF images are allowed'))),
};

/** Multer options for .xlsx uploads: @UseInterceptors(FileInterceptor('file', excelUploadOptions)) */
export const excelUploadOptions: multer.Options = {
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => (/\.xlsx$/i.test(file.originalname) ? cb(null, true) : cb(badRequest('Only .xlsx files are allowed'))),
};

@Injectable()
export class UploadService {
  /** Stores an uploaded image (Cloudinary when configured, otherwise backend/uploads) and returns its URL. */
  async storeImage(file: Express.Multer.File): Promise<string> {
    if (cloudOn) {
      return new Promise((resolve, reject) => {
        cloudinary.uploader
          .upload_stream({ folder: 'store-management', transformation: [{ width: 1200, height: 1200, crop: 'limit' }] }, (err, r) =>
            err || !r ? reject(err) : resolve(r.secure_url),
          )
          .end(file.buffer);
      });
    }
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    const name = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${EXT[file.mimetype]}`;
    await fs.writeFile(path.join(UPLOAD_DIR, name), file.buffer);
    return `/uploads/${name}`;
  }
}
