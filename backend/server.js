const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const db = require('./database');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Serve static files from frontend directory
app.use(express.static(path.join(__dirname, '../frontend')));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Import routes
const postsRoutes = require('./routes/posts');
const commentsRoutes = require('./routes/comments');
const categoriesRoutes = require('./routes/categories');

// Use routes
app.use('/api/posts', postsRoutes);
app.use('/api/comments', commentsRoutes);
app.use('/api/categories', categoriesRoutes);

// Root endpoint - API info
app.get('/api', (req, res) => {
  res.json({
    message: 'Mini Blog API',
    version: '1.0.0',
    endpoints: {
      posts: '/api/posts',
      comments: '/api/comments',
      categories: '/api/categories'
    }
  });
});

// Serve frontend pages
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

app.get('/post', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/post.html'));
});

app.get('/category', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/category.html'));
});

app.get('/categories', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/categories.html'));
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    service: 'Mini Blog API'
  });
});

// Simple API 404 handler
// This will catch any API calls that don't match the routes above
app.use('/api', (req, res, next) => {
  // This middleware will only be triggered for routes starting with /api
  // that haven't been matched by a more specific route.
  res.status(404).json({
    error: 'API endpoint not found',
    path: req.path,
    availableEndpoints: [
      '/api/posts',
      '/api/comments',
      '/api/categories'
    ]
  });
});


// 404 handler for frontend routes - serve index.html for SPA routing
// THIS MUST COME AFTER ALL OTHER ROUTES
app.use((req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error stack:', err.stack);
  res.status(500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'production' ? 'Something went wrong!' : err.message
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log('📚 Available endpoints:');
  console.log(`   - API Root: http://localhost:${PORT}/api`);
  console.log(`   - Posts: http://localhost:${PORT}/api/posts`);
  console.log(`   - Comments: http://localhost:${PORT}/api/comments`);
  console.log(`   - Categories: http://localhost:${PORT}/api/categories`);
  console.log(`   - Health: http://localhost:${PORT}/health`);
  console.log(`   - Frontend: http://localhost:${PORT}/`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\\n🛑 Shutting down server gracefully...');
  db.close((err) => {
    if (err) {
      console.error('❌ Database closing error:', err.message);
    } else {
      console.log('✅ Database connection closed');
    }
    process.exit(0);
  });
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  console.error('💥 Uncaught Exception:', err);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('💥 Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});