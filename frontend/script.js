// API Configuration
const API_URL = 'http://localhost:3000/api';

// Global state
let currentState = {
    posts: [],
    categories: [],
    currentPage: 1,
    currentCategory: null
};

// Utility Functions
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function formatDate(dateString) {
    if (!dateString) return 'Unknown date';
    try {
        const date = new Date(dateString);
        const options = {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        };
        return date.toLocaleDateString('en-US', options);
    } catch (error) {
        console.error('Error formatting date:', error);
        return 'Invalid date';
    }
}

function truncateText(text, maxLength) {
    if (!text) return '';
    const cleanText = text.replace(/<[^>]*>/g, ''); // Remove HTML tags
    if (cleanText.length <= maxLength) return escapeHtml(cleanText);
    return escapeHtml(cleanText.substring(0, maxLength)) + '...';
}

function formatContent(content) {
    if (!content) return '';
    return escapeHtml(content)
        .split('\n\n')
        .map(paragraph => paragraph.trim())
        .filter(paragraph => paragraph.length > 0)
        .map(paragraph => `<p>${paragraph}</p>`)
        .join('');
}

function showNotification(message, type = 'success', duration = 4000) {
    // Remove existing notifications
    const existingNotifications = document.querySelectorAll('.notification');
    existingNotifications.forEach(notification => notification.remove());

    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <span class="notification-icon">${type === 'success' ? '✅' : '❌'}</span>
        <span class="notification-message">${message}</span>
    `;

    document.body.appendChild(notification);

    // Auto-remove after duration
    setTimeout(() => {
        if (notification.parentNode) {
            notification.style.opacity = '0';
            notification.style.transform = 'translateX(400px)';
            setTimeout(() => notification.remove(), 300);
        }
    }, duration);

    // Manual dismiss on click
    notification.addEventListener('click', () => {
        notification.style.opacity = '0';
        notification.style.transform = 'translateX(400px)';
        setTimeout(() => notification.remove(), 300);
    });
}

function setLoading(containerId, isLoading, message = 'Loading...') {
    const container = document.getElementById(containerId);
    if (isLoading) {
        container.innerHTML = `<div class="loading">${message}</div>`;
    }
}

function showError(elementId, message) {
    const element = document.getElementById(elementId);
    if (element) {
        element.textContent = message;
        element.style.display = "block";
    }
}

function resetForm(formId) {
    const form = document.getElementById(formId);
    if (form) {
        form.reset();
        // Clear any hidden fields
        const hiddenFields = form.querySelectorAll('input[type="hidden"]');
        hiddenFields.forEach(field => field.value = '');
        // Clear error messages
        const errorElements = form.querySelectorAll('.error-messages');
        errorElements.forEach(element => element.style.display = 'none');
    }
}

// API Helper Functions
async function apiCall(url, options = {}) {
    try {
        const response = await fetch(url, {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error || errorData.message || `HTTP error! status: ${response.status}`);
        }

        return await response.json();
    } catch (error) {
        console.error('API call failed:', error);
        throw error;
    }
}

// Posts Loading Functions
async function loadPosts(categoryId = null, page = 1) {
    console.log('loadPosts called with categoryId:', categoryId, 'page:', page);
    showLoading();
    currentState.currentPage = page;
    currentState.currentCategory = categoryId;

    try {
        let url = `${API_URL}/posts?page=${page}&limit=6`;
        if (categoryId && categoryId !== "all") {
            url += `&category=${categoryId}`;
        }

        console.log('Fetching from URL:', url);
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        console.log('API response:', data);

        if (!data.posts || data.posts.length === 0) {
            console.log('No posts found');
            const container = document.getElementById("postsContainer");
            if (container) {
                container.innerHTML = '<p class="no-posts">No posts found.</p>';
            }
            const pagination = document.getElementById("pagination");
            if (pagination) {
                pagination.style.display = "none";
            }
        } else {
            console.log('Displaying', data.posts.length, 'posts');
            displayPosts(data.posts);
            displayPagination(data.pagination);
        }

        hideLoading();
        hideError("errorMessage");
        console.log('loadPosts completed successfully');
    } catch (error) {
        console.error("Error loading posts:", error);
        hideLoading();
        showError("errorMessage", "Error loading posts. Please try again.");
    }
}

function displayPosts(posts) {
    console.log('displayPosts called with:', posts.length, 'posts');
    const container = document.getElementById("postsContainer");

    if (!container) {
        console.error('postsContainer not found!');
        return;
    }

    if (!posts || posts.length === 0) {
        container.innerHTML = '<p class="no-posts">No posts found.</p>';
        return;
    }

    const postsHtml = posts
        .map(
            (post) => `
              <article class="post-card">
                <h3><a href="post.html?id=${post.id}">${escapeHtml(
                post.title
            )}</a></h3>
                <div class="post-meta">
                  <span class="author">By ${escapeHtml(post.author)}</span>
                  ${post.category_name
                    ? `<span class="category">${escapeHtml(
                        post.category_name
                    )}</span>`
                    : ""
                }
                  <span class="date">${formatDate(post.created_at)}</span>
                </div>
                <p class="post-excerpt">${truncateText(post.content, 150)}</p>
                <div class="post-actions">
                  <a href="post.html?id=${post.id
                }" class="btn-link">Read More →</a>
                  <span class="comment-count">💬 ${post.comment_count || 0
                }</span>
                </div>
              </article>
            `
        )
        .join("");

    container.innerHTML = postsHtml;
    console.log('Posts HTML set, container innerHTML length:', container.innerHTML.length);
}

function displayPagination(pagination) {
    const paginationContainer = document.getElementById("pagination");
    if (pagination.pages <= 1) {
        paginationContainer.style.display = "none";
        return;
    }

    let html = "";

    // Previous button
    if (pagination.page > 1) {
        html += `<button class="pagination-btn" onclick="loadPosts('${currentState.currentCategory}', ${pagination.page - 1
            })">← Previous</button>`;
    }

    // Page numbers
    for (let i = 1; i <= pagination.pages; i++) {
        if (i === pagination.page) {
            html += `<span class="pagination-current">${i}</span>`;
        } else {
            html += `<button class="pagination-btn" onclick="loadPosts('${currentState.currentCategory}', ${i})">${i}</button>`;
        }
    }

    // Next button
    if (pagination.page < pagination.pages) {
        html += `<button class="pagination-btn" onclick="loadPosts('${currentState.currentCategory}', ${pagination.page + 1
            })">Next →</button>`;
    }

    paginationContainer.innerHTML = html;
    paginationContainer.style.display = "flex";
}

