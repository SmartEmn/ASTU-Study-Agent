# ASTU Study Agent

An AI-powered study assistant designed to help students understand lecture materials, ask academic questions, retrieve information from PDF lecture notes, and track their learning progress.

The project combines **Google Gemini AI, Retrieval-Augmented Generation (RAG), LlamaIndex, Flask, and React.js** to create an interactive learning experience.

## Features

- **AI Study Assistant:** Ask academic questions and receive explanations from Gemini.
- **Lecture Note Search (RAG):** Search uploaded PDF lecture materials using semantic retrieval.
- **Learning Progress Tracking:** Retrieve and save topics studied, completed topics, and current learning goals.
- **Lecture Library:** View and open PDF lecture materials.
- **Conversation History:** Keep recent conversations in browser storage.
- **Learning Dashboard:** View personal learning progress.
- **AI Agent Tools:** Use tools for lecture search, progress retrieval, and progress storage.
- **Markdown Responses:** Display formatted answers and code examples.
- **Interactive Interface:** React-based chat interface with a collapsible sidebar.

## Technologies Used

### AI and Backend
- Python 3.13
- Flask
- Flask-CORS
- Google Gemini API (`google-genai`)
- LlamaIndex
- Hugging Face Embeddings
- BAAI/bge-small-en-v1.5
- PyMuPDF
- python-dotenv

### Frontend
- React.js
- Vite
- JavaScript
- CSS
- React Markdown

### Development Tools
- Visual Studio Code
- Git
- GitHub
- PowerShell

## Project Structure

```text
ASTU Study Agent/
│
├── backend/
│   ├── app.py
│   ├── study_agent.py
│   ├── knowledge_base.py
│   ├── progress.json
│   ├── requirements.txt
│   ├── .env
│   │
│   ├── data/
│   │   └── Chapter -2 (6).pdf
│   │
│   └── tools/
│       ├── search_tool.py
│       └── memory_tool.py
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   └── App.css
│   ├── package.json
│   └── index.html
│
├── .gitignore
└── README.md
```

## How the AI Agent Works

The ASTU Study Agent follows an agent-based workflow:

1. **Understand:** Analyze the student's question.
2. **Decide:** Determine whether a tool is needed.
3. **Act:** Use the appropriate tool.
4. **Observe:** Read the tool's result.
5. **Respond:** Provide an answer to the student.

### Available Agent Tools

| Tool | Purpose |
|---|---|
| `search_notes` | Search relevant lecture content |
| `get_progress` | Retrieve student learning progress |
| `save_progress` | Save studied and completed topics |

## Installation and Setup

### Requirements

- Python 3.13 or compatible Python version
- Node.js and npm
- Git
- Google Gemini API key

### 1. Clone the Repository

```powershell
git clone YOUR_GITHUB_REPOSITORY_URL
cd "ASTU Study Agent"
```

### 2. Backend Setup

Open PowerShell:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

Install dependencies:

```powershell
python -m pip install -r requirements.txt
```

Create a `.env` file inside the backend folder and add:

```env
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
```

Never upload your real API key to GitHub.

### 3. Start the Backend

From the backend directory:

```powershell
python app.py
```

Backend address:

`http://127.0.0.1:5000`

### 4. Frontend Setup

Open a second PowerShell terminal:

```powershell
cd "C:\Users\MOON\ASTU Study Agent\frontend"
npm.cmd install
```

Start the frontend:

```powershell
npm.cmd run dev
```

Frontend address:

`http://localhost:5173/`

Keep both terminals running while using the application.

## Backend API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Backend health/welcome response |
| POST | `/ask` | Send a question to the AI agent |
| GET | `/progress` | Retrieve learning progress |
| GET | `/lectures` | List available PDF lectures |
| GET | `/lectures/<filename>` | Open a lecture PDF |

## Important Notes

- Place lecture PDF files inside `backend/data/`.
- Configure your Gemini API key in `backend/.env`.
- The `.env` file must remain private.
- The first lecture search may take longer because the knowledge base and embedding model need to load.
- Conversation history is stored in browser local storage.
- Learning progress is stored in `backend/progress.json`.

## Future Improvements

- Support multiple students and separate learning profiles.
- Improve agent tool validation and error handling.
- Add more lecture documents.
- Improve learning analytics and progress visualization.
- Add user authentication.
- Deploy the application online.

## Project Purpose

The ASTU Study Agent project aims to make academic learning easier by combining AI reasoning, lecture-note retrieval, and learning progress tracking in one study platform.

**Developed as part of the ASTU Excellence Club AI Bootcamp project.**