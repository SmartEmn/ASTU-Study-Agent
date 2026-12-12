
import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import "./App.css";

function App() {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [conversations, setConversations] = useState(() => {
  const savedConversations = localStorage.getItem("astu_conversations");
  return savedConversations ? JSON.parse(savedConversations) : [];
});

const [activeConversationId, setActiveConversationId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activePage, setActivePage] = useState("chat");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [progress, setProgress] = useState(null);
const [progressLoading, setProgressLoading] = useState(false);
const [progressError, setProgressError] = useState("");
const [lectures, setLectures] = useState([]);
const [lecturesLoading, setLecturesLoading] = useState(false);
const [lecturesError, setLecturesError] = useState("");
// Save conversations in browser storage
useEffect(() => {
  localStorage.setItem(
    "astu_conversations",
    JSON.stringify(conversations)
  );
}, [conversations]);

// Load student progress
useEffect(() => {
  async function loadProgress() {
    setProgressLoading(true);

    try {
      const response = await fetch("http://127.0.0.1:5000/progress");
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not load progress.");
      }

      setProgress(data);
    } catch (error) {
      setProgressError(error.message);
    } finally {
      setProgressLoading(false);
    }
  }

  loadProgress();
}, []);
useEffect(() => {
  async function loadLectures() {
    setLecturesLoading(true);

    try {
      const response = await fetch("http://127.0.0.1:5000/lectures");
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not load lectures.");
      }

      setLectures(data.lectures);
    } catch (error) {
      setLecturesError(error.message);
    } finally {
      setLecturesLoading(false);
    }
  }

  loadLectures();
}, []);
  async function handleSend() {
    if (!question.trim() || loading) return;

    const studentQuestion = question.trim();

    setMessages((previous) => [
      ...previous,
      { role: "student", text: studentQuestion }
    ]);

    setQuestion("");
    setLoading(true);

    try {
      const response = await fetch("http://127.0.0.1:5000/ask", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ question: studentQuestion })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Something went wrong.");
      }

      const updatedMessages = [
  ...messages,
  { role: "student", text: studentQuestion },
  { role: "agent", text: data.answer }
];

setMessages(updatedMessages);
saveConversation(updatedMessages);

    } catch (error) {
      setMessages((previous) => [
        ...previous,
        { role: "agent", text: "Error: " + error.message }
      ]);
    } finally {
      setLoading(false);
    }
  }
