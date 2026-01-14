import { initGithub, getUserData, saveUserData } from './services/githubService.js';
import { initAI, askMentor } from './services/aiService.js';
import { marked } from 'marked';

// User State
let currentUser = null;
let notes = [];
let currentNoteId = null;

// DOM Elements
const loginView = document.getElementById('login-view');
const dashboardView = document.getElementById('dashboard-view');
const loginForm = document.getElementById('login-form');
const notesGrid = document.getElementById('notes-grid');
const searchInput = document.getElementById('search-input');
const categoryFilter = document.getElementById('category-filter');
const editorPanel = document.getElementById('editor-panel');
const aiPanel = document.getElementById('ai-panel');
const noteForm = document.getElementById('note-form');
const chatHistory = document.getElementById('chat-history');
const chatForm = document.getElementById('chat-form');
const statusIndicator = document.getElementById('status-indicator');

// --- AUTH & INIT ---
// Check if we have credentials saved
window.addEventListener('DOMContentLoaded', async () => {
    const saved = localStorage.getItem('mindforge_creds');
    if (saved) {
        const creds = JSON.parse(saved);
        // Pre-fill form
        document.getElementById('username-input').value = creds.username;
        document.getElementById('github-token-input').value = creds.token;
        document.getElementById('repo-input').value = creds.repo;
        document.getElementById('ai-key-input').value = creds.aiKey;

        // Auto-login attempt
        // await performLogin(creds); // Optional: Auto-login
    }
});

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const creds = {
        username: document.getElementById('username-input').value.trim(),
        token: document.getElementById('github-token-input').value.trim(),
        repo: document.getElementById('repo-input').value.trim(),
        aiKey: document.getElementById('ai-key-input').value.trim()
    };

    if (!creds.username || !creds.token || !creds.repo || !creds.aiKey) return;

    await performLogin(creds);
});

async function performLogin(creds) {
    try {
        const btn = loginForm.querySelector('button');
        const originalText = btn.textContent;
        btn.textContent = "Connecting...";
        btn.disabled = true;

        // Init Services
        initGithub(creds.token, creds.username, creds.repo);
        initAI(creds.aiKey);

        // Fetch User Data
        const userData = await getUserData(creds.username);

        // Save success
        localStorage.setItem('mindforge_creds', JSON.stringify(creds));

        currentUser = userData;
        notes = userData.notes || [];

        enterDashboard();

    } catch (error) {
        alert('Connection failed: ' + error.message);
        localStorage.removeItem('mindforge_creds'); // Clear bad creds
    } finally {
        const btn = loginForm.querySelector('button');
        btn.textContent = "Connect Workspace";
        btn.disabled = false;
    }
}

document.getElementById('btn-logout').addEventListener('click', () => {
    if (confirm('Unlink workspace? This removes credentials from this browser.')) {
        localStorage.removeItem('mindforge_creds');
        location.reload();
    }
});

function enterDashboard() {
    loginView.classList.replace('active', 'hidden');
    dashboardView.classList.replace('hidden', 'active');
    document.getElementById('user-display').textContent = currentUser.username;
    renderNotes();
}

