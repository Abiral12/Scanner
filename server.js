const express = require('express');
const connectDB = require('./config/db');
const imageRoutes = require('./routes/imageRoutes');
const dotenv = require('dotenv');
const multer = require('multer');
dotenv.config();
const app = express();

app.use(express.json());

app.use('/api/v1',imageRoutes)

// Error handling middleware for multer
app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        error: 'File too large. Maximum size is 10MB per file.'
      });
    }
    
    if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        error: 'Too many files. Maximum is 10 files.'
      });
    }
  }
  
  res.status(500).json({ error: error.message });
});

app.listen(process.env.PORT, () => {
    console.log(`Server is running on port ${process.env.PORT}`);
});

connectDB();