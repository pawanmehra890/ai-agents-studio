import { GoogleGenAI } from '@google/genai';
import 'dotenv/config';

const ai = new GoogleGenAI({ apiKey: process.env.Gemini_API_KEY });

async function runStatefulMemory() {
  console.log('🤖 --- Step 1: Telling AI a fact ---');
  const interaction1 = await ai.interactions.create({
    model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
    input: 'I have 2 dogs in my house.',
  });
  console.log('AI Response 1:\n', interaction1.output_text);
  console.log('Interaction ID 1:', interaction1.id);

  console.log('\n🤖 --- Step 2: Asking reasoning question using previous_interaction_id ---');
  const interaction2 = await ai.interactions.create({
    model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
    input: 'How many paws are in my house?',
    previous_interaction_id: interaction1.id,
  });
  console.log('AI Response 2:\n', interaction2.output_text);
}

runStatefulMemory();
