import 'dotenv/config';
import express from 'express';
import { streamChatInteraction, detectObjectsFromImage, planRobotActions, AVAILABLE_MODELS } from './services/aiService.js';
import { indexPdfDocument, answerQuestionWithRag } from './services/ragService.js';
import { defaultVectorStore } from './services/vectorStore.js';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '20mb' }));

// Request logger middleware
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

app.use(express.static('public'));

// Endpoint to list top available Gemini models
app.get('/api/models', (req, res) => {
  res.json({ models: AVAILABLE_MODELS });
});

// --- RAG (Retrieval-Augmented Generation) Endpoints ---

// 1. Upload & Index PDF
app.post('/api/rag/upload', async (req, res) => {
  try {
    const { filename, base64Data } = req.body;
    if (!filename || !base64Data) {
      return res.status(400).json({ error: 'Filename and base64Data are required' });
    }

    const result = await indexPdfDocument({ filename, base64Data });
    res.json({ success: true, ...result });
  } catch (error) {
    console.error('RAG indexing error:', error);
    res.status(500).json({ error: error.message || 'Failed to process and index PDF' });
  }
});

// 2. Query Knowledge Base
app.post('/api/rag/query', async (req, res) => {
  try {
    const { query, topK = 3 } = req.body;
    if (!query) {
      return res.status(400).json({ error: 'Query is required' });
    }

    const result = await answerQuestionWithRag({ query, topK });
    res.json(result);
  } catch (error) {
    console.error('RAG query error:', error);
    res.status(500).json({ error: error.message || 'Failed to query RAG' });
  }
});

// 3. List Indexed Documents
app.get('/api/rag/documents', (req, res) => {
  const items = defaultVectorStore.getAll();
  // Aggregate by filename
  const docsMap = {};
  items.forEach(item => {
    const fn = item.metadata.filename || 'Unknown Document';
    if (!docsMap[fn]) {
      docsMap[fn] = {
        filename: fn,
        chunks: 0,
        totalPages: item.metadata.totalPages || 1
      };
    }
    docsMap[fn].chunks++;
  });

  res.json({
    totalChunks: items.length,
    documents: Object.values(docsMap)
  });
});

// 4. Reset Vector Store
app.post('/api/rag/reset', (req, res) => {
  defaultVectorStore.reset();
  res.json({ success: true, message: 'Vector database cleared.' });
});

// Robotic Arm Agent Planner Endpoint
app.post('/api/robot/plan', async (req, res) => {
  try {
    const { command, sceneObjects } = req.body;
    if (!command) {
      return res.status(400).json({ error: 'Command is required' });
    }

    const plan = await planRobotActions({ command, sceneObjects });
    res.json(plan);
  } catch (error) {
    console.error('Robot planner error:', error);
    res.status(500).json({ error: error.message || 'Robot planning failed' });
  }
});

// Object / Product Detection Endpoint (Gemini Robotics ER 2 Vision)
app.post('/api/detect-objects', async (req, res) => {
  try {
    const { image } = req.body;
    if (!image || !image.data) {
      return res.status(400).json({ error: 'Image data is required' });
    }

    const detections = await detectObjectsFromImage({
      imageBase64: image.data,
      mimeType: image.mimeType || 'image/jpeg'
    });

    res.json({ detections });
  } catch (error) {
    console.error('Detection error:', error);
    res.status(500).json({ error: error.message || 'Detection failed' });
  }
});

// Chat endpoint (Clean & Modular)
app.post('/api/chat', async (req, res) => {
  try {
    const { message, previousInteractionId, image, model } = req.body;

    if (!message && !image) {
      return res.status(400).json({ error: 'Message or image is required' });
    }

    // Set headers for Server-Sent Events (SSE)
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    // Call modular AI service with user-selected model
    const stream = await streamChatInteraction({
      message,
      image,
      previousInteractionId,
      ...(model ? { model } : {})
    });

    let currentInteractionId = previousInteractionId;

    for await (const event of stream) {
      if (event.event_type === 'interaction.created' && event.interaction?.id) {
        currentInteractionId = event.interaction.id;
      }
      if (event.event_type === 'step.delta' && event.delta?.text) {
        res.write(`data: ${JSON.stringify({ text: event.delta.text })}\n\n`);
      }
      if (event.event_type === 'interaction.completed' && event.interaction?.id) {
        currentInteractionId = event.interaction.id;
      }
    }

    // Send final completion event with interactionId
    res.write(`data: ${JSON.stringify({ done: true, interactionId: currentInteractionId })}\n\n`);
    res.end();
  } catch (error) {
    console.error('Chat error:', error);
    if (!res.headersSent) {
      res.status(500).json({ error: error.message || 'Internal server error' });
    } else {
      res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
      res.end();
    }
  }
});

// General health check
app.get('/health', (req, res) => {
  const memory = process.memoryUsage();
  res.status(200).json({
    status: 'UP',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    nodeVersion: process.version,
    memory: {
      rss: `${Math.round(memory.rss / 1024 / 1024)} MB`,
      heapUsed: `${Math.round(memory.heapUsed / 1024 / 1024)} MB`,
      heapTotal: `${Math.round(memory.heapTotal / 1024 / 1024)} MB`
    }
  });
});

// Start the server
const server = app.listen(PORT, () => {
  console.log(`🚀 Health server is running on http://localhost:${PORT}`);
  console.log(`👉 Health check URL: http://localhost:${PORT}/health`);
});

// Graceful shutdown handling
const shutdown = (signal) => {
  console.log(`\nReceived ${signal}. Shutting down gracefully...`);
  server.close(() => {
    console.log('Server closed successfully.');
    process.exit(0);
  });
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
