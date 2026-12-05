import fs from 'fs';
import path from 'path';

/**
 * ChromaDB-compatible In-Memory & Persistent Vector Store.
 * 
 * Implements the standard ChromaDB API:
 * - add({ ids, embeddings, metadatas, documents })
 * - query({ queryEmbedding, nResults })
 * - get()
 * - reset()
 * 
 * Works out-of-the-box with ZERO docker or external server setup required!
 */
export class VectorStore {
  constructor(storagePath = './data/vector_store.json') {
    this.storagePath = storagePath;
    this.items = []; // Array of { id, embedding, document, metadata }
    this.load();
  }

  // Cosine similarity between two float vectors
  cosineSimilarity(vecA, vecB) {
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < vecA.length; i++) {
      dotProduct += vecA[i] * vecB[i];
      normA += vecA[i] * vecA[i];
      normB += vecB[i] * vecB[i];
    }
    const denom = Math.sqrt(normA) * Math.sqrt(normB);
    return denom === 0 ? 0 : dotProduct / denom;
  }

  // Load from disk
  load() {
    try {
      if (fs.existsSync(this.storagePath)) {
        const raw = fs.readFileSync(this.storagePath, 'utf-8');
        this.items = JSON.parse(raw);
      }
    } catch (e) {
      this.items = [];
    }
  }

  // Persist to disk
  save() {
    try {
      const dir = path.dirname(this.storagePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(this.storagePath, JSON.stringify(this.items, null, 2));
    } catch (e) {
      console.error('Failed to save vector store to disk:', e);
    }
  }

  /**
   * Add vectors and document chunks to the store (ChromaDB signature)
   */
  add({ ids, embeddings, metadatas, documents }) {
    for (let i = 0; i < ids.length; i++) {
      // Remove existing if duplicate ID
      this.items = this.items.filter(item => item.id !== ids[i]);

      this.items.push({
        id: ids[i],
        embedding: embeddings[i],
        metadata: metadatas ? metadatas[i] : {},
        document: documents[i]
      });
    }
    this.save();
    return { count: this.items.length };
  }

  /**
   * Search Top-K most semantically similar documents
   */
  query({ queryEmbedding, nResults = 5 }) {
    if (this.items.length === 0) {
      return { documents: [], metadatas: [], distances: [] };
    }

    const scored = this.items.map(item => {
      const similarity = this.cosineSimilarity(queryEmbedding, item.embedding);
      return {
        id: item.id,
        document: item.document,
        metadata: item.metadata,
        similarity: similarity,
        distance: 1 - similarity // Chroma distance format
      };
    });

    // Sort descending by highest similarity
    scored.sort((a, b) => b.similarity - a.similarity);

    const top = scored.slice(0, nResults);

    // Document Header Anchor: In resumes and reports, chunk #1 has the candidate name / title.
    // Ensure Chunk #1 is included so identity/metadata questions never fail.
    const uniqueFiles = [...new Set(this.items.map(it => it.metadata?.filename).filter(Boolean))];
    for (const file of uniqueFiles) {
      const hasHeader = top.some(t => t.metadata?.filename === file && t.metadata?.chunkIndex === 1);
      if (!hasHeader) {
        const headerItem = scored.find(s => s.metadata?.filename === file && s.metadata?.chunkIndex === 1);
        if (headerItem) {
          top.push(headerItem);
        }
      }
    }

    return {
      documents: top.map(t => t.document),
      metadatas: top.map(t => t.metadata),
      similarities: top.map(t => t.similarity),
      distances: top.map(t => t.distance)
    };
  }

  // Get all indexed documents list
  getAll() {
    return this.items.map(item => ({
      id: item.id,
      metadata: item.metadata,
      snippet: item.document.slice(0, 100) + '...'
    }));
  }

  // Clear all vectors
  reset() {
    this.items = [];
    this.save();
  }
}

export const defaultVectorStore = new VectorStore();
