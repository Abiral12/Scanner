const Tesseract = require('tesseract.js');
const { OpenAI } = require('openai');
require('dotenv').config();

// Helper function to perform OCR
async function performOCR(imageBuffer) {
  try {
    const result = await Tesseract.recognize(
      imageBuffer,
      'eng', 
      { 
        logger: m => console.log(m) 
      }
    );
    
    return {
      text: result.data.text,
      confidence: result.data.confidence
    };
  } catch (error) {
    console.error('OCR Error:', error);
    throw new Error('Failed to extract text from image');
  }
}

// Helper function to extract data with AI
async function extractDataWithAI(ocrText) {
  // Clean the OCR text
  const cleanedText = ocrText.replace(/[^a-zA-Z0-9\s.,:-]/g, '').replace(/\s+/g, ' ');
  
  // Initialize OpenRouter client
  const openrouter = new OpenAI({
    apiKey: process.env.OPENROUTER_API_KEY,
    baseURL: "https://openrouter.ai/api/v1"
  });

  try {
    const response = await openrouter.chat.completions.create({
      model: "qwen/qwen-2.5-vl-72b-instruct",
      messages: [
        {
          role: "user",
          content: `Extract the following information from this product label OCR text and return ONLY a valid JSON object without any additional text:
          {
            "name": "product name or null if not found",
            "manufacturing_date": "manufacturing date in YYYY-MM-DD format or null if not found",
            "batch_number": "batch number or null if not found",
            "expiry_date": "expiry date in YYYY-MM-DD format or null if not found"
          }
          
          OCR Text: ${cleanedText}`
        }
      ],
      max_tokens: 200,
      temperature: 0.1,
      response_format: { type: "json_object" },
      headers: {
        "HTTP-Referer": "http://localhost:3000",
        "X-Title": "Product Info Extractor"
      }
    });

    console.log("Qwen response:", response.choices[0].message.content);
    
    // Parse the JSON response
    try {
      const extractedData = JSON.parse(response.choices[0].message.content);
      console.log("Parsed data:", extractedData);
      
      // Process the dates to complete them
      const processedData = processExtractedData(extractedData, cleanedText);
      console.log("Processed data:", processedData);
      
      return processedData;
    } catch (parseError) {
      console.error("Failed to parse JSON response:", parseError);
      // Try to extract JSON from the response if it's not pure JSON
      const jsonMatch = response.choices[0].message.content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try {
          const extractedData = JSON.parse(jsonMatch[0]);
          console.log("Extracted JSON:", extractedData);
          
          // Process the dates to complete them
          const processedData = processExtractedData(extractedData, cleanedText);
          console.log("Processed data:", processedData);
          
          return processedData;
        } catch (e) {
          console.error("Could not extract JSON from response");
          return extractWithRegex(cleanedText);
        }
      } else {
        return extractWithRegex(cleanedText);
      }
    }
  } catch (error) {
    console.error("OpenRouter API Error:", error);
    return extractWithRegex(cleanedText);
  }
}

// Process extracted data to complete partial dates
function processExtractedData(data, ocrText) {
  const currentYear = new Date().getFullYear();
  const year = currentYear.toString().substring(2); // Last two digits of current year
  
  // Complete partial dates (like "SEP.2" or "AUG.2")
  if (data.manufacturing_date && data.manufacturing_date.length <= 5) {
    // Extract year from OCR text if available
    const yearMatch = ocrText.match(/(20\d{2})/);
    const extractedYear = yearMatch ? yearMatch[1] : currentYear;
    
    data.manufacturing_date = completePartialDate(data.manufacturing_date, extractedYear);
  }
  
  if (data.expiry_date && data.expiry_date.length <= 5) {
    // Extract year from OCR text if available
    const yearMatch = ocrText.match(/(20\d{2})/);
    const extractedYear = yearMatch ? yearMatch[1] : currentYear;
    
    data.expiry_date = completePartialDate(data.expiry_date, extractedYear);
  }
  
  return data;
}

// Complete partial dates like "SEP.2" to "2025-09-02"
function completePartialDate(partialDate, year) {
  const monthMap = {
    'JAN': '01', 'FEB': '02', 'MAR': '03', 'APR': '04',
    'MAY': '05', 'JUN': '06', 'JUL': '07', 'AUG': '08',
    'SEP': '09', 'OCT': '10', 'NOV': '11', 'DEC': '12'
  };
  
  // Extract month and day
  const match = partialDate.match(/([A-Za-z]{3})\.?(\d{1,2})/);
  if (match) {
    const monthAbbr = match[1].toUpperCase();
    const day = match[2].padStart(2, '0');
    const month = monthMap[monthAbbr] || '01';
    
    return `${year}-${month}-${day}`;
  }
  
  return partialDate;
}

// Fallback function for regex extraction
function extractWithRegex(text) {
  // Enhanced regex patterns for different types of information
  const namePattern = /([A-Z][a-zA-Z]{2,}(?:\s+[A-Z][a-zA-Z]{2,})*)/;
  const datePattern = /\b(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}|\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* \d{1,2},? \d{4})\b/gi;
  const batchPattern = /(?:Batch|Lot|BNo|BN|LOT|BATCH)[\s:]*([A-Z0-9\-]+)/i;
  
  const nameMatch = text.match(namePattern);
  const dateMatches = [...text.matchAll(datePattern)];
  const batchMatch = text.match(batchPattern);
  
  // Try to identify which date is manufacturing and which is expiry
  let mfgDate = null;
  let expDate = null;
  
  if (dateMatches.length >= 2) {
    mfgDate = dateMatches[0][0];
    expDate = dateMatches[1][0];
  } else if (dateMatches.length === 1) {
    // If only one date found, assume it's expiry date
    expDate = dateMatches[0][0];
  }
  
  return {
    name: nameMatch ? nameMatch[0] : null,
    manufacturing_date: mfgDate,
    batch_number: batchMatch ? batchMatch[1] : null,
    expiry_date: expDate
  };
}

module.exports = {
  performOCR,
  extractDataWithAI
};