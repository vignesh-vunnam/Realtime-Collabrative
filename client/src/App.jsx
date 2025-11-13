import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import DocumentList from './components/DocumentList';
import Editor from './components/Editor';
import './App.css';

function App() {
  return (
    <Router>
      <div className="app">
        <Routes>
          <Route path="/" element={<DocumentList />} />
          <Route path="/document/:id" element={<Editor />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
