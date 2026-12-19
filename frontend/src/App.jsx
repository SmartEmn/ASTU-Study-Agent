
import { useEffect, useRef, useState } from "react";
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
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [progress, setProgress] = useState(null);
  const [progressLoading, setProgressLoading] = useState(false);
  const [progressError, setProgressError] = useState("");

  const [lectures, setLectures] = useState([]);
  const [lecturesLoading, setLecturesLoading] = useState(false);
  const [lecturesError, setLecturesError] = useState("");

  // New attachment and voice states
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState("");
  // Image upload states
const [selectedImage, setSelectedImage] = useState(null);
const [imagePreview, setImagePreview] = useState("");

const imageInputRef = useRef(null);
  const [listening, setListening] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);

  const fileInputRef = useRef(null);
  const recognitionRef = useRef(null);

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
        const response = await fetch("/api/progress");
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

  // Load lecture files
  async function loadLectures() {
    setLecturesLoading(true);

    try {
      const response = await fetch("/api/lectures");
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not load lectures.");
      }

      setLectures(data.lectures);
      setLecturesError("");
    } catch (error) {
      setLecturesError(error.message);
    } finally {
      setLecturesLoading(false);
    }
  }

  useEffect(() => {
    loadLectures();
  }, []);

  // Read an AI response aloud
  function speakText(text) {
    if (!("speechSynthesis" in window)) {
      setUploadStatus("Voice output is not supported by this browser.");
      return;
    }

    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = "en-US";
    speech.rate = 1;
    speech.pitch = 1;

    window.speechSynthesis.speak(speech);
  }

  // Stop voice when the component is removed
  useEffect(() => {
    return () => {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }

      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  // Microphone: convert spoken question into text
  function handleVoiceInput() {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert(
        "Speech recognition is not supported. Please use Google Chrome or Microsoft Edge."
      );
      return;
    }

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const recognition = new SpeechRecognition();

    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => {
      setListening(true);
    };

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setQuestion((previous) =>
        previous ? previous + " " + transcript : transcript
      );
    };

    recognition.onerror = (event) => {
      console.error("Speech recognition error:", event.error);
      setListening(false);
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
  }

  // Upload PDF lecture files
  async function handleFileUpload(event) {
    const files = Array.from(event.target.files || []);

    if (files.length === 0) return;

    setUploading(true);
    setUploadStatus("");

    let successfulUploads = 0;
    const failedUploads = [];

    try {
      for (const file of files) {
        if (!file.name.toLowerCase().endsWith(".pdf")) {
          failedUploads.push(`${file.name}: Only PDF files are supported.`);
          continue;
        }

        const formData = new FormData();
        formData.append("file", file);

        try {
          const response = await fetch("/api/upload", {
            method: "POST",
            body: formData,
          });

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.error || "Upload failed.");
          }

          successfulUploads++;
        } catch (error) {
          failedUploads.push(`${file.name}: ${error.message}`);
        }
      }

      await loadLectures();

      if (successfulUploads > 0) {
        setUploadStatus(
          `Successfully uploaded ${successfulUploads} PDF file(s). Your lecture library has been updated.`
        );
      }

      if (failedUploads.length > 0) {
        setUploadStatus((previous) =>
          (previous ? previous + " " : "") +
          "Some uploads failed: " +
          failedUploads.join(" | ")
        );
      }
    } finally {
      setUploading(false);

      // Allow selecting the same file again
      event.target.value = "";
    }
  }
  // Select an image for AI analysis
  const handleImageChange = (event) => {
    const file = event.target.files[0];

    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      alert("Please select a JPG, PNG, or WEBP image.");
      event.target.value = "";
      return;
    }

    setSelectedImage(file);
    setImagePreview(URL.createObjectURL(file));
  };
  // Send student question to the AI Agent
  async function handleSend() {
    if (!question.trim() || loading) return;

    const studentQuestion = question.trim();

    setMessages((previous) => [
      ...previous,
      { role: "student", text: studentQuestion },
    ]);

    setQuestion("");
    setLoading(true);

    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ question: studentQuestion }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Something went wrong.");
      }

      const updatedMessages = [
        ...messages,
        { role: "student", text: studentQuestion },
        { role: "agent", text: data.answer },
      ];

      setMessages(updatedMessages);
      saveConversation(updatedMessages);

      // Speak the answer if voice output is enabled
      if (voiceEnabled && data.answer) {
        speakText(data.answer);
      }
    } catch (error) {
      setMessages((previous) => [
        ...previous,
        { role: "agent", text: "Error: " + error.message },
      ]);
    } finally {
      setLoading(false);
    }
  }
