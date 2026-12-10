import { useState } from "react";
import { Bot, Send } from "lucide-react";
import { askAssistant } from "../services/api";

const QUICK_PROMPTS = [
  "How should I clean the missing values?",
  "Should I remove the detected outliers?",
  "Give me Pandas code to fix these issues.",
];

export default function AiAssistant({ analysis }) {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: `Hi! Ask me anything about "${analysis.file.filename}" — how to fix missing values, handle outliers, or clean it in Pandas.`,
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const sendQuestion = async (questionText) => {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    setMessages((prev) => [...prev, { role: "user", text: trimmed }]);
    setInput("");
    setLoading(true);

    try {
      // Send only bounded summary metrics (never raw preview rows)
      const summary = {
        file: analysis.file,
        quality_score: analysis.quality_score,
        profile: analysis.profile,
        quality: analysis.quality,
      };
      const res = await askAssistant(trimmed, summary);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: res.reply, provider: res.provider },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: `Error: ${err.message}` },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="panel ai-panel">
      <div className="drift-header">
        <h3>
          <Bot size={18} className="inline-icon" /> AI Data Assistant
        </h3>
        <span className="muted" style={{ fontSize: "0.8rem" }}>
          Summary-only (raw rows stay private)
        </span>
      </div>

      <div className="quick-chips">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            className="chip-btn"
            onClick={() => sendQuestion(prompt)}
            disabled={loading}
          >
            {prompt}
          </button>
        ))}
      </div>

      <div className="chat-thread">
        {messages.map((msg, idx) => (
          <div key={idx} className={`chat-bubble chat-${msg.role}`}>
            <p>{msg.text}</p>
            {msg.provider && <span className="chat-meta">via {msg.provider}</span>}
          </div>
        ))}
      </div>

      <form
        className="chat-form"
        onSubmit={(e) => {
          e.preventDefault();
          sendQuestion(input);
        }}
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about missing values, outliers, or Pandas cleanup..."
          disabled={loading}
        />
        <button className="btn-primary" type="submit" disabled={loading || !input.trim()}>
          <Send size={15} /> {loading ? "Thinking..." : "Ask"}
        </button>
      </form>
    </div>
  );
}

