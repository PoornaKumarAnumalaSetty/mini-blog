# Mini Blog Application

A full-stack blog application built with Node.js, Express.js, SQLite, and vanilla JavaScript.

## Features

- 📝 Create, read, update, and delete blog posts
- 💬 Comment system for posts
- 🏷️ Category management and filtering
- 📱 Responsive design
- 🎨 Modern, clean UI

## Project Structure

```
mini-blog/
│
├── backend/
│   ├── server.js           # Main server file
│   ├── routes/
│   │   ├── posts.js        # Posts API routes
│   │   ├── comments.js     # Comments API routes
│   │   └── categories.js   # Categories API routes
│   ├── models/             # (Database models handled in routes)
│   └── database.js         # SQLite database setup
│
├── frontend/
│   ├── index.html          # Homepage
│   ├── post.html           # Individual post page
│   ├── category.html       # Category filter page
│   ├── style.css           # Styling
│   └── script.js           # Frontend JavaScript
│
└── README.md
```

## Prerequisites

- Node.js (v14 or higher)
- npm (Node Package Manager)

## Installation

1. **Clone or create the project directory:**

```bash
mkdir mini-blog
cd mini-blog
```

2. **Create the directory structure:**

```bash
mkdir -p backend/routes backend/models frontend
```

3. **Initialize Node.js project:**

```bash
npm init -y
```

4. **Install dependencies:**

```bash
npm install express sqlite3 cors body-parser
```

5. **Install development dependencies (optional):**

```bash
npm install --save-dev nodemon
```

6. **Copy all files to their respective locations** (see file contents below)

## Setup Instructions

1. **Add the start script to `package.json`:**

```json
"scripts": {
  "start": "node backend/server.js",
  "dev": "nodemon backend/server.js"
}
```

2. **Start the backend server:**

```bash
npm start
```

Or for development with auto-reload:

```bash
npm run dev
```

3. **Open the frontend:**
   - Open `frontend/index.html` in your browser
   - Or use a local server (recommended):
   ```bash
   # Using Python 3
   cd frontend
   python -m http.server 8000
   ```
   Then visit `http://localhost:8000`

## API Endpoints

### Posts

- `GET /api/posts` - Get all posts
- `GET /api/posts/:id` - Get single post
- `POST /api/posts` - Create new post
- `PUT /api/posts/:id` - Update post
- `DELETE /api/posts/:id` - Delete post
- `GET /api/posts/category/:categoryId` - Get posts by category

### Comments

- `GET /api/comments/post/:postId` - Get comments for a post
- `POST /api/comments` - Create new comment
- `DELETE /api/comments/:id` - Delete comment

### Categories

- `GET /api/categories` - Get all categories
- `POST /api/categories` - Create new category
- `DELETE /api/categories/:id` - Delete category

## Database

The application uses SQLite with the following schema:

**posts**

- id (INTEGER PRIMARY KEY)
- title (TEXT)
- content (TEXT)
- author (TEXT)
- category_id (INTEGER)
- created_at (DATETIME)

**comments**

- id (INTEGER PRIMARY KEY)
- post_id (INTEGER)
- author (TEXT)
- content (TEXT)
- created_at (DATETIME)

**categories**

- id (INTEGER PRIMARY KEY)
- name (TEXT)

## Usage

1. **Homepage (`index.html`):**

   - View all blog posts
   - Filter by category
   - Create new posts
   - Manage categories

2. **Post Page (`post.html`):**

   - View individual post with full content
   - Read and add comments
   - Edit or delete post

3. **Category Page (`category.html`):**
   - View posts filtered by specific category

## Configuration

- Backend runs on `http://localhost:3000`
- Frontend can run on any port (or directly from file system)
- Update API URL in `frontend/script.js` if needed:
  ```javascript
  const API_URL = "http://localhost:3000/api";
  ```

## Troubleshooting

- **CORS errors:** Make sure the backend is running and CORS is enabled in `server.js`
- **Database errors:** Delete `blog.db` and restart the server to recreate tables
- **Port already in use:** Change the port in `server.js` line: `const PORT = 3000;`

## Future Enhancements

- User authentication
- Image upload for posts
- Rich text editor
- Search functionality
- Post pagination
- Like/reaction system
- Social sharing

## License

MIT License - Feel free to use and modify as needed.

## Support

For issues or questions, please check the code comments or refer to the Express.js and SQLite documentation.
