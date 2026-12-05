# 🤖 AI Agents Studio — Multimodal Chat, RAG PDF Q&A, Vision & Robotics Planner

A modular **Node.js + Express + Google GenAI (`@google/genai`)** studio featuring real-time SSE streaming chat, in-memory vector search RAG for PDF documents, multimodal vision object detection, and a robotic arm action planner.

---

## ✨ Included Modules & Web UIs

| Interface / Feature | Path | Description |
|---|---|---|
| **AI Chat Studio** | `/` (`public/index.html`) | Streaming SSE multimodal chat (`text` + `image`) with multi-model selection (`POST /api/chat`) |
| **RAG Knowledge Base** | `/rag.html` | Upload PDFs (`pdf-parse`), semantic chunking, Gemini embeddings vector search & grounded Q&A (`/api/rag/*`) |
| **Object Detector** | `/detector.html` | Upload images for structured object/product detection using Gemini Vision (`POST /api/detect-objects`) |
| **Robotic Arm Planner** | `/robot.html` | Natural-language scene understanding & step-by-step robot action planner (`POST /api/robot/plan`) |

---

## 🔌 API Endpoints

- `GET /api/models` — Lists supported Gemini models
- `POST /api/chat` — Streaming Server-Sent Events (SSE) chat & multimodal interactions
- `POST /api/rag/upload` — Parse, chunk, embed, and index a Base64 PDF
- `POST /api/rag/query` — Retrieve top-K chunks and generate grounded answers
- `GET /api/rag/documents` — List indexed documents and chunk counts
- `POST /api/rag/reset` — Clear the in-memory vector store
- `POST /api/detect-objects` — Detect objects from an uploaded image
- `POST /api/robot/plan` — Plan robotic arm manipulation steps from command + scene objects
- `GET /health` — Server uptime & memory health check

---

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
```bash
cp .env.example .env
# Add your Gemini_API_KEY in .env
```

### 3. Start Server
```bash
npm start
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser.