// Save conversation reliably
function saveConversation(updatedMessages) {
  if (updatedMessages.length === 0) return;

  const firstQuestion = updatedMessages.find(
    (message) => message.role === "student"
  );

  if (!firstQuestion) return;

  const conversationId = activeConversationId || Date.now();

  const updatedConversation = {
    id: conversationId,
    title: firstQuestion.text.slice(0, 40),
    messages: updatedMessages,
    updatedAt: new Date().toISOString(),
  };

  // Set the active conversation ID
  setActiveConversationId(conversationId);

  // Save or update conversation history
  setConversations((previous) => {
    const alreadyExists = previous.some(
      (conversation) => conversation.id === conversationId
    );

    if (alreadyExists) {
      return [
        updatedConversation,
        ...previous.filter(
          (conversation) => conversation.id !== conversationId
        ),
      ];
    }

    return [updatedConversation, ...previous];
  });
}
// Delete one conversation from history
function deleteConversation(conversationId) {
  const conversation = conversations.find(
    (item) => item.id === conversationId
  );

  if (!conversation) return;

  const confirmed = window.confirm(
    `Are you sure you want to delete "${conversation.title}"?`
  );

  if (!confirmed) return;

  setConversations((previous) =>
    previous.filter((item) => item.id !== conversationId)
  );

  // Clear the chat if the deleted conversation is currently open
  if (activeConversationId === conversationId) {
    setMessages([]);
    setActiveConversationId(null);
    setQuestion("");
  }
}
  function startNewChat() {
    setMessages([]);
    setActiveConversationId(null);
    setQuestion("");
    setActivePage("chat");

    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }

  return (
    <div
      className={`dashboard-layout ${
        sidebarOpen ? "sidebar-open" : "sidebar-closed"
      }`}
    >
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
    <div className="recent-conversation-list">
      {conversations.map((conversation) => (
        <div
          className="recent-conversation-row"
          key={conversation.id}
        >
          <button
            className="recent-item"
            onClick={() => {
              setMessages(conversation.messages);
              setActiveConversationId(conversation.id);
              setActivePage("chat");
            }}
            title={conversation.title}
          >
            {conversation.title}
          </button>

          <button
            className="recent-delete-button"
            onClick={() => deleteConversation(conversation.id)}
            title="Delete conversation"
            aria-label={`Delete ${conversation.title}`}
          >
            ×
          </button>
        </div>
      ))}
    </div>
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

            <div className="chat-area">
              {messages.length === 0 && (
                <div className="welcome">
                  <h2>Welcome to ASTU Study Agent!</h2>
                  <p>What would you like to learn today?</p>
                </div>
              )}

              {messages.map((message, index) => (
                <div
                  className={`message ${
                    message.role === "student"
                      ? "student-message"
                      : "agent-message"
                  }`}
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

            {/* Upload status */}
            {uploadStatus && (
              <div className="upload-status">
                {uploadStatus}
              </div>
            )}

            {/* Hidden PDF file picker */}
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              multiple
              style={{ display: "none" }}
              onChange={handleFileUpload}
            />
{/* Hidden image file picker */}
<input
  ref={imageInputRef}
  type="file"
  accept="image/jpeg,image/png,image/webp"
  style={{ display: "none" }}
  onChange={handleImageChange}
/>
{imagePreview && (
  <div className="image-preview-container">
    <img
      src={imagePreview}
      alt="Selected image preview"
      className="image-preview"
    />

    <button
      type="button"
      onClick={() => {
        setSelectedImage(null);
        setImagePreview("");
        if (imageInputRef.current) {
          imageInputRef.current.value = "";
        }
      }}
      title="Remove image"
    >
      ×
    </button>
  </div>
)}
            {/* Updated chat composer */}
            <div className="input-area">
              <button
                type="button"
                className="attach-button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                title="Attach PDF lecture files"
              >
                {uploading ? "..." : "+"}
              </button>
              <button
  type="button"
  className="attach-image-button"
  onClick={() => imageInputRef.current?.click()}
  title="Attach an image for AI analysis"
>
  🖼️
</button>

              <input
                type="text"
                placeholder="Ask your study question..."
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") handleSend();
                }}
              />

              <button
                type="button"
                className={`mic-button ${listening ? "listening" : ""}`}
                onClick={handleVoiceInput}
                title={listening ? "Stop listening" : "Speak your question"}
              >
                {listening ? "⏹" : "🎙"}
              </button>

              <button
                type="button"
                className={`voice-toggle-button ${
                  voiceEnabled ? "voice-active" : ""
                }`}
                onClick={() => {
                  setVoiceEnabled((previous) => {
                    if (previous && "speechSynthesis" in window) {
                      window.speechSynthesis.cancel();
                    }
                    return !previous;
                  });
                }}
                title={
                  voiceEnabled
                    ? "Turn off spoken answers"
                    : "Turn on spoken answers"
                }
              >
                {voiceEnabled ? "🔊" : "🔇"}
              </button>

              <button onClick={handleSend} disabled={loading}>
                {loading ? "Thinking..." : "Send"}
              </button>
            </div>

            <p className="voice-help">
              + Attach PDFs · 🎙 Speak your question · 🔊 Enable spoken answers
            </p>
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
                  <p>
                    {progress.current_learning_goal || "No goal set yet."}
                  </p>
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

            {!lecturesLoading &&
              !lecturesError &&
              lectures.length === 0 && <p>No lecture PDFs found.</p>}

            <div className="lecture-list">
              {lectures.map((lecture, index) => (
                <a
                  className="lecture-card"
                  key={index}
                  href={`/api/lectures/${encodeURIComponent(
                    lecture.name
                  )}`}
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
                  <p>
                    Retrieves relevant information from university lecture
                    PDFs using RAG.
                  </p>
                  <span className="tool-status">Connected</span>
                </div>
              </div>

              <div className="tool-card">
                <div className="tool-icon">🧠</div>
                <div>
                  <h3>Learning Progress Retrieval</h3>
                  <p>
                    Retrieves saved student learning progress and completed
                    topics.
                  </p>
                  <span className="tool-status">Connected</span>
                </div>
              </div>

              <div className="tool-card">
                <div className="tool-icon">💾</div>
                <div>
                  <h3>Learning Progress Storage</h3>
                  <p>
                    Saves studied topics, completed topics, and current
                    learning goals.
                  </p>
                  <span className="tool-status">Connected</span>
                </div>
              </div>

              <div className="tool-card">
                <div className="tool-icon">🤖</div>
                <div>
                  <h3>Gemini AI Reasoning</h3>
                  <p>
                    Understands student requests, reasons about tasks, and
                    decides which tools to use.
                  </p>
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
