import { GoogleGenAI } from '@google/genai';
import 'dotenv/config';
import fs from 'fs';

const ai = new GoogleGenAI({ apiKey: process.env.Gemini_API_KEY });

// Example 1: Local image via Base64
async function analyzeImage(imagePath) {
  let imageB64;

  if (imagePath && fs.existsSync(imagePath)) {
    const fileBytes = fs.readFileSync(imagePath);
    imageB64 = fileBytes.toString('base64');
  } else {
    // Fallback: A 1x1 Red PNG pixel for testing
    imageB64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    console.log('Using sample test image (Red Pixel)...');
  }

  const interaction = await ai.interactions.create({
    model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
    input: [
      { type: 'text', text: 'Describe what you see in this image in detail.' },
      {
        type: 'image',
        data: imageB64,
        mime_type: 'image/png',
      },
    ],
  });

  console.log('AI Analysis:\n', interaction.output_text);
}

analyzeImage();
