import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { v4 as uuidv4 } from 'uuid';

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.use(express.json());

// In-memory storage (replace with MongoDB later)
const documents = new Map();
const activeUsers = new Map();

// Initialize a default document
const defaultDocId = 'default-doc';
documents.set(defaultDocId, {
  id: defaultDocId,
  title: 'Welcome Document',
  content: 'Start typing to collaborate in real-time!',
  createdAt: new Date(),
  updatedAt: new Date()
});

// REST API endpoints
app.get('/api/documents', (req, res) => {
  const docList = Array.from(documents.values()).map(doc => ({
    id: doc.id,
    title: doc.title,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt
  }));
  res.json(docList);
});

app.get('/api/documents/:id', (req, res) => {
  const doc = documents.get(req.params.id);
  if (doc) {
    res.json(doc);
  } else {
    res.status(404).json({ error: 'Document not found' });
  }
});

app.post('/api/documents', (req, res) => {
  const { title } = req.body;
  const newDoc = {
    id: uuidv4(),
    title: title || 'Untitled Document',
    content: '',
    createdAt: new Date(),
    updatedAt: new Date()
  };
  documents.set(newDoc.id, newDoc);
  res.status(201).json(newDoc);
});

app.delete('/api/documents/:id', (req, res) => {
  const { id } = req.params;
  if (documents.has(id)) {
    documents.delete(id);
    res.json({ message: 'Document deleted successfully' });
  } else {
    res.status(404).json({ error: 'Document not found' });
  }
});

// Socket.IO for real-time collaboration
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join-document', ({ documentId, username }) => {
    socket.join(documentId);
    
    // Track active users
    if (!activeUsers.has(documentId)) {
      activeUsers.set(documentId, new Map());
    }
    activeUsers.get(documentId).set(socket.id, {
      id: socket.id,
      username: username || `User ${socket.id.substring(0, 4)}`,
      color: getRandomColor()
    });

    // Send current document state
    const doc = documents.get(documentId);
    if (doc) {
      socket.emit('document-loaded', doc);
    }

    // Broadcast active users
    const users = Array.from(activeUsers.get(documentId).values());
    io.to(documentId).emit('active-users', users);

    console.log(`User ${socket.id} joined document ${documentId}`);
  });

  socket.on('content-change', ({ documentId, content }) => {
    const doc = documents.get(documentId);
    if (doc) {
      doc.content = content;
      doc.updatedAt = new Date();
      
      // Broadcast to all other users in the document
      socket.to(documentId).emit('content-update', { content });
    }
  });

  socket.on('cursor-position', ({ documentId, position }) => {
    const docUsers = activeUsers.get(documentId);
    if (docUsers) {
      const user = docUsers.get(socket.id);
      socket.to(documentId).emit('cursor-update', {
        userId: socket.id,
        username: user?.username,
        color: user?.color,
        position
      });
    }
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    
    // Remove user from all documents
    activeUsers.forEach((users, documentId) => {
      if (users.has(socket.id)) {
        users.delete(socket.id);
        const remainingUsers = Array.from(users.values());
        io.to(documentId).emit('active-users', remainingUsers);
      }
    });
  });
});

function getRandomColor() {
  const colors = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A',
    '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E2'
  ];
  return colors[Math.floor(Math.random() * colors.length)];
}

const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
