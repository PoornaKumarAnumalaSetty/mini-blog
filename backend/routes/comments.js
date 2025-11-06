const express = require('express');
const router = express.Router();
const db = require('../database');

// Validation helper
function validateComment(data, isUpdate = false) {
  const errors = [];
  
  if (!isUpdate || data.author !== undefined) {
    if (!data.author || data.author.trim().length === 0) {
      errors.push('Author is required');
    } else if (data.author.length > 100) {
      errors.push('Author name must be less than 100 characters');
    }
  }
  
  if (!isUpdate || data.content !== undefined) {
    if (!data.content || data.content.trim().length === 0) {
      errors.push('Content is required');
    } else if (data.content.length > 1000) {
      errors.push('Content must be less than 1000 characters');
    }
  }
  
  if (!isUpdate || data.post_id !== undefined) {
    if (!data.post_id) {
      errors.push('Post ID is required');
    } else if (!Number.isInteger(data.post_id) || data.post_id < 1) {
      errors.push('Post ID must be a positive integer');
    }
  }
  
  return errors;
}

// Helper function to get comment by ID
function getCommentById(commentId, callback) {
  db.get('SELECT * FROM comments WHERE id = ?', [commentId], callback);
}

// GET all comments for a specific post with optional pagination
router.get('/post/:postId', (req, res) => {
  const postId = parseInt(req.params.postId);
  const { page = 1, limit = 50 } = req.query;
  const offset = (page - 1) * limit;
  
  if (isNaN(postId) || postId < 1) {
    return res.status(400).json({ error: 'Invalid post ID' });
  }

  // First verify post exists
  db.get('SELECT id FROM posts WHERE id = ?', [postId], (err, post) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    // Get total comments count for pagination
    db.get('SELECT COUNT(*) as total FROM comments WHERE post_id = ?', [postId], (err, countResult) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      const query = `
        SELECT * FROM comments 
        WHERE post_id = ? 
        ORDER BY created_at DESC
        LIMIT ? OFFSET ?
      `;
      
      db.all(query, [postId, parseInt(limit), offset], (err, rows) => {
        if (err) {
          return res.status(500).json({ error: err.message });
        }
        
        res.json({
          comments: rows,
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
});

// GET single comment by ID
router.get('/:id', (req, res) => {
  const commentId = parseInt(req.params.id);
  
  if (isNaN(commentId) || commentId < 1) {
    return res.status(400).json({ error: 'Invalid comment ID' });
  }

  getCommentById(commentId, (err, row) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!row) {
      return res.status(404).json({ error: 'Comment not found' });
    }
    res.json({ comment: row });
  });
});

// CREATE new comment
router.post('/', (req, res) => {
  const { post_id, author, content } = req.body;
  
  const errors = validateComment({ post_id, author, content });
  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }

  // Check if post exists
  db.get('SELECT id FROM posts WHERE id = ?', [post_id], (err, post) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }
    
    // Insert comment
    const query = 'INSERT INTO comments (post_id, author, content) VALUES (?, ?, ?)';
    
    db.run(query, [
      post_id,
      author.trim(),
      content.trim()
    ], function(err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      
      getCommentById(this.lastID, (err, row) => {
        if (err) {
          return res.status(500).json({ error: err.message });
        }
        res.status(201).json({ 
          message: 'Comment created successfully',
          comment: row 
        });
      });
    });
  });
});

// UPDATE comment
router.put('/:id', (req, res) => {
  const commentId = parseInt(req.params.id);
  const { author, content } = req.body;
  
  if (isNaN(commentId) || commentId < 1) {
    return res.status(400).json({ error: 'Invalid comment ID' });
  }

  const errors = validateComment({ author, content }, true);
  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }

  // Build dynamic update query
  const updates = [];
  const params = [];
  
  if (author !== undefined) {
    updates.push('author = ?');
    params.push(author.trim());
  }
  if (content !== undefined) {
    updates.push('content = ?');
    params.push(content.trim());
  }
  
  if (updates.length === 0) {
    return res.status(400).json({ error: 'No fields to update' });
  }
  
  params.push(commentId);
  
  const query = `UPDATE comments SET ${updates.join(', ')} WHERE id = ?`;
  
  db.run(query, params, function(err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Comment not found' });
    }
    
    getCommentById(commentId, (err, row) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json({ 
        message: 'Comment updated successfully',
        comment: row 
      });
    });
  });
});

// DELETE comment
router.delete('/:id', (req, res) => {
  const commentId = parseInt(req.params.id);
  
  if (isNaN(commentId) || commentId < 1) {
    return res.status(400).json({ error: 'Invalid comment ID' });
  }

  db.run('DELETE FROM comments WHERE id = ?', [commentId], function(err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Comment not found' });
    }
    res.json({ message: 'Comment deleted successfully' });
  });
});

// GET comment count for a post
router.get('/post/:postId/count', (req, res) => {
  const postId = parseInt(req.params.postId);
  
  if (isNaN(postId) || postId < 1) {
    return res.status(400).json({ error: 'Invalid post ID' });
  }

  db.get('SELECT COUNT(*) as count FROM comments WHERE post_id = ?', [postId], (err, result) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({ count: result.count });
  });
});

module.exports = router;