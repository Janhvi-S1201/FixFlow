const crypto = require('crypto');
const fs = require('fs/promises');
const path = require('path');
const cloudinary = require('cloudinary').v2;
const env = require('../config/env');
const AppError = require('../utils/AppError');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');

// The first bytes must match the declared type; names and MIME types can be faked.
const SIGNATURES = {
  'image/jpeg': (b) => b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])),
  'image/png': (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  'image/webp': (b) => b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP',
};
const EXTENSIONS = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

const toCloudinary = (buffer) =>
  new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream({ folder: 'fixflow', resource_type: 'image' }, (error, result) =>
        error ? reject(error) : resolve(result))
      .end(buffer);
  });

// Returns { url, remove } so a failed save can clean up after itself.
const storeImage = async (file) => {
  if (!SIGNATURES[file.mimetype](file.buffer)) {
    throw new AppError(400, 'The file content is not a valid JPEG, PNG or WebP image');
  }

  if (env.cloudinaryUrl) {
    const result = await toCloudinary(file.buffer);
    return { url: result.secure_url, remove: () => cloudinary.uploader.destroy(result.public_id) };
  }
  // A host such as Render loses local files on redeploy.
  if (env.isProduction) throw new AppError(503, 'Image uploads are not configured');

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const name = `${crypto.randomUUID()}.${EXTENSIONS[file.mimetype]}`;
  const target = path.join(UPLOAD_DIR, name);
  await fs.writeFile(target, file.buffer);
  return { url: `/uploads/${name}`, remove: () => fs.rm(target, { force: true }) };
};

module.exports = { storeImage, UPLOAD_DIR };
