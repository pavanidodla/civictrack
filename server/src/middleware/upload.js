import multer from 'multer';
import ApiError from '../utils/ApiError.js';

const upload = multer({
  storage: multer.memoryStorage(), // keep file in RAM, then stream to Cloudinary
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (req, file, cb) =>
    file.mimetype.startsWith('image/') ? cb(null, true) : cb(new ApiError(400, 'Only image files are allowed')),
});

export const uploadSingle = upload.single('image');
export const uploadMultiple = upload.array('images', 3);
