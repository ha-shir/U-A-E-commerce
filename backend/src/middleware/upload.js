import multer from 'multer';
import { ApiError } from '../utils/apiResponse.js';

const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];

const storage = multer.memoryStorage();

export const uploadImage = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
    files: 10,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME.includes(file.mimetype)) {
      return cb(new ApiError(400, 'Only JPEG, PNG, WebP, and AVIF images are allowed', 'INVALID_FILE_TYPE'));
    }
    cb(null, true);
  },
});