// --- NOTES ---
function renderNotes() {
    const filterText = searchInput.value.toLowerCase();
    const filterCat = categoryFilter.value;

    const filtered = notes.filter(n => {
        const matchText = n.title.toLowerCase().includes(filterText) || n.content.toLowerCase().includes(filterText) || (n.tags && n.tags.join(' ').toLowerCase().includes(filterText));
        const matchCat = filterCat === 'all' || n.category === filterCat;
        return matchText && matchCat;
    });

    notesGrid.innerHTML = filtered.map(n => `
        <div class="note-card ${n.category === 'mentoring' ? 'mentoring' : ''}" onclick="window.selectNote('${n.id}')">
            <h3 class="note-title">${n.title}</h3>
            <p class="note-preview">${n.content}</p>
            <div class="note-meta">
                <span class="tag">${n.category}</span>
                ${(n.tags || []).map(t => `<span class="tag">#${t}</span>`).join('')}
            </div>
        </div>
    `).join('');
}

window.selectNote = (id) => {
    currentNoteId = id;
    const note = notes.find(n => n.id === id);
    if (!note) return;

    fillEditor(note);
    showEditor();
};

function fillEditor(note) {
    document.getElementById('note-title').value = note ? note.title : '';
    document.getElementById('note-content').value = note ? note.content : '';
    document.getElementById('note-category').value = note ? note.category : 'gamedev';
    document.getElementById('note-tags').value = note ? (note.tags || []).join(', ') : '';
}

document.getElementById('btn-new-note').addEventListener('click', () => {
    currentNoteId = null;
    fillEditor(null);
    showEditor();
});

noteForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    // UI Feedback
    statusIndicator.textContent = 'Saving...';
    statusIndicator.className = 'status-badge syncing';

    const noteData = {
        title: document.getElementById('note-title').value,
        content: document.getElementById('note-content').value,
        category: document.getElementById('note-category').value,
        tags: document.getElementById('note-tags').value.split(',').map(t => t.trim()).filter(t => t),
        id: currentNoteId || Date.now().toString(),
        createdAt: currentNoteId ? undefined : new Date().toISOString(), // Only set on new
        updatedAt: new Date().toISOString()
    };

    try {
        // Optimistic UI Update
        if (currentNoteId) {
            const idx = notes.findIndex(n => n.id === currentNoteId);
            if (idx !== -1) notes[idx] = { ...notes[idx], ...noteData };
        } else {
            notes.push(noteData);
            currentNoteId = noteData.id;
        }

        currentUser.notes = notes;

        // Persist to GitHub
        await saveUserData(currentUser.username, currentUser);

        statusIndicator.textContent = 'Synced';
        statusIndicator.className = 'status-badge online';

        renderNotes();
    } catch (error) {
        statusIndicator.textContent = 'Error';
        statusIndicator.className = 'status-badge error';
        alert('Failed to sync to GitHub: ' + error.message);
    }
});

// Filters
searchInput.addEventListener('input', renderNotes);
categoryFilter.addEventListener('change', renderNotes);


// --- AI MENTOR ---
document.getElementById('btn-ask-ai').addEventListener('click', () => {
    showAI();
});

document.getElementById('btn-close-ai').addEventListener('click', () => {
    showEditor();
});

chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.getElementById('chat-input');
    const question = input.value.trim();
    if (!question) return;

    addChatMessage('user', question);
    input.value = '';

    const loadingId = addChatMessage('ai', 'Thinking...');

    try {
        // Use current note as context if valid
        const contextNoteId = currentNoteId;
        const contextNote = contextNoteId ? notes.find(n => n.id === contextNoteId) : null;
        const contextNotes = contextNote ? [contextNote] : [];

        const answer = await askMentor(currentUser.username, question, contextNotes);

        // Update loading message
        const loadingEl = document.querySelector(`[data-id="${loadingId}"]`);
        if (loadingEl) loadingEl.innerHTML = marked(answer);
        else addChatMessage('ai', answer);

    } catch (error) {
        const loadingEl = document.querySelector(`[data-id="${loadingId}"]`);
        if (loadingEl) loadingEl.textContent = 'Error: ' + error.message;
    }
});

function addChatMessage(role, text) {
    const id = Date.now();
    const div = document.createElement('div');
    div.className = `chat-message ${role}`;
    div.dataset.id = id;
    div.innerHTML = role === 'ai' ? (marked ? marked(text) : text) : text;
    chatHistory.appendChild(div);
    chatHistory.scrollTop = chatHistory.scrollHeight;
    return id;
}

// Panel Switching
function showEditor() {
    editorPanel.classList.replace('hidden', 'active');
    aiPanel.classList.replace('active', 'hidden');
}
function showAI() {
    editorPanel.classList.replace('active', 'hidden');
    aiPanel.classList.replace('hidden', 'active');
}
