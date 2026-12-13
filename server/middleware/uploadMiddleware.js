const path = require('path');
const multer = require('multer');
const AppError = require('../utils/AppError');

const ALLOWED = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 12, fieldSize: 20 * 1024 },
  fileFilter: (req, file, done) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (ALLOWED[file.mimetype]?.includes(extension)) return done(null, true);
    return done(new AppError(400, 'Only JPEG, PNG and WebP images are allowed'));
  },
}).single('image');

const uploadImage = (req, res, next) =>
  upload(req, res, (error) => {
    if (!error) return next();
    if (error instanceof AppError) return next(error);
    if (error.code === 'LIMIT_FILE_SIZE') return next(new AppError(400, 'Image must be 5 MB or smaller'));
    return next(new AppError(400, 'Invalid upload. Send one file in the "image" field.'));
  });

module.exports = { uploadImage };
