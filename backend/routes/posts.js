const express = require('express');
const router = express.Router();
const db = require('../database');

// Validation helper
function validatePost(data, isUpdate = false) {
  const errors = [];
  
  if (!isUpdate || data.title !== undefined) {
    if (!data.title || data.title.trim().length === 0) {
      errors.push('Title is required');
    } else if (data.title.length > 200) {
      errors.push('Title must be less than 200 characters');
    }
  }
  
  if (!isUpdate || data.content !== undefined) {
    if (!data.content || data.content.trim().length === 0) {
      errors.push('Content is required');
    } else if (data.content.length > 10000) {
      errors.push('Content must be less than 10000 characters');
    }
  }
  
  if (!isUpdate || data.author !== undefined) {
    if (!data.author || data.author.trim().length === 0) {
      errors.push('Author is required');
    } else if (data.author.length > 100) {
      errors.push('Author name must be less than 100 characters');
    }
  }
  
  if (data.category_id !== undefined && data.category_id !== null) {
    if (!Number.isInteger(data.category_id) || data.category_id < 1) {
      errors.push('Category ID must be a positive integer');
    }
  }
  
  return errors;
}

// Helper function to get post with category
function getPostWithCategory(postId, callback) {
  const query = `
    SELECT posts.*, categories.name as category_name 
    FROM posts 
    LEFT JOIN categories ON posts.category_id = categories.id 
    WHERE posts.id = ?
  `;
  
  db.get(query, [postId], callback);
}

// GET all posts with optional pagination
router.get('/', (req, res) => {
  const { page = 1, limit = 10, category } = req.query;
  const offset = (page - 1) * limit;
  
  let query = `
    SELECT posts.*, categories.name as category_name 
    FROM posts 
    LEFT JOIN categories ON posts.category_id = categories.id 
  `;
  let countQuery = `SELECT COUNT(*) as total FROM posts`;
  let params = [];
  let countParams = [];

  // Add category filter if provided
  if (category && !isNaN(category)) {
    query += ` WHERE posts.category_id = ?`;
    countQuery += ` WHERE category_id = ?`;
    params.push(category);
    countParams.push(category);
  }

  query += ` ORDER BY posts.created_at DESC LIMIT ? OFFSET ?`;
  params.push(parseInt(limit), offset);

  // Get total count for pagination
  db.get(countQuery, countParams, (err, countResult) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    // Get posts
    db.all(query, params, (err, rows) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      
      res.json({
        posts: rows,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: countResult.total,
          pages: Math.ceil(countResult.total / limit)
        }
      });
    });
  });
});

// GET single post by ID
router.get('/:id', (req, res) => {
  const postId = parseInt(req.params.id);
  
  if (isNaN(postId) || postId < 1) {
    return res.status(400).json({ error: 'Invalid post ID' });
  }

  getPostWithCategory(postId, (err, row) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!row) {
      return res.status(404).json({ error: 'Post not found' });
    }
    res.json({ post: row });
  });
});

// GET posts by category
router.get('/category/:categoryId', (req, res) => {
  const categoryId = parseInt(req.params.categoryId);
  
  if (isNaN(categoryId) || categoryId < 1) {
    return res.status(400).json({ error: 'Invalid category ID' });
  }

  // First verify category exists
  db.get('SELECT id FROM categories WHERE id = ?', [categoryId], (err, category) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }

    const query = `
      SELECT posts.*, categories.name as category_name 
      FROM posts 
      LEFT JOIN categories ON posts.category_id = categories.id 
      WHERE posts.category_id = ? 
      ORDER BY posts.created_at DESC
    `;
    
    db.all(query, [categoryId], (err, rows) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json({ posts: rows });
    });
  });
});

// CREATE new post
router.post('/', (req, res) => {
  const { title, content, author, category_id } = req.body;
  
  const errors = validatePost({ title, content, author, category_id });
  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }

  // Verify category exists if provided
  if (category_id) {
    db.get('SELECT id FROM categories WHERE id = ?', [category_id], (err, category) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      if (!category) {
        return res.status(400).json({ error: 'Invalid category ID' });
      }
      createPost();
    });
  } else {
    createPost();
  }

  function createPost() {
    const query = `
      INSERT INTO posts (title, content, author, category_id) 
      VALUES (?, ?, ?, ?)
    `;
    
    db.run(query, [
      title.trim(),
      content.trim(),
      author.trim(),
      category_id || null
    ], function(err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      
      getPostWithCategory(this.lastID, (err, row) => {
        if (err) {
          return res.status(500).json({ error: err.message });
        }
        res.status(201).json({ 
          message: 'Post created successfully',
          post: row 
        });
      });
    });
  }
});

// UPDATE post
router.put('/:id', (req, res) => {
  const postId = parseInt(req.params.id);
  const { title, content, author, category_id } = req.body;
  
  if (isNaN(postId) || postId < 1) {
    return res.status(400).json({ error: 'Invalid post ID' });
  }

  const errors = validatePost({ title, content, author, category_id }, true);
  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }

  // Build dynamic update query based on provided fields
  const updates = [];
  const params = [];
  
  if (title !== undefined) {
    updates.push('title = ?');
    params.push(title.trim());
  }
  if (content !== undefined) {
    updates.push('content = ?');
    params.push(content.trim());
  }
  if (author !== undefined) {
    updates.push('author = ?');
    params.push(author.trim());
  }
  if (category_id !== undefined) {
    updates.push('category_id = ?');
    params.push(category_id);
  }
  
  updates.push('updated_at = CURRENT_TIMESTAMP');
  
  if (updates.length === 1) { // Only updated_at was added
    return res.status(400).json({ error: 'No fields to update' });
  }
  
  params.push(postId);
  
  const query = `UPDATE posts SET ${updates.join(', ')} WHERE id = ?`;
  
  db.run(query, params, function(err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Post not found' });
    }
    
    getPostWithCategory(postId, (err, row) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json({ 
        message: 'Post updated successfully',
        post: row 
      });
    });
  });
});

// DELETE post
router.delete('/:id', (req, res) => {
  const postId = parseInt(req.params.id);
  
  if (isNaN(postId) || postId < 1) {
    return res.status(400).json({ error: 'Invalid post ID' });
  }

  db.run('DELETE FROM posts WHERE id = ?', [postId], function(err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Post not found' });
    }
    res.json({ message: 'Post deleted successfully' });
  });
});

module.exports = router;