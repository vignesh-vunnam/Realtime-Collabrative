import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import './Editor.css';

const API_URL = 'http://localhost:3001/api';
const SOCKET_URL = 'http://localhost:3001';

function Editor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [document, setDocument] = useState(null);
  const [content, setContent] = useState('');
  const [username, setUsername] = useState('');
  const [activeUsers, setActiveUsers] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    // Ask for username
    const name = prompt('Enter your name:') || 'Anonymous';
    setUsername(name);

    // Initialize socket connection
    socketRef.current = io(SOCKET_URL);

    socketRef.current.on('connect', () => {
      setIsConnected(true);
      console.log('Connected to server');
      
      // Join document room
      socketRef.current.emit('join-document', {
        documentId: id,
        username: name
      });
    });

    socketRef.current.on('document-loaded', (doc) => {
      setDocument(doc);
      setContent(doc.content);
    });

    socketRef.current.on('content-update', ({ content: newContent }) => {
      setContent(newContent);
    });

    socketRef.current.on('active-users', (users) => {
      setActiveUsers(users);
    });

    socketRef.current.on('disconnect', () => {
      setIsConnected(false);
      console.log('Disconnected from server');
    });

    // Cleanup on unmount
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [id]);

  const handleContentChange = (e) => {
    const newContent = e.target.value;
    setContent(newContent);

    // Emit changes to other users
    if (socketRef.current) {
      socketRef.current.emit('content-change', {
        documentId: id,
        content: newContent
      });
    }
  };

  const handleBack = () => {
    navigate('/');
  };

  if (!document) {
    return (
      <div className="editor-container">
        <div className="loading">Loading document...</div>
      </div>
    );
  }

  return (
    <div className="editor-container">
      <div className="editor-header">
        <button className="back-btn" onClick={handleBack}>
          ← Back to Documents
        </button>
        <h2 className="document-title">{document.title}</h2>
        <div className="connection-status">
          <span className={`status-indicator ${isConnected ? 'connected' : 'disconnected'}`}>
            {isConnected ? '● Connected' : '● Disconnected'}
          </span>
        </div>
      </div>

      <div className="active-users-panel">
        <h3>Active Users ({activeUsers.length})</h3>
        <div className="users-list">
          {activeUsers.map((user) => (
            <div key={user.id} className="user-badge">
              <span
                className="user-color"
                style={{ backgroundColor: user.color }}
              ></span>
              <span className="user-name">{user.username}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="editor-main">
        <textarea
          ref={textareaRef}
          className="editor-textarea"
          value={content}
          onChange={handleContentChange}
          placeholder="Start typing here... Your changes will be visible to all users in real-time!"
        />
      </div>

      <div className="editor-footer">
        <div className="footer-info">
          <span>Last updated: {new Date(document.updatedAt).toLocaleString()}</span>
          <span>Characters: {content.length}</span>
          <span>Words: {content.trim().split(/\s+/).filter(Boolean).length}</span>
        </div>
      </div>
    </div>
  );
}

export default Editor;