function saveConversation(updatedMessages) {
  if (updatedMessages.length === 0) return;

  const firstQuestion = updatedMessages.find(
    (message) => message.role === "student"
  );

  if (!firstQuestion) return;

  setConversations((previous) => {
    if (activeConversationId) {
      return previous.map((conversation) =>
        conversation.id === activeConversationId
          ? {
              ...conversation,
              messages: updatedMessages,
              updatedAt: new Date().toISOString()
            }
          : conversation
      );
    }

    const newConversation = {
      id: Date.now(),
      title: firstQuestion.text.slice(0, 40),
      messages: updatedMessages,
      updatedAt: new Date().toISOString()
    };

    setActiveConversationId(newConversation.id);

    return [newConversation, ...previous];
  });
}
  function startNewChat() {
    setMessages([]);
    setActiveConversationId(null);
    setQuestion("");
    setActivePage("chat");
  }

  return (
    <div className={`dashboard-layout ${sidebarOpen ? "sidebar-open" : "sidebar-closed"}`}>

      <aside className={`sidebar ${sidebarOpen ? "visible" : "hidden"}`}>
        <h2 className="sidebar-title">ASTU Study Agent</h2>

        <button className="sidebar-button" onClick={startNewChat}>
          + New Chat
        </button>

        <button
          className="sidebar-button"
          onClick={() => setActivePage("dashboard")}
        >
          ▦ Learning Dashboard
        </button>

        <button
          className="sidebar-button"
          onClick={() => setActivePage("library")}
        >
          ▤ Lecture Library
        </button>

        <button
          className="sidebar-button"
          onClick={() => setActivePage("tools")}
        >
          ⚙ AI Agent Tools
        </button>

      <div className="sidebar-section">
  <h3>Recent Conversations</h3>

  {conversations.length > 0 ? (
    conversations.map((conversation) => (
      <button
        className="recent-item"
        key={conversation.id}
        onClick={() => {
          setMessages(conversation.messages);
          setActiveConversationId(conversation.id);
          setActivePage("chat");
        }}
      >
        {conversation.title}
      </button>
    ))
  ) : (
    <p className="sidebar-muted">No recent conversations</p>
  )}
</div>

        <div className="student-profile">
          <div className="profile-avatar">S</div>
          <div>
            <strong>Student</strong>
            <p>ASTU Study Account</p>
          </div>
        </div>
      </aside>

      <main className="main-workspace">
        <button
  className="sidebar-toggle"
  onClick={() => setSidebarOpen(!sidebarOpen)}
  title={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
>
  ☰
</button>

        {activePage === "chat" && (
          <>
            <header className="workspace-header">
              <h1>ASTU Study Agent</h1>
              <p>Your AI-powered study assistant</p>
            </header>

            <div className="memory-bar">
              <span>Student Learning Memory</span>
              <span>Long-term memory enabled</span>
            </div>

            <div className="chat-area">
              {messages.length === 0 && (
                <div className="welcome">
                  <h2>Welcome to ASTU Study Agent!</h2>
                  <p>What would you like to learn today?</p>
                </div>
              )}

              {messages.map((message, index) => (
                <div
  className={`message ${message.role === "student" ? "student-message" : "agent-message"}`}
  key={index}
>
                  <strong>
                    {message.role === "student"
                      ? "You:"
                      : "ASTU Study Agent:"}
                  </strong>
                 {message.role === "agent" ? (
  <ReactMarkdown>{message.text}</ReactMarkdown>
) : (
  <p>{message.text}</p>
)}
                </div>
              ))}

              {loading && <p>ASTU Study Agent is thinking...</p>}
            </div>

            <div className="input-area">
              <input
                type="text"
                placeholder="Ask your study question..."
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") handleSend();
                }}
              />

              <button onClick={handleSend} disabled={loading}>
                {loading ? "Thinking..." : "Send"}
              </button>
            </div>
          </>
        )}

        {activePage === "dashboard" && (
  <section className="page-content">
    <h1>Learning Dashboard</h1>
    <p>Your academic learning overview.</p>

    {progressLoading && <p>Loading student progress...</p>}

    {progressError && <p>Error: {progressError}</p>}

    {progress && (
      <>
        <div className="progress-cards">
          <div className="progress-card">
            <h3>Topics Studied</h3>
            <h2>{progress.topics_studied?.length || 0}</h2>
          </div>

          <div className="progress-card">
            <h3>Completed Topics</h3>
            <h2>{progress.completed_topics?.length || 0}</h2>
          </div>
        </div>

        <div className="progress-card">
          <h3>Current Learning Goal</h3>
          <p>{progress.current_learning_goal || "No goal set yet."}</p>
        </div>

        <div className="progress-card">
          <h3>Last Studied</h3>
          <p>{progress.last_studied || "Not available"}</p>
        </div>

        <div className="progress-card">
          <h3>Topics Studied</h3>
          <ul>
            {progress.topics_studied?.map((topic, index) => (
              <li key={index}>{topic}</li>
            ))}
          </ul>
        </div>
      </>
    )}
  </section>
)}

        {activePage === "library" && (
  <section className="page-content">
    <h1>Lecture Library</h1>
    <p>Your university lecture materials.</p>

    {lecturesLoading && <p>Loading lecture files...</p>}

    {lecturesError && <p>Error: {lecturesError}</p>}

    {!lecturesLoading && !lecturesError && lectures.length === 0 && (
      <p>No lecture PDFs found.</p>
    )}

    <div className="lecture-list">
      {lectures.map((lecture, index) => (
        <a
  className="lecture-card"
  key={index}
  href={`http://127.0.0.1:5000/lectures/${encodeURIComponent(lecture.name)}`}
  target="_blank"
  rel="noopener noreferrer"
>
          <div className="lecture-icon">📄</div>

          <div className="lecture-info">
            <h3>{lecture.name}</h3>
            <p>{lecture.size} MB</p>
          </div>
        </a>
      ))}
    </div>
  </section>
)}

       {activePage === "tools" && (
  <section className="page-content">
    <h1>AI Agent Tools</h1>
    <p>Tools available to your ASTU Study Agent.</p>

    <div className="tool-list">

      <div className="tool-card">
        <div className="tool-icon">📚</div>
        <div>
          <h3>Lecture Note Search</h3>
          <p>Retrieves relevant information from university lecture PDFs using RAG.</p>
          <span className="tool-status">Connected</span>
        </div>
      </div>

      <div className="tool-card">
        <div className="tool-icon">🧠</div>
        <div>
          <h3>Learning Progress Retrieval</h3>
          <p>Retrieves saved student learning progress and completed topics.</p>
          <span className="tool-status">Connected</span>
        </div>
      </div>

      <div className="tool-card">
        <div className="tool-icon">💾</div>
        <div>
          <h3>Learning Progress Storage</h3>
          <p>Saves studied topics, completed topics, and current learning goals.</p>
          <span className="tool-status">Connected</span>
        </div>
      </div>

      <div className="tool-card">
        <div className="tool-icon">🤖</div>
        <div>
          <h3>Gemini AI Reasoning</h3>
          <p>Understands student requests, reasons about tasks, and decides which tools to use.</p>
          <span className="tool-status">Connected</span>
        </div>
      </div>

    </div>
  </section>
)}

      </main>
    </div>
  );
}

export default App;
