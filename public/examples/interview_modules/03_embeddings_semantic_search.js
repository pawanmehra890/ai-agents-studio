import { GoogleGenAI } from '@google/genai';
import 'dotenv/config';

const ai = new GoogleGenAI({ apiKey: process.env.Gemini_API_KEY });

/**
 * INTERVIEW TOPIC: Vector Embeddings & Semantic Search (RAG Core)
 * 
 * Question: "What are vector embeddings, and why can't we just use SQL LIKE '%keyword%' search?"
 * Answer: Keyword search fails when words are different (e.g., 'refund' vs 'getting money back').
 * Embeddings convert meaning/semantics into high-dimensional vectors (arrays of numbers).
 * We measure semantic similarity using Cosine Similarity:
 * Cosine Similarity = (A . B) / (||A|| * ||B||)
 */

// Cosine similarity between two float vectors
function cosineSimilarity(vecA, vecB) {
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

async function getEmbedding(text) {
  const res = await ai.models.embedContent({
    model: 'gemini-embedding-001',
    contents: text
  });
  return res.embeddings[0].values;
}

async function runSemanticSearchDemo() {
  console.log('--- MODULE 3: Vector Embeddings & Semantic Search (RAG Foundation) ---\n');

  // Company Knowledge Base / Documentation chunks
  const knowledgeBase = [
    { id: 1, title: 'Office Hours', text: 'Our customer support is available Monday to Friday from 9 AM to 6 PM EST.' },
    { id: 2, title: 'Return Policy', text: 'Customers can return undamaged goods within 30 days to receive their money back.' },
    { id: 3, title: 'Shipping Times', text: 'Standard ground delivery takes 3 to 5 business days across the country.' },
    { id: 4, title: 'Password Reset', text: 'To change your credentials, click on Forgot Password on the login screen.' }
  ];

  console.log('1. Generating embeddings for 4 knowledge base articles...');
  const embeddedDocs = [];
  for (const doc of knowledgeBase) {
    const vector = await getEmbedding(doc.text);
    embeddedDocs.push({ ...doc, vector });
  }
  console.log(`✓ Stored ${embeddedDocs.length} vectors of dimension ${embeddedDocs[0].vector.length}\n`);

  // Notice: The user query uses the word "refund" which is NOT in any document!
  const userQuery = 'How do I get a refund for my purchase?';
  console.log('User Query:', `"${userQuery}"`);
  console.log('(Note: The word "refund" does NOT appear anywhere in the text above!)\n');

  const queryVector = await getEmbedding(userQuery);

  // Calculate similarity against all docs
  const scoredResults = embeddedDocs.map(doc => ({
    title: doc.title,
    text: doc.text,
    score: cosineSimilarity(queryVector, doc.vector)
  }));

  // Sort descending by highest similarity score
  scoredResults.sort((a, b) => b.score - a.score);

  console.log('Top Semantic Matches:');
  scoredResults.forEach((res, index) => {
    console.log(`[Rank ${index + 1}] Similarity: ${(res.score * 100).toFixed(2)}% | "${res.title}": ${res.text}`);
  });

  const bestMatch = scoredResults[0];
  console.log(`\n🎯 Retrieved Context for RAG: [${bestMatch.title}] with ${(bestMatch.score * 100).toFixed(2)}% confidence!`);
}

runSemanticSearchDemo();
