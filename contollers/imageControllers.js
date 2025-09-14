const data = require('../Models/data');
const { performOCR, extractDataWithAI } = require('../utils/aiExtraction');

const processImages = async (req, res) => {
  try {
    if (!req.files || req.files.length < 2) {
      return res.status(400).json({ error: 'At least 2 images are required' });
    }

    // Step 1: Perform OCR on all images and combine text
    let combinedText = '';
    const ocrResults = [];
    
    for (const file of req.files) {
      try {
        const ocrResult = await performOCR(file.buffer);
        combinedText += ocrResult.text + '\n\n';
        ocrResults.push({
          originalName: file.originalname,
          text: ocrResult.text,
          confidence: ocrResult.confidence
        });
      } catch (error) {
        console.error(`OCR failed for ${file.originalname}:`, error);
        // Continue processing other images even if one fails
      }
    }
    
    // Step 2: Extract structured data using AI from combined text
    const extractedData = await extractDataWithAI(combinedText);
    
    // Step 3: Save to database
    const product = new data({
      images: req.files.map(file => ({
        data: file.buffer,
        contentType: file.mimetype,
        originalName: file.originalname
      })),
      rawText: combinedText,
      aiData: {
        name: extractedData.name,
        expDate: new Date(extractedData.expiry_date),
        mfgDate: new Date(extractedData.manufacturing_date),
        batchNumber: extractedData.batch_number
      }
    });

    await product.save();

    // Step 4: Return response
    res.json({
      success: true,
      message: 'Images processed successfully',
      data: {
        id: product._id,
        combinedText: combinedText,
        extractedData: extractedData,
        ocrResults: ocrResults // Optional: include individual OCR results
      }
    });

  } catch (error) {
    console.error('Error processing images:', error);
    res.status(500).json({ 
      error: 'Failed to process images', 
      details: error.message 
    });
  }
};

module.exports = {
  processImages
};