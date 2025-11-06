const express = require('express');
const router = express.Router();
const db = require('../database');

// Validation helper
function validateCategory(data, isUpdate = false) {
  const errors = [];
  
  if (!isUpdate || data.name !== undefined) {
    if (!data.name || data.name.trim().length === 0) {
      errors.push('Category name is required');
    } else if (data.name.length > 50) {
      errors.push('Category name must be less than 50 characters');
    } else if (!/^[a-zA-Z0-9\s\-&]+$/.test(data.name)) {
      errors.push('Category name can only contain letters, numbers, spaces, hyphens, and ampersands');
    }
  }
  
  return errors;
}

// Helper function to get category by ID
function getCategoryById(categoryId, callback) {
  db.get('SELECT * FROM categories WHERE id = ?', [categoryId], callback);
}

// Helper function to get category with post count
function getCategoryWithPostCount(categoryId, callback) {
  const query = `
    SELECT c.*, COUNT(p.id) as post_count 
    FROM categories c 
    LEFT JOIN posts p ON c.id = p.category_id 
    WHERE c.id = ? 
    GROUP BY c.id
  `;
  db.get(query, [categoryId], callback);
}

// GET all categories with post counts
router.get('/', (req, res) => {
  const query = `
    SELECT c.*, COUNT(p.id) as post_count 
    FROM categories c 
    LEFT JOIN posts p ON c.id = p.category_id 
    GROUP BY c.id 
    ORDER BY c.name
  `;
  
  db.all(query, [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({ 
      categories: rows,
      total: rows.length
    });
  });
});

// GET single category by ID
router.get('/:id', (req, res) => {
  const categoryId = parseInt(req.params.id);
  
  if (isNaN(categoryId) || categoryId < 1) {
    return res.status(400).json({ error: 'Invalid category ID' });
  }

  getCategoryWithPostCount(categoryId, (err, row) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!row) {
      return res.status(404).json({ error: 'Category not found' });
    }
    res.json({ category: row });
  });
});

// CREATE new category
router.post('/', (req, res) => {
  const { name } = req.body;
  
  const errors = validateCategory({ name });
  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }

  const trimmedName = name.trim();
  
  const query = 'INSERT INTO categories (name) VALUES (?)';
  
  db.run(query, [trimmedName], function(err) {
    if (err) {
      if (err.message.includes('UNIQUE constraint failed')) {
        return res.status(409).json({ error: 'Category name already exists' });
      }
      return res.status(500).json({ error: err.message });
    }
    
    getCategoryById(this.lastID, (err, row) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.status(201).json({ 
        message: 'Category created successfully',
        category: row 
      });
    });
  });
});

// UPDATE category
router.put('/:id', (req, res) => {
  const categoryId = parseInt(req.params.id);
  const { name } = req.body;
  
  if (isNaN(categoryId) || categoryId < 1) {
    return res.status(400).json({ error: 'Invalid category ID' });
  }

  const errors = validateCategory({ name });
  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }

  const trimmedName = name.trim();

  // Check if new name conflicts with existing category
  db.get('SELECT id FROM categories WHERE name = ? AND id != ?', [trimmedName, categoryId], (err, row) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (row) {
      return res.status(409).json({ error: 'Category name already exists' });
    }

    const query = 'UPDATE categories SET name = ? WHERE id = ?';
    
    db.run(query, [trimmedName, categoryId], function(err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Category not found' });
      }
      
      getCategoryById(categoryId, (err, row) => {
        if (err) {
          return res.status(500).json({ error: err.message });
        }
        res.json({ 
          message: 'Category updated successfully',
          category: row 
        });
      });
    });
  });
});

// DELETE category
router.delete('/:id', (req, res) => {
  const categoryId = parseInt(req.params.id);
  
  if (isNaN(categoryId) || categoryId < 1) {
    return res.status(400).json({ error: 'Invalid category ID' });
  }

  // Check if category has posts
  db.get(
    'SELECT COUNT(*) as count FROM posts WHERE category_id = ?',
    [categoryId],
    (err, row) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      
      if (row.count > 0) {
        return res.status(409).json({ 
          error: 'Cannot delete category with existing posts',
          postCount: row.count,
          suggestion: 'Reassign or delete the posts first, or update posts to use a different category'
        });
      }
      
      // Delete category
      db.run('DELETE FROM categories WHERE id = ?', [categoryId], function(err) {
        if (err) {
          return res.status(500).json({ error: err.message });
        }
        if (this.changes === 0) {
          return res.status(404).json({ error: 'Category not found' });
        }
        res.json({ message: 'Category deleted successfully' });
      });
    }
  );
});

// GET category statistics
router.get('/:id/stats', (req, res) => {
  const categoryId = parseInt(req.params.id);
  
  if (isNaN(categoryId) || categoryId < 1) {
    return res.status(400).json({ error: 'Invalid category ID' });
  }

  const query = `
    SELECT 
      c.name,
      COUNT(p.id) as post_count,
      COUNT(DISTINCT p.author) as unique_authors,
      MIN(p.created_at) as first_post_date,
      MAX(p.created_at) as last_post_date,
      (SELECT COUNT(*) FROM comments cm 
       JOIN posts p2 ON cm.post_id = p2.id 
       WHERE p2.category_id = c.id) as total_comments
    FROM categories c 
    LEFT JOIN posts p ON c.id = p.category_id 
    WHERE c.id = ?
    GROUP BY c.id
  `;
  
  db.get(query, [categoryId], (err, row) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!row) {
      return res.status(404).json({ error: 'Category not found' });
    }
    res.json({ statistics: row });
  });
});

module.exports = router;