// Categories Loading Functions
async function loadCategories() {
    try {
        const response = await fetch(`${API_URL}/categories`);
        if (!response.ok) throw new Error("Failed to load categories");

        const data = await response.json();

        updateCategoryFilters(data.categories);
        updateCategorySelect(data.categories);
        updateCategoryList(data.categories);
    } catch (error) {
        console.error("Error loading categories:", error);
    }
}

function updateCategoryFilters(categories) {
    const filtersContainer = document.getElementById("categoryFilters");
    const allButton =
        '<button class="category-btn active" data-category="all">All Posts</button>';
    const categoryButtons = categories
        .map(
            (cat) =>
                `<button class="category-btn" data-category="${cat.id}">
                ${escapeHtml(cat.name)} <small>(${cat.post_count || 0})</small>
              </button>`
        )
        .join("");

    filtersContainer.innerHTML = allButton + categoryButtons;

    // Add event listeners to filter buttons
    document.querySelectorAll(".category-btn").forEach((btn) => {
        btn.addEventListener("click", function () {
            document
                .querySelectorAll(".category-btn")
                .forEach((b) => b.classList.remove("active"));
            this.classList.add("active");
            const categoryId = this.dataset.category;
            loadPosts(categoryId === "all" ? null : categoryId);
        });
    });
}

