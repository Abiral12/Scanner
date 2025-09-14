// routes/images.js
const express = require('express');
const multer = require('multer');
const router = express.Router();

const { upload, validateFileCount } = require('../middleware/upload');
const { processImages } = require('../controllers/imageControllers');

router.post(
  '/process-images',
  upload.array('images', 10),    // field name must be "images"
  validateFileCount,
  (req, res, next) => {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No images uploaded' });
    }
    return processImages(req, res, next);
  }
);

// Multer-specific error handler for this router
router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const map = {
      LIMIT_FILE_SIZE: 'File too large',
      LIMIT_FILE_COUNT: 'Too many files',
      LIMIT_UNEXPECTED_FILE: 'Unexpected field name',
    };
    return res.status(400).json({ error: map[err.code] || err.message });
  }
  next(err);
});

module.exports = router;
