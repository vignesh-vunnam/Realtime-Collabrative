import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './DocumentList.css';

const API_URL = 'http://localhost:3001/api';

function DocumentList() {
  const [documents, setDocuments] = useState([]);
  const [newDocTitle, setNewDocTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    try {
      const response = await fetch(`${API_URL}/documents`);
      const data = await response.json();
      setDocuments(data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching documents:', error);
      setLoading(false);
    }
  };

  const createDocument = async (e) => {
    e.preventDefault();
    if (!newDocTitle.trim()) return;

    try {
      const response = await fetch(`${API_URL}/documents`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ title: newDocTitle }),
      });
      const newDoc = await response.json();
      setNewDocTitle('');
      navigate(`/document/${newDoc.id}`);
    } catch (error) {
      console.error('Error creating document:', error);
    }
  };

  const deleteDocument = async (id) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return;

    try {
      await fetch(`${API_URL}/documents/${id}`, {
        method: 'DELETE',
      });
      fetchDocuments();
    } catch (error) {
      console.error('Error deleting document:', error);
    }
  };

  const openDocument = (id) => {
    navigate(`/document/${id}`);
  };

  if (loading) {
    return (
      <div className="document-list-container">
        <div className="loading">Loading documents...</div>
      </div>
    );
  }

  return (
    <div className="document-list-container">
      <div className="document-list-header">
        <h1>📝 Collaborative Document Editor</h1>
        <p className="subtitle">Create and edit documents in real-time with others</p>
      </div>

      <div className="create-document-form">
        <form onSubmit={createDocument}>
          <input
            type="text"
            placeholder="Enter document title..."
            value={newDocTitle}
            onChange={(e) => setNewDocTitle(e.target.value)}
            className="document-input"
          />
          <button type="submit" className="create-btn">
            + Create New Document
          </button>
        </form>
      </div>

      <div className="documents-grid">
        {documents.length === 0 ? (
          <div className="no-documents">
            <p>No documents yet. Create your first document to get started!</p>
          </div>
        ) : (
          documents.map((doc) => (
            <div key={doc.id} className="document-card">
              <div className="document-card-header">
                <h3>{doc.title}</h3>
                <button
                  className="delete-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteDocument(doc.id);
                  }}
                >
                  ×
                </button>
              </div>
              <div className="document-card-info">
                <p className="document-date">
                  Created: {new Date(doc.createdAt).toLocaleDateString()}
                </p>
                <p className="document-date">
                  Updated: {new Date(doc.updatedAt).toLocaleDateString()}
                </p>
              </div>
              <button
                className="open-btn"
                onClick={() => openDocument(doc.id)}
              >
                Open Document →
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default DocumentList;