function updateCategorySelect(categories) {
    const selectElement = document.getElementById("postCategory");
    if (selectElement) {
        selectElement.innerHTML =
            '<option value="">No Category</option>' +
            categories
                .map(
                    (cat) =>
                        `<option value="${cat.id}">${escapeHtml(cat.name)}</option>`
                )
                .join("");
    }
}

function updateCategoryList(categories) {
    const listContainer = document.getElementById("categoryList");
    if (!listContainer) return;

    if (!categories || categories.length === 0) {
        listContainer.innerHTML = '<div class="no-posts">No categories created yet.</div>';
        return;
    }

    listContainer.innerHTML = categories.map(cat => `
          <div class="category-item">
            <div class="category-info">
              <strong>${escapeHtml(cat.name)}</strong>
              ${cat.post_count ? `<small>${cat.post_count} post${cat.post_count !== 1 ? 's' : ''}</small>` : ''}
            </div>
            <button onclick="deleteCategory(${cat.id}, '${escapeHtml(cat.name)}')" 
                    class="btn-link-danger" 
                    ${cat.post_count > 0 ? 'disabled title="Cannot delete category with posts"' : ''}>
              Delete
            </button>
          </div>
        `).join('');
}

// Utility functions for loading states
function showLoading() {
    const loadingEl = document.getElementById("loadingMessage");
    const postsEl = document.getElementById("postsContainer");
    const paginationEl = document.getElementById("pagination");

    if (loadingEl) loadingEl.style.display = "block";
    if (postsEl) postsEl.style.display = "none";
    if (paginationEl) paginationEl.style.display = "none";
    hideError("errorMessage");
}

function hideLoading() {
    const loadingEl = document.getElementById("loadingMessage");
    const postsEl = document.getElementById("postsContainer");

    if (loadingEl) loadingEl.style.display = "none";
    if (postsEl) postsEl.style.display = "grid";
}

function hideError(elementId) {
    const element = document.getElementById(elementId);
    if (element) {
        element.style.display = "none";
    }
}

// Post Modal Functions
function openPostModal(post = null) {
    console.log('Opening post modal from script.js');
    const modal = document.getElementById('postModal');
    const modalTitle = document.getElementById('modalTitle');
    const submitBtn = document.getElementById('submitPostBtn');

    if (!modal) {
        console.error('Modal not found!');
        return;
    }

    if (post) {
        modalTitle.textContent = 'Edit Post';
        document.getElementById('postId').value = post.id;
        document.getElementById('postTitle').value = post.title || '';
        document.getElementById('postAuthor').value = post.author || '';
        document.getElementById('postCategory').value = post.category_id || '';
        document.getElementById('postContent').value = post.content || '';
        submitBtn.textContent = 'Update Post';
    } else {
        modalTitle.textContent = 'Create New Post';
        resetForm('postForm');
        submitBtn.textContent = 'Create Post';
    }

    // Show modal
    modal.style.display = 'block';
    console.log('Modal display set to block');

    // Update character counters
    setTimeout(() => {
        updateCharacterCounters();
    }, 100);

    // Set up backdrop click handler for this specific modal instance
    const handleBackdropClick = (e) => {
        if (e.target === modal) {
            console.log('Backdrop clicked, closing modal');
            modal.style.display = 'none';
            resetForm('postForm');
            modal.removeEventListener('click', handleBackdropClick);
        }
    };

    // Remove any existing backdrop handlers and add new one
    modal.removeEventListener('click', modal._backdropHandler);
    modal.addEventListener('click', handleBackdropClick);
    modal._backdropHandler = handleBackdropClick;

    // Prevent modal content clicks from closing modal
    const modalContent = modal.querySelector('.modal-content');
    if (modalContent) {
        modalContent.addEventListener('click', function (e) {
            e.stopPropagation();
        });
    }
}

function closePostModal() {
    document.getElementById('postModal').style.display = 'none';
    resetForm('postForm');
}

