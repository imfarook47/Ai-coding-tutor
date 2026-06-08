// ─────────────────────────────────────────────
//  State
//  currentChatId === null  →  Welcome screen
//  currentChatId === <id>  →  That chat is open
// ─────────────────────────────────────────────
const chatContainer = document.getElementById("chat-container");
const chatList      = document.getElementById("chat-list");

let chats         = JSON.parse(localStorage.getItem("allChats")) || [];
let currentChatId = null;   // null = welcome / idle state

// ─────────────────────────────────────────────
//  Persistence
// ─────────────────────────────────────────────
function saveChats() {
    localStorage.setItem("allChats", JSON.stringify(chats));
}

// ─────────────────────────────────────────────
//  Escape user text before injecting into HTML
//  Prevents XSS via crafted messages
// ─────────────────────────────────────────────
function escapeHtml(text) {
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// ─────────────────────────────────────────────
//  Welcome screen
//  Does NOT touch chats[] or localStorage.
//  Sets currentChatId = null so the sidebar
//  knows no chat is "active".
// ─────────────────────────────────────────────
function showWelcome() {
    currentChatId = null;

    chatContainer.innerHTML = `
        <div class="ai-message welcome-message">
            <h2>👋 Welcome!</h2>
            <p>Ask me anything about programming.</p>
            <ul>
                <li>Python</li>
                <li>Java</li>
                <li>C / C++</li>
                <li>JavaScript</li>
                <li>HTML &amp; CSS</li>
                <li>SQL</li>
                <li>Data Structures</li>
                <li>Algorithms</li>
            </ul>
            <p class="welcome-hint">
                Click <strong>+ New Chat</strong> to begin,
                or select a previous chat from the sidebar.
            </p>
        </div>
    `;

    renderSidebar();   // re-render so no item is highlighted as active
}

// ─────────────────────────────────────────────
//  Sidebar
//  Pure render — reads state, writes DOM only.
//  No side-effects on chats[] or currentChatId.
// ─────────────────────────────────────────────
function renderSidebar() {
    chatList.innerHTML = "";

    chats.forEach(chat => {
        const item = document.createElement("div");
        item.className = "chat-item";
        if (chat.id === currentChatId) {
            item.classList.add("active");
        }

        // Title — clicking loads the chat
        const titleSpan = document.createElement("span");
        titleSpan.className = "chat-item-title";
        titleSpan.innerText = chat.title;
        titleSpan.onclick = () => loadChat(chat.id);

        // Delete button — clicking deletes the chat
        const deleteBtn = document.createElement("button");
        deleteBtn.className = "chat-delete-btn";
        deleteBtn.innerHTML = "🗑️";
        deleteBtn.title = "Delete chat";
        deleteBtn.onclick = (e) => {
            e.stopPropagation();    // don't trigger titleSpan.onclick
            deleteChat(chat.id);
        };

        item.appendChild(titleSpan);
        item.appendChild(deleteBtn);
        chatList.appendChild(item);
    });
}

// ─────────────────────────────────────────────
//  Load a saved chat into the container.
//  Handles: setting currentChatId, rendering
//  content, re-highlighting, re-attaching
//  copy buttons, scrolling, sidebar update.
// ─────────────────────────────────────────────
function loadChat(chatId) {
    const chat = chats.find(c => c.id === chatId);
    if (!chat) return;

    currentChatId = chatId;
    chatContainer.innerHTML = chat.content || "";

    // Re-apply syntax highlighting to saved code blocks
    chatContainer.querySelectorAll("pre code").forEach(block => {
        hljs.highlightElement(block);
    });

    // Re-attach copy buttons (guard inside addCopyButtons prevents duplicates)
    addCopyButtons();

    // Scroll to the latest message
    chatContainer.scrollTop = chatContainer.scrollHeight;

    // Update sidebar so the correct item is highlighted
    renderSidebar();
}

// ─────────────────────────────────────────────
//  Create a new blank chat and open it.
//  Welcome HTML is NOT stored in chat.content.
// ─────────────────────────────────────────────
function createNewChat() {
    const chat = {
        id:      Date.now(),
        title:   "New Chat",
        content: ""          // starts empty — welcome HTML is never persisted
    };

    chats.unshift(chat);
    saveChats();

    // loadChat handles setting currentChatId + renderSidebar
    loadChat(chat.id);

    // chat.content is "" so the container will be blank —
    // the user sees a clean empty chat ready for input.
}

// ─────────────────────────────────────────────
//  Delete a chat by id
// ─────────────────────────────────────────────
function deleteChat(chatId) {
    chats = chats.filter(c => c.id !== chatId);
    saveChats();

    if (chatId === currentChatId) {
        // The active chat was deleted
        if (chats.length > 0) {
            loadChat(chats[0].id);      // open the next available chat
        } else {
            showWelcome();              // no chats left → welcome screen
        }
    } else {
        // A background chat was deleted — just refresh the sidebar
        renderSidebar();
    }
}

// ─────────────────────────────────────────────
//  Persist the current container state
//  into the active chat object + localStorage.
//  Called after every message (user + AI).
// ─────────────────────────────────────────────
function updateCurrentChat() {
    if (currentChatId === null) return;   // on welcome screen, nothing to save

    const chat = chats.find(c => c.id === currentChatId);
    if (!chat) return;

    chat.content = chatContainer.innerHTML;
    saveChats();
}

// ─────────────────────────────────────────────
//  Copy-code buttons
//  Guard prevents double-adding on re-render.
// ─────────────────────────────────────────────
function addCopyButtons() {
    chatContainer.querySelectorAll("pre").forEach(pre => {
        if (pre.querySelector(".copy-btn")) return;   // already has one

        const btn = document.createElement("button");
        btn.className = "copy-btn";
        btn.innerText = "Copy";

        btn.onclick = () => {
            const code = pre.querySelector("code");
            if (!code) return;

            navigator.clipboard.writeText(code.innerText).then(() => {
                btn.innerText = "Copied!";
                setTimeout(() => { btn.innerText = "Copy"; }, 1500);
            });
        };

        pre.appendChild(btn);
    });
}

// ─────────────────────────────────────────────
//  Scroll container to the bottom
// ─────────────────────────────────────────────
function scrollToBottom() {
    chatContainer.scrollTop = chatContainer.scrollHeight;
}

// ─────────────────────────────────────────────
//  Ask question
// ─────────────────────────────────────────────
async function askQuestion() {
    const textarea = document.getElementById("question");
    const mode     = document.getElementById("mode").value;
    const question = textarea.value.trim();

    if (!question) return;

    // If on the welcome screen, silently create a new chat first
    if (currentChatId === null) {
        createNewChat();
    }

    // Auto-title the chat from the first message
    const currentChat = chats.find(c => c.id === currentChatId);
    if (currentChat && currentChat.title === "New Chat") {
        currentChat.title = question.substring(0, 30);
        renderSidebar();
        saveChats();
    }

    // Append user message — escape input to prevent XSS
    chatContainer.innerHTML += `
        <div class="user-message">
            <strong>${escapeHtml(mode.toUpperCase())}</strong><br>
            ${escapeHtml(question)}
        </div>
    `;

    updateCurrentChat();

    // Reset textarea
    textarea.value = "";
    textarea.style.height = "55px";

    // Show loading indicator
    const loadingEl = document.getElementById("loading");
    loadingEl.style.display = "block";

    try {
        const response = await fetch("/ask", {
            method:  "POST",
            headers: { "Content-Type": "application/json" },
            body:    JSON.stringify({ question, mode })
        });

        if (!response.ok) {
            throw new Error(`Server error: ${response.status}`);
        }

        const data = await response.json();

        chatContainer.innerHTML += `
            <div class="ai-message">
                ${marked.parse(data.answer)}
            </div>
        `;

        // Highlight new code blocks
        chatContainer.querySelectorAll("pre code").forEach(block => {
            hljs.highlightElement(block);
        });

        addCopyButtons();
        updateCurrentChat();

    } catch (error) {
        console.error("AI request failed:", error);

        chatContainer.innerHTML += `
            <div class="ai-message error-message">
                ❌ Error connecting to AI model. Please try again.
            </div>
        `;

        updateCurrentChat();
    }

    loadingEl.style.display = "none";
    scrollToBottom();
}

// ─────────────────────────────────────────────
//  Bootstrap
// ─────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
    const textarea = document.getElementById("question");

    // Always show the welcome screen on page load.
    // Existing chats are visible in the sidebar via renderSidebar()
    // called inside showWelcome() — no chat is auto-opened.
    showWelcome();

    // Auto-grow textarea
    textarea.addEventListener("input", () => {
        textarea.style.height = "auto";
        textarea.style.height = textarea.scrollHeight + "px";
    });

    // Enter to send (Shift+Enter = new line)
    textarea.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            askQuestion();
        }
    });

    // New Chat button
    document.getElementById("new-chat").addEventListener("click", createNewChat);
});
