import React, { useState, useRef, useEffect, useCallback } from 'react';
import axios from 'axios';
import './Chatbot.css';

const BotIcon = () => <span className="chat-icon bot">🤖</span>;
const UserIcon = () => <span className="chat-icon user">🧑</span>;

const Chatbot = ({ isVisible, onClose }) => {
  const [messages, setMessages] = useState([
    { sender: 'bot', text: 'Hello! How can I help you stay safe today?' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  // ✅ State for chatbot size
  const [size, setSize] = useState({ width: 350, height: 500 });
  const messagesEndRef = useRef(null);
  // ✅ Refs for resizing logic
  const chatContainerRef = useRef(null);
  const isResizing = useRef(false);
  const startCoords = useRef({ x: 0, y: 0 });
  const startSize = useRef({ width: 0, height: 0 });

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };
  useEffect(scrollToBottom, [messages]);

  const handleSend = async () => {
    const userMessage = input.trim();
    if (!userMessage) return;
    setMessages(prev => [...prev, { sender: 'user', text: userMessage }]);
    setInput('');
    setIsLoading(true);
    try {
      const { data } = await axios.post('http://localhost:5000/api/ai/chat', { message: userMessage });
      setMessages(prev => [...prev, { sender: 'bot', text: data.reply }]);
    } catch (error) {
      console.error("Chatbot error:", error);
      setMessages(prev => [...prev, { sender: 'bot', text: 'Sorry, I encountered an error. Please try again.' }]);
    } finally {
      setIsLoading(false);
    }
  };

  // --- ✅ Resizing Logic ---
  const handleResizeMouseDown = (e) => {
    isResizing.current = true;
    startCoords.current = { x: e.clientX, y: e.clientY };
    startSize.current = { width: size.width, height: size.height };
    e.preventDefault();
    window.addEventListener('mousemove', handleResizeMouseMove);
    window.addEventListener('mouseup', handleResizeMouseUp);
  };

  const handleResizeMouseMove = useCallback((e) => {
    if (!isResizing.current) return;
    const dx = e.clientX - startCoords.current.x;
    const dy = e.clientY - startCoords.current.y;
    let newWidth = startSize.current.width + dx;
    let newHeight = startSize.current.height + dy;
    if (newWidth < 280) newWidth = 280; // Min width
    if (newHeight < 350) newHeight = 350; // Min height
    setSize({ width: newWidth, height: newHeight });
  }, []); // Use refs, no dependency needed for size here

  const handleResizeMouseUp = useCallback(() => {
    if (isResizing.current) {
      isResizing.current = false;
      window.removeEventListener('mousemove', handleResizeMouseMove);
      window.removeEventListener('mouseup', handleResizeMouseUp);
    }
  }, [handleResizeMouseMove]); // Include handleResizeMouseMove

  // Cleanup listeners
  useEffect(() => {
    return () => {
      window.removeEventListener('mousemove', handleResizeMouseMove);
      window.removeEventListener('mouseup', handleResizeMouseUp);
    };
  }, [handleResizeMouseMove, handleResizeMouseUp]);
  // --- End Resizing Logic ---

  if (!isVisible) return null;

  return (
    // Apply dynamic size and add ref
    <div
      ref={chatContainerRef}
      className="chatbot-container"
      style={{ width: `${size.width}px`, height: `${size.height}px` }}
    >
      <div className="chatbot-header">
        <h3>Roamly AI Assistant</h3>
        <button onClick={onClose} className="close-button">&times;</button>
      </div>
      <div className="chatbot-messages">
        {messages.map((msg, index) => (
          <div key={index} className={`message ${msg.sender}`}>
            {msg.sender === 'bot' ? <BotIcon /> : <UserIcon />}
            <div className="message-text">{msg.text}</div>
          </div>
        ))}
        {isLoading && (
          <div className="message bot typing-indicator">
            <BotIcon />
            <div className="message-text"><i>typing...</i></div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      <div className="chatbot-input">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about safety..."
          onKeyPress={(e) => e.key === 'Enter' && handleSend()}
          disabled={isLoading}
        />
        <button onClick={handleSend} disabled={isLoading || !input.trim()}>Send</button>
      </div>
      {/* ✅ Add the draggable resize handle */}
      <div
        className="resize-handle"
        onMouseDown={handleResizeMouseDown}
      >
        <svg width="12" height="12" viewBox="0 0 10 10" fill="var(--text-secondary)">
           <path d="M0 10 L10 0 V10 H0 Z" />
           <path d="M4 10 L10 4 V10 H4 Z" />
        </svg>
      </div>
    </div>
  );
};

export default Chatbot;