function updateCharacterCounters() {
    // Update all character counters in the form
    const titleInput = document.getElementById('postTitle');
    const authorInput = document.getElementById('postAuthor');
    const contentInput = document.getElementById('postContent');

    if (titleInput) {
        const titleCount = document.getElementById('titleCount');
        if (titleCount) titleCount.textContent = titleInput.value.length;
    }

    if (authorInput) {
        const authorCount = document.getElementById('authorCount');
        if (authorCount) authorCount.textContent = authorInput.value.length;
    }

    if (contentInput) {
        const contentCount = document.getElementById('contentCount');
        if (contentCount) contentCount.textContent = contentInput.value.length;
    }
}

async function handlePostSubmit(e) {
    e.preventDefault();

    const submitBtn = document.getElementById('submitPostBtn');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Saving...';
    submitBtn.disabled = true;

    const postId = document.getElementById('postId').value;
    const title = document.getElementById('postTitle').value.trim();
    const author = document.getElementById('postAuthor').value.trim();
    const categoryValue = document.getElementById('postCategory').value;
    const category_id = categoryValue ? parseInt(categoryValue, 10) : null;
    const content = document.getElementById('postContent').value.trim();

    const postData = {
        title,
        author,
        category_id,
        content
    };

    try {
        const url = postId ? `${API_URL}/posts/${postId}` : `${API_URL}/posts`;
        const method = postId ? 'PUT' : 'POST';

        const data = await apiCall(url, {
            method,
            body: JSON.stringify(postData)
        });

        closePostModal();

        // Refresh the appropriate page content
        loadPosts(currentState.currentCategory, currentState.currentPage);

        showNotification(
            postId ? 'Post updated successfully!' : 'Post created successfully!',
            'success'
        );

    } catch (error) {
        console.error('Error saving post:', error);

        // Display form errors if available
        const errorContainer = document.getElementById('formErrors');
        if (errorContainer) {
            errorContainer.innerHTML = `<p>${error.message}</p>`;
            errorContainer.style.display = 'block';
        } else {
            showNotification(error.message, 'error');
        }
    } finally {
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
    }
}

// Category Modal Functions
function openCategoryModal() {
    console.log('Opening category modal');
    const modal = document.getElementById('categoryModal');
    modal.style.display = 'block';
    loadCategoryList();
    resetForm('categoryForm');

    // Set up backdrop click handler for this specific modal instance
    const handleBackdropClick = (e) => {
        if (e.target === modal) {
            console.log('Category modal backdrop clicked, closing modal');
            modal.style.display = 'none';
            resetForm('categoryForm');
            modal.removeEventListener('click', handleBackdropClick);
        }
    };

    // Remove any existing backdrop handlers and add new one
    modal.removeEventListener('click', modal._backdropHandler);
    modal.addEventListener('click', handleBackdropClick);
    modal._backdropHandler = handleBackdropClick;

    // Prevent modal content clicks from closing modal
    const modalContent = modal.querySelector('.modal-content');
    if (modalContent) {
        modalContent.addEventListener('click', function (e) {
            e.stopPropagation();
        });
    }
}

async function loadCategoryList() {
    const container = document.getElementById('categoryList');
    if (!container) return;

    container.innerHTML = '<div class="loading">Loading categories...</div>';

    try {
        const data = await apiCall(`${API_URL}/categories`);
        updateCategoryList(data.categories);
    } catch (error) {
        console.error('Error loading categories:', error);
        container.innerHTML = '<div class="error">Error loading categories</div>';
    }
}

async function handleCategorySubmit(e) {
    e.preventDefault();

    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Adding...';
    submitBtn.disabled = true;

    const name = document.getElementById('categoryName').value.trim();

    try {
        await apiCall(`${API_URL}/categories`, {
            method: 'POST',
            body: JSON.stringify({ name })
        });

        resetForm('categoryForm');
        await loadCategoryList();

        // Refresh categories in other parts of the app
        await loadCategories();

        showNotification('Category created successfully!', 'success');

    } catch (error) {
        console.error('Error creating category:', error);

        const errorContainer = document.getElementById('categoryFormErrors');
        if (errorContainer) {
            errorContainer.innerHTML = `<p>${error.message}</p>`;
            errorContainer.style.display = 'block';
        } else {
            showNotification(error.message, 'error');
        }
    } finally {
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
    }
}

