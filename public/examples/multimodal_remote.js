import { GoogleGenAI } from '@google/genai';
import 'dotenv/config';

const ai = new GoogleGenAI({ apiKey: process.env.Gemini_API_KEY });

async function runMultimodal() {
  console.log('🤖 --- Running Multimodal Interaction ---');
  try {
    const interaction = await ai.interactions.create({
      model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
      input: [
        { 
          type: 'text', 
          text: 'Listen to this audio clip and describe what you hear and summarize it in 2 bullet points.' 
        },
        {
          type: 'audio',
          uri: 'https://storage.googleapis.com/generativeai-downloads/data/sample.mp3',
          mime_type: 'audio/mp3'
        }
      ],
    });

    console.log('AI Response:\n', interaction.output_text);
  } catch (error) {
    console.error('Error:', error.message || error);
  }
}

runMultimodal();
