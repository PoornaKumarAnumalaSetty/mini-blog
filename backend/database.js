const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Create database connection
const db = new sqlite3.Database(path.join(__dirname, 'blog.db'), (err) => {
  if (err) {
    console.error('❌ Error connecting to database:', err.message);
    process.exit(1);
  } else {
    console.log('✅ Connected to SQLite database');
    initializeDatabase();
  }
});

// Enable foreign keys and better performance
db.configure("busyTimeout", 3000);
db.run("PRAGMA foreign_keys = ON");
db.run("PRAGMA journal_mode = WAL");

// Initialize database tables
function initializeDatabase() {
  const tables = [
    {
      name: 'categories',
      sql: `
        CREATE TABLE IF NOT EXISTS categories (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL UNIQUE,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `
    },
    {
      name: 'posts',
      sql: `
        CREATE TABLE IF NOT EXISTS posts (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL,
          content TEXT NOT NULL,
          author TEXT NOT NULL DEFAULT 'Anonymous',
          category_id INTEGER,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE SET NULL
        )
      `
    },
    {
      name: 'comments',
      sql: `
        CREATE TABLE IF NOT EXISTS comments (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          post_id INTEGER NOT NULL,
          author TEXT NOT NULL DEFAULT 'Anonymous',
          content TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (post_id) REFERENCES posts (id) ON DELETE CASCADE
        )
      `
    }
  ];

  // Create tables sequentially
  createTableSequentially(tables, 0);
}

function createTableSequentially(tables, index) {
  if (index >= tables.length) {
    console.log('✅ All database tables initialized');
    checkAndInsertSampleData();
    return;
  }

  const table = tables[index];
  db.run(table.sql, (err) => {
    if (err) {
      console.error(`❌ Error creating ${table.name} table:`, err.message);
    } else {
      console.log(`✅ ${table.name} table ready`);
    }
    createTableSequentially(tables, index + 1);
  });
}

// Insert sample data if tables are empty
function checkAndInsertSampleData() {
  db.get('SELECT COUNT(*) as count FROM categories', (err, row) => {
    if (err) {
      console.error('❌ Error checking categories:', err.message);
      return;
    }
    
    if (row.count === 0) {
      console.log('📝 Inserting sample data...');
      insertSampleData();
    } else {
      console.log('✅ Database already contains data');
    }
  });
}

function insertSampleData() {
  const categories = [
    'Technology', 'Lifestyle', 'Travel', 'Food', 'Entertainment', 
    'Health', 'Education', 'Business', 'Sports', 'Science'
  ];

  const stmt = db.prepare('INSERT OR IGNORE INTO categories (name) VALUES (?)');
  
  categories.forEach((category, index) => {
    stmt.run(category, (err) => {
      if (err) {
        console.error(`❌ Error inserting category ${category}:`, err.message);
      }
    });
  });
  
  stmt.finalize((err) => {
    if (err) {
      console.error('❌ Error finalizing categories insert:', err.message);
    } else {
      console.log('✅ Sample categories inserted');
      insertSamplePosts();
    }
  });
}

function insertSamplePosts() {
  const posts = [
    {
      title: 'Welcome to Our Mini Blog',
      content: 'This is the first post on our new blog platform. We\'re excited to share stories, insights, and experiences with you. Stay tuned for more content covering technology, lifestyle, travel, and much more! This platform is built with Node.js, Express, and SQLite - a perfect example of a modern full-stack application.',
      author: 'Admin',
      category_id: 1
    },
    {
      title: 'The Future of Web Development',
      content: 'Web development is evolving rapidly. From new frameworks to innovative design patterns, developers have more tools than ever. In this post, we explore the latest trends shaping the future of web development including AI integration, serverless architecture, and progressive web apps. The shift towards component-based architecture and the rise of TypeScript are particularly noteworthy trends that are changing how we build web applications.',
      author: 'Tech Writer',
      category_id: 1
    },
    {
      title: 'Finding Balance in a Digital World',
      content: 'In our increasingly connected world, finding balance between digital engagement and personal wellbeing is crucial. This post discusses strategies for maintaining healthy digital habits while staying productive and connected. We\'ll explore techniques like digital detox, mindful technology use, and creating boundaries between work and personal life in the age of remote work.',
      author: 'Wellness Coach',
      category_id: 2
    },
    {
      title: 'Amazing Travel Destinations for 2024',
      content: 'Discover hidden gems and popular spots that should be on your travel radar for the coming year. From sustainable eco-tourism locations to vibrant city experiences, we\'ve curated a list of destinations that offer unique cultural experiences and breathtaking landscapes. Travel is not just about seeing new places, but about understanding different cultures and perspectives.',
      author: 'Travel Enthusiast',
      category_id: 3
    }
  ];

  const stmt = db.prepare('INSERT INTO posts (title, content, author, category_id) VALUES (?, ?, ?, ?)');
  
  posts.forEach((post, index) => {
    stmt.run(post.title, post.content, post.author, post.category_id, (err) => {
      if (err) {
        console.error(`❌ Error inserting post "${post.title}":`, err.message);
      }
    });
  });
  
  stmt.finalize((err) => {
    if (err) {
      console.error('❌ Error finalizing posts insert:', err.message);
    } else {
      console.log('✅ Sample posts inserted');
      insertSampleComments();
    }
  });
}

function insertSampleComments() {
  const comments = [
    {
      post_id: 1,
      author: 'Happy Reader',
      content: 'Great first post! Looking forward to more content from this blog.'
    },
    {
      post_id: 1,
      author: 'Curious Visitor',
      content: 'What technologies did you use to build this blog platform?'
    },
    {
      post_id: 2,
      author: 'Web Developer',
      content: 'Completely agree about TypeScript! It has revolutionized how we write maintainable JavaScript.'
    },
    {
      post_id: 3,
      author: 'Remote Worker',
      content: 'These digital balance tips are exactly what I needed. The work-from-home life can be challenging!'
    }
  ];

  const stmt = db.prepare('INSERT INTO comments (post_id, author, content) VALUES (?, ?, ?)');
  
  comments.forEach((comment, index) => {
    stmt.run(comment.post_id, comment.author, comment.content, (err) => {
      if (err) {
        console.error(`❌ Error inserting comment:`, err.message);
      }
    });
  });
  
  stmt.finalize((err) => {
    if (err) {
      console.error('❌ Error finalizing comments insert:', err.message);
    } else {
      console.log('✅ Sample comments inserted');
      console.log('🎉 Database setup completed successfully!');
    }
  });
}

// Database error handler
db.on('error', (err) => {
  console.error('💥 Database error:', err.message);
});

module.exports = db;