async function deleteCategory(categoryId, categoryName) {
    if (!confirm(`Are you sure you want to delete the category "${categoryName}"?`)) {
        return;
    }

    try {
        await apiCall(`${API_URL}/categories/${categoryId}`, {
            method: 'DELETE'
        });

        await loadCategoryList();

        // Refresh categories in other parts of the app
        await loadCategories();

        showNotification('Category deleted successfully!', 'success');

    } catch (error) {
        console.error('Error deleting category:', error);
        showNotification(error.message, 'error');
    }
}

// Character Counter Setup
function setupCharacterCounters() {
    // Post form counters
    const postTitle = document.getElementById('postTitle');
    const postAuthor = document.getElementById('postAuthor');
    const postContent = document.getElementById('postContent');
    const categoryName = document.getElementById('categoryName');

    if (postTitle) {
        postTitle.addEventListener('input', updateCharacterCounters);
    }
    if (postAuthor) {
        postAuthor.addEventListener('input', updateCharacterCounters);
    }
    if (postContent) {
        postContent.addEventListener('input', updateCharacterCounters);
    }
    if (categoryName) {
        categoryName.addEventListener('input', function () {
            const counter = document.getElementById('categoryNameCount');
            if (counter) counter.textContent = this.value.length;
        });
    }
}

// Modal Event Handlers
function setupModalHandlers() {
    console.log('Setting up modal handlers');

    // Close modals with close button
    document.querySelectorAll('.close').forEach(closeBtn => {
        closeBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            console.log('Close button clicked');
            const modal = closeBtn.closest('.modal');
            if (modal) {
                modal.style.display = 'none';
                resetForm('postForm');
                resetForm('categoryForm');
            }
        });
    });

    // Close modals on escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            const modals = document.querySelectorAll('.modal');
            modals.forEach(modal => {
                if (modal.style.display === 'block') {
                    modal.style.display = 'none';
                    resetForm('postForm');
                    resetForm('categoryForm');
                }
            });
        }
    });
}

// Initialize the application
function initializeApp() {
    setupModalHandlers();
    setupCharacterCounters();

    // Set up form submissions
    const postForm = document.getElementById('postForm');
    const categoryForm = document.getElementById('categoryForm');

    if (postForm) {
        postForm.addEventListener('submit', handlePostSubmit);
    }

    if (categoryForm) {
        categoryForm.addEventListener('submit', handleCategorySubmit);
    }

    console.log('Mini Blog application initialized');
}

// Export functions for use in HTML inline scripts
window.openPostModal = openPostModal;
window.closePostModal = closePostModal;
window.handlePostSubmit = handlePostSubmit;
window.openCategoryModal = openCategoryModal;
window.handleCategorySubmit = handleCategorySubmit;
window.deleteCategory = deleteCategory;
window.loadPosts = loadPosts;
window.loadCategories = loadCategories;
window.escapeHtml = escapeHtml;
window.formatDate = formatDate;
window.truncateText = truncateText;
window.formatContent = formatContent;
window.showNotification = showNotification;
window.initializeApp = initializeApp;

// Initialize when script loads - but don't auto-setup modal handlers
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        setupCharacterCounters();
        // Set up form submissions
        const postForm = document.getElementById('postForm');
        const categoryForm = document.getElementById('categoryForm');

        if (postForm) {
            postForm.addEventListener('submit', handlePostSubmit);
        }

        if (categoryForm) {
            categoryForm.addEventListener('submit', handleCategorySubmit);
        }
        console.log('Script.js initialized');
    });
} else {
    setupCharacterCounters();
}