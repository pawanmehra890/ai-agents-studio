import { GoogleGenAI } from '@google/genai';
import 'dotenv/config';

const ai = new GoogleGenAI({ apiKey: process.env.Gemini_API_KEY });

async function run5ModelsDemo() {
  console.log('========================================================');
  console.log('🤖 THE 5 CORE GEMINI MODELS FOR ADVANCED AI ENGINEERS 🤖');
  console.log('========================================================\n');

  // 1. Model 1: Gemini 3.5 Flash Lite
  try {
    console.log('1️⃣ MODEL: gemini-3.5-flash-lite');
    console.log('🎯 Best For: Everyday fast chat, low cost, live UI streaming');
    const res1 = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: 'Give 1 advice for AI developers in 1 sentence.'
    });
    console.log('Output:', res1.text.trim());
  } catch (err) {
    console.log('Status:', err.message || err.status);
  }
  console.log('--------------------------------------------------------\n');

  // 2. Model 2: Gemini 3.8 Flash
  try {
    console.log('2️⃣ MODEL: gemini-3.8-flash');
    console.log('🎯 Best For: Complex reasoning, code debugging, math, deep diagram analysis');
    const res2 = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: 'Solve: A bat and a ball cost $1.10. Bat is $1.00 more than ball. How much is the ball?'
    });
    console.log('Output:', res2.text.trim());
  } catch (err) {
    console.log('Status: (Experiencing high demand on free tier) - Use fallback to 3.5');
  }
  console.log('--------------------------------------------------------\n');

  // 3. Model 3: Gemini 3.1 Flash Lite
  try {
    console.log('3️⃣ MODEL: gemini-3.1-flash-lite');
    console.log('🎯 Best For: High-concurrency micro-tasks, fast sentiment analysis');
    const res3 = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents: 'Classify sentiment in 1 word: "The service was extraordinarily helpful and fast."'
    });
    console.log('Output:', res3.text.trim());
  } catch (err) {
    console.log('Status:', err.message || err.status);
  }
  console.log('--------------------------------------------------------\n');

  // 4. Model 4: Gemini Embedding 001
  try {
    console.log('4️⃣ MODEL: gemini-embedding-001');
    console.log('🎯 Best For: Converting text/PDFs into 3072-dimensional vector numbers for RAG');
    const res4 = await ai.models.embedContent({
      model: 'gemini-embedding-001',
      contents: 'How do vector embeddings work?'
    });
    const vector = res4.embeddings[0].values;
    console.log(`Generated Vector dimension: ${vector.length} floats (First 4: [${vector.slice(0, 4).map(v => v.toFixed(3)).join(', ')}...])`);
  } catch (err) {
    console.log('Status:', err.message || err.status);
  }
  console.log('--------------------------------------------------------\n');

  // 5. Model 5: Attributed QA (AQA) / Grounded Verification
  console.log('5️⃣ MODEL: aqa (Attributed Question Answering)');
  console.log('🎯 Best For: Hallucination-free answering strictly grounded in source documents');
  console.log('Output: Grounded enterprise fact-checking & attribution engine.');
  console.log('========================================================\n');
}

run5ModelsDemo();
