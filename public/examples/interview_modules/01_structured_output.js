import { GoogleGenAI, Type } from '@google/genai';
import 'dotenv/config';

const ai = new GoogleGenAI({ apiKey: process.env.Gemini_API_KEY });

/**
 * INTERVIEW TOPIC: Structured Outputs & JSON Schema
 * 
 * Question: "How do you guarantee that an LLM outputs 100% valid JSON matching a DB schema?"
 * Answer: We define a strict Schema (using Type.OBJECT, Type.ARRAY, etc.) and pass it 
 * to responseSchema and responseMimeType: 'application/json'.
 */
async function runStructuredOutputDemo() {
  console.log('--- MODULE 1: Structured JSON Output ---\n');

  const rawResumeText = `
    Rohan Sharma is a Senior Software Engineer with 5 years of experience.
    He is skilled in Node.js, Python, PostgreSQL, and Docker.
    He previously worked at TechCorp as a Backend Lead from 2021 to 2024.
    His email is rohan@example.com and phone is +91-9876543210.
  `;

  // Define the exact JSON schema we want
  const resumeSchema = {
    type: Type.OBJECT,
    properties: {
      fullName: { type: Type.STRING },
      email: { type: Type.STRING },
      phone: { type: Type.STRING },
      yearsOfExperience: { type: Type.INTEGER },
      skills: {
        type: Type.ARRAY,
        items: { type: Type.STRING }
      },
      lastJob: {
        type: Type.OBJECT,
        properties: {
          company: { type: Type.STRING },
          role: { type: Type.STRING },
          startYear: { type: Type.INTEGER },
          endYear: { type: Type.INTEGER }
        },
        required: ['company', 'role']
      }
    },
    required: ['fullName', 'email', 'skills', 'yearsOfExperience']
  };

  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
    contents: `Extract the resume details from this text:\n\n${rawResumeText}`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: resumeSchema,
    }
  });

  console.log('Raw JSON String from Gemini:\n', response.text);

  // Parse directly into JavaScript Object without any try/catch regex hacks!
  const parsedData = JSON.parse(response.text);
  console.log('\nParsed JS Object:');
  console.log('Candidate Name:', parsedData.fullName);
  console.log('Skills Count:', parsedData.skills.length, parsedData.skills);
  console.log('Last Company:', parsedData.lastJob.company);
}

runStructuredOutputDemo();
