import { GoogleGenAI } from '@google/genai';
import { createRequire } from 'module';
import { defaultVectorStore } from './vectorStore.js';
import 'dotenv/config';

const require = createRequire(import.meta.url);
const { PDFParse } = require('pdf-parse');

const ai = new GoogleGenAI({ apiKey: process.env.Gemini_API_KEY });

/**
 * 1. Extract text and pages from a PDF Buffer
 */
export async function parsePdfBuffer(buffer) {
  const parser = new PDFParse({ data: buffer });
  try {
    const data = await parser.getText();
    return {
      text: data.text || '',
      numPages: data.total || (data.pages ? data.pages.length : 1),
      pages: data.pages || []
    };
  } finally {
    if (typeof parser.destroy === 'function') {
      try { await parser.destroy(); } catch (_) { }
    }
  }
}

/**
 * 2. Semantic Chunking with sliding window overlap
 * Chunks text into manageable pieces with overlap so context isn't lost across boundaries.
 */
export function chunkText(text, chunkSize = 600, overlap = 100) {
  const clean = text.replace(/\s+/g, ' ').trim();
  const chunks = [];
  let start = 0;
  while (start < clean.length) {
    const end = Math.min(start + chunkSize, clean.length);
    const chunk = clean.slice(start, end).trim();
    if (chunk.length > 30) {
      chunks.push(chunk);
    }
    start += (chunkSize - overlap);
  }

  return chunks;
}

/**
 * 3. Generate 3072-dimension Vector Embedding via Gemini
 */
export async function generateEmbedding(text) {
  const res = await ai.models.embedContent({
    model: 'gemini-embedding-001',
    contents: text
  });
  return res.embeddings[0].values;
}
/**
 * 4. Ingest and Index a PDF file into the Vector Database
 */
export async function indexPdfDocument({ filename, base64Data }) {
  const buffer = Buffer.from(base64Data, 'base64');
  const { text, numPages } = await parsePdfBuffer(buffer);

  if (!text || text.trim().length === 0) {
    throw new Error('PDF contains no extractable text (it might be scanned images only).');
  }

  const chunks = chunkText(text, 600, 100);

  const ids = [];
  const embeddings = [];
  const metadatas = [];
  const documents = [];

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    const vector = await generateEmbedding(chunk);

    const chunkId = `${filename}_chunk_${i}`;
    ids.push(chunkId);
    embeddings.push(vector);
    metadatas.push({
      filename: filename,
      chunkIndex: i + 1,
      totalChunks: chunks.length,
      totalPages: numPages
    });
    documents.push(chunk);
  }

  // Add into Vector Database
  defaultVectorStore.add({
    ids,
    embeddings,
    metadatas,
    documents
  });

  return {
    filename,
    totalPages: numPages,
    totalChunks: chunks.length
  };
}

/**
 * 5. Retrieval-Augmented Generation (RAG) Query
 * - Retrieves Top-K relevant chunks via Cosine Similarity
 * - Injects retrieved context into prompt
 * - Generates grounded response with citations
 */
export async function answerQuestionWithRag({ query, topK = 5 }) {
  // Step 1: Embed user question
  const queryVector = await generateEmbedding(query);

  // Step 2: Retrieve Top-K semantically closest chunks
  const searchResults = defaultVectorStore.query({
    queryEmbedding: queryVector,
    nResults: topK
  });

  const retrievedDocs = searchResults.documents || [];
  const retrievedMetas = searchResults.metadatas || [];
  const similarities = searchResults.similarities || [];

  if (retrievedDocs.length === 0) {
    return {
      answer: 'No documents have been uploaded to the knowledge base yet. Please upload a PDF first!',
      sources: []
    };
  }
  // Step 3: Format Context & Citations
  const contextString = retrievedDocs
    .map((doc, i) => `[Source #${i + 1} - ${retrievedMetas[i].filename} (Chunk ${retrievedMetas[i].chunkIndex})]:\n${doc}`)
    .join('\n\n');

  const systemInstruction = `You are a helpful and precise Document Assistant.
Answer the user's question directly, clearly, and concisely based STRICTLY on the provided document excerpts below.
If the user asks for a specific fact (like candidate's name, email, date, or role), state the answer directly without unnecessary fluff.
If the answer cannot be found in the provided excerpts, state: "I could not find this information in the uploaded document." Do NOT fabricate facts.`;

  const prompt = `DOCUMENT CONTEXT:
${contextString}

USER QUESTION:
${query}

Direct, concise answer:`;

  // Step 4: Synthesize grounded answer with Gemini
  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
    contents: prompt,
    config: {
      systemInstruction
    }
  });

  const sources = retrievedDocs.map((doc, idx) => ({
    id: idx + 1,
    filename: retrievedMetas[idx].filename,
    chunkIndex: retrievedMetas[idx].chunkIndex,
    similarity: Math.round(similarities[idx] * 100),
    snippet: doc
  }));

  return {
    answer: response.text,
    sources: sources
  };
}
