# ChatGIT

ChatGIT is a conversational code Q&A system. Given a GitHub repository URL, it builds a semantic index and answers natural language questions using retrieval-augmented generation with session memory and intent-aware retrieval.

---

## Requirements

- Python 3.12+
- Node.js 18+
- Git
- Groq API key

---

## Setup

### Backend

```bash
python3 -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

Create a `.env` file in the project root:

```bash
GROQ_API_KEY=your_groq_api_key_here
```

### Frontend

```bash
cd chatgit-react/frontend
npm install
```

---

## Running

**Terminal 1 — Backend:**
```bash
source venv/bin/activate
uvicorn api:app --reload --port 8000
```

**Terminal 2 — Frontend:**
```bash
cd chatgit-react/frontend
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Usage

1. Enter a public GitHub repository URL and click **Load Repository**.
2. Wait for indexing to complete (AST parsing, embedding, PageRank).
3. Ask questions in plain English in the chat panel.
4. Use the **Call Graph** tab to explore function dependencies.
5. Use the **Dashboard** tab to view PageRank and HITS scores.

---

## Configuration

| Variable | Default | Description |
|----------|---------|-------------|
| `GROQ_API_KEY` | — | Required. Groq API key. |
| `MODEL_NAME` | `llama-3.1-8b-instant` | Groq model name. |
| `EMBEDDING_MODEL` | `BAAI/bge-small-en-v1.5` | HuggingFace embedding model. |
| `WORKSPACE_PATH` | `~/Documents/github_repos` | Directory for cloned repositories. |
| `CHROMA_DIR` | `~/.chatgit_cache/chroma_db` | ChromaDB persistence path. |

---

## Supported Languages

Python, JavaScript, TypeScript, Java, Swift, C, C++

---

## Project Structure

```
chatgit/
├── api.py                    # Entry point (thin shim)
├── chatgit/
│   ├── api/app.py            # FastAPI application (~940 lines)
│   └── core/
│       ├── ast_parser.py     # Multi-language AST parsing
│       ├── chunker.py        # Token-aware chunking
│       ├── embeddings.py     # Embedding model wrapper
│       ├── reranker.py       # Cross-encoder reranker
│       ├── intent_classifier.py  # Query intent classification
│       ├── session_memory.py     # Multi-turn session memory
│       ├── git_analyzer.py       # Git volatility scoring
│       ├── snippets.py           # Line-number annotation
│       └── graph/
│           ├── dependency.py     # Call-graph analysis
│           └── pagerank.py       # PageRank / HITS
├── chatgit-react/frontend/   # React + Vite frontend
├── evaluation/               # Benchmark and evaluation scripts
├── data/convcodebench/       # Benchmark conversation datasets
└── results/                  # Evaluation output (JSON)
```

---

## Evaluation

Evaluation scripts expect benchmark repositories cloned locally. Set `CHATGIT_REPO_BASE` to their parent directory:

```bash
export CHATGIT_REPO_BASE=/path/to/bench_repos

# Main benchmark
python -m evaluation.run_convcodebench

# Full suite (retrieval + generation + latency)
python -m evaluation.run_benchmark

# Ablation study
python -m evaluation.ablation
```

See `CLAUDE.md` (not included in this repository) or the inline script docstrings for full evaluation documentation.

---

## Tech Stack

- **Backend**: FastAPI, ChromaDB, LangChain, Groq API
- **Embeddings**: BAAI/bge-small-en-v1.5 (HuggingFace)
- **Reranker**: cross-encoder/ms-marco-MiniLM-L-6-v2
- **LLM**: Llama 3.1-8B via Groq
- **Frontend**: React, Vite, vis-network
