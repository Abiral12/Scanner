// middleware/upload.js
const multer = require('multer');

const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { files: 10, fileSize: 5 * 1024 * 1024 }, // 5MB each, up to 10 files
  fileFilter: (req, file, cb) => {
    // accept images only
    if (!/^image\/(png|jpe?g|webp|tiff?|bmp)$/i.test(file.mimetype)) {
      return cb(new multer.MulterError('LIMIT_UNEXPECTED_FILE', file.fieldname));
    }
    cb(null, true);
  },
});

// Optional: extra guard if you want a custom file-count message
function validateFileCount(req, res, next) {
  if (Array.isArray(req.files) && req.files.length > 10) {
    return res.status(400).json({ error: 'Maximum 10 images allowed' });
  }
  next();
}

module.exports = { upload, validateFileCount };
