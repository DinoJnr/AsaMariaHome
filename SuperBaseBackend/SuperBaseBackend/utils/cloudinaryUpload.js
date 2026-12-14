import cloudinary from '../config/db.js';
import streamifier from 'streamifier';

/**
 * Uploads a Multer memory buffer to Cloudinary and returns the secure_url.
 */
export const uploadBufferToCloudinary = (buffer, folder = 'asamaria/maintenance') => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'auto',
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result.secure_url);
      }
    );
    streamifier.createReadStream(buffer).pipe(uploadStream);
  });
};

/**
 * Uploads an array of Multer files (req.files) in parallel.
 */
export const uploadMultipleBuffers = async (files = [], folder = 'asamaria/maintenance') => {
  if (!files || files.length === 0) return [];
  const uploads = files.map((file) => uploadBufferToCloudinary(file.buffer, folder));
  return Promise.all(uploads);
};