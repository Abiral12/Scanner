const express = require('express');
const router = express.Router();

const { validateFileCount } = require('../middleware/upload');
const { processImages } = require('../contollers/imageControllers');
const { upload } = require('../middleware/upload');

router.post('/process-images', 
  upload.array('images', 10), // Allow up to 10 images
  validateFileCount,
  processImages
);


module.exports = router;