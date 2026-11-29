const STORAGE_CHATS_KEY = "dsa_instructor_chats_v1";
const STORAGE_ACTIVE_KEY = "dsa_instructor_active_chat_v1";

const sidebar = document.getElementById("sidebar");
const sidebarBackdrop = document.getElementById("sidebarBackdrop");
const menuToggleBtn = document.getElementById("menuToggleBtn");
const closeSidebarBtn = document.getElementById("closeSidebarBtn");
const newChatBtn = document.getElementById("newChatBtn");
const clearAllBtn = document.getElementById("clearAllBtn");
const clearChatBtn = document.getElementById("clearChatBtn");
const chatHistoryList = document.getElementById("chatHistoryList");
const currentChatTitle = document.getElementById("currentChatTitle");
const modelBadge = document.getElementById("modelBadge");
const chatContainer = document.getElementById("chatContainer");
const welcomeScreen = document.getElementById("welcomeScreen");
const messagesList = document.getElementById("messagesList");
const chatForm = document.getElementById("chatForm");
const messageInput = document.getElementById("messageInput");
const sendBtn = document.getElementById("sendBtn");

let chats = [];
let activeChatId = null;
let isGenerating = false;

function generateId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function createEmptyChat() {
  return {
    id: generateId(),
    title: "New DSA Session",
    interactionId: null,
    messages: [],
    updatedAt: Date.now(),
  };
}

function loadState() {
  try {
    const rawChats = localStorage.getItem(STORAGE_CHATS_KEY);
    const parsed = rawChats ? JSON.parse(rawChats) : [];
    chats = Array.isArray(parsed) && parsed.length ? parsed : [createEmptyChat()];
  } catch {
    chats = [createEmptyChat()];
  }

  const savedActive = localStorage.getItem(STORAGE_ACTIVE_KEY);
  const exists = chats.some((c) => c.id === savedActive);
  activeChatId = exists ? savedActive : chats[0].id;
  saveState();
}

function saveState() {
  localStorage.setItem(STORAGE_CHATS_KEY, JSON.stringify(chats));
  localStorage.setItem(STORAGE_ACTIVE_KEY, activeChatId);
}

function getActiveChat() {
  return chats.find((c) => c.id === activeChatId) || chats[0];
}

function configureMarkdown() {
  if (typeof marked !== "undefined") {
    marked.setOptions({
      gfm: true,
      breaks: true,
    });
  }
}

function escapeHtml(str) {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderMarkdown(markdownText) {
  if (typeof marked === "undefined" || typeof DOMPurify === "undefined") {
    return `<p>${escapeHtml(markdownText).replace(/\n/g, "<br>")}</p>`;
  }
  const rawHtml = marked.parse(markdownText);
  return DOMPurify.sanitize(rawHtml);
}

function enhanceCodeBlocks(container) {
  const preBlocks = container.querySelectorAll("pre");

  preBlocks.forEach((pre) => {
    if (pre.parentElement?.classList.contains("code-block-wrapper")) return;

    const codeEl = pre.querySelector("code");
    const rawCode = codeEl ? codeEl.textContent : pre.textContent;

    let detectedLang = "code";
    if (codeEl) {
      const langClass = Array.from(codeEl.classList).find((cls) =>
        cls.startsWith("language-")
      );
      if (langClass) {
        detectedLang = langClass.replace("language-", "");
      } else if (
        rawCode.includes("#include") ||
        rawCode.includes("std::") ||
        rawCode.includes("vector<")
      ) {
        detectedLang = "cpp";
        codeEl.classList.add("language-cpp");
      }

      if (typeof hljs !== "undefined") {
        hljs.highlightElement(codeEl);
      }
    }

    const displayLang =
      detectedLang === "cpp" || detectedLang === "c++" ? "C++17" : detectedLang;

    const wrapper = document.createElement("div");
    wrapper.className = "code-block-wrapper";

    const header = document.createElement("div");
    header.className = "code-block-header";

    const langSpan = document.createElement("span");
    langSpan.className = "code-lang-badge";
    langSpan.textContent = displayLang;

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "copy-code-btn";
    copyBtn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <rect x="9" y="9" width="13" height="13" rx="2"></rect>
        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
      </svg>
      <span>Copy</span>
    `;

    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(rawCode);
        copyBtn.classList.add("copied");
        copyBtn.querySelector("span").textContent = "Copied!";
        setTimeout(() => {
          copyBtn.classList.remove("copied");
          copyBtn.querySelector("span").textContent = "Copy";
        }, 1800);
      } catch {
        copyBtn.querySelector("span").textContent = "Failed";
      }
    });

    header.append(langSpan, copyBtn);
    pre.parentNode.insertBefore(wrapper, pre);
    wrapper.append(header, pre);
  });
}

function renderSidebar() {
  chatHistoryList.innerHTML = "";

  const sorted = [...chats].sort((a, b) => b.updatedAt - a.updatedAt);

  if (!sorted.length) {
    const empty = document.createElement("li");
    empty.className = "history-empty";
    empty.textContent = "No conversations yet.";
    chatHistoryList.appendChild(empty);
    return;
  }

  sorted.forEach((chat) => {
    const li = document.createElement("li");
    li.className = `history-item${chat.id === activeChatId ? " active" : ""}`;

    const selectBtn = document.createElement("button");
    selectBtn.type = "button";
    selectBtn.className = "history-select-btn";
    selectBtn.textContent = chat.title || "New DSA Session";
    selectBtn.title = chat.title || "New DSA Session";
    selectBtn.addEventListener("click", () => {
      if (isGenerating) return;
      activeChatId = chat.id;
      saveState();
      renderAll();
      closeMobileSidebar();
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "history-delete-btn";
    delBtn.setAttribute("aria-label", `Delete ${chat.title}`);
    delBtn.title = "Delete chat";
    delBtn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M18 6L6 18M6 6l12 12" />
      </svg>
    `;
    delBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (isGenerating) return;
      deleteChat(chat.id);
    });

    li.append(selectBtn, delBtn);
    chatHistoryList.appendChild(li);
  });
}

function appendMessageElement(msg, retryHandler = null) {
  const row = document.createElement("div");
  row.className = `message-row ${msg.role}`;

  if (msg.role === "assistant" || msg.role === "error") {
    const avatar = document.createElement("div");
    avatar.className = `avatar ${msg.role}`;
    avatar.textContent = msg.role === "assistant" ? "DSA" : "!";
    row.appendChild(avatar);
  }

  const bubble = document.createElement("div");
  bubble.className = "message-bubble";

  if (msg.role === "user") {
    bubble.textContent = msg.content;
  } else if (msg.role === "assistant") {
    bubble.classList.add("markdown-body");
    bubble.innerHTML = renderMarkdown(msg.content);
    enhanceCodeBlocks(bubble);
  } else if (msg.role === "error") {
    const errText = document.createElement("div");
    errText.textContent = msg.content;
    bubble.appendChild(errText);

    if (retryHandler) {
      const retryBtn = document.createElement("button");
      retryBtn.type = "button";
      retryBtn.className = "retry-btn";
      retryBtn.textContent = "Retry";
      retryBtn.addEventListener("click", retryHandler);
      bubble.appendChild(retryBtn);
    }
  }

  row.appendChild(bubble);
  messagesList.appendChild(row);
  return row;
}

function showLoadingIndicator() {
  const row = document.createElement("div");
  row.id = "loadingRow";
  row.className = "message-row assistant";

  const avatar = document.createElement("div");
  avatar.className = "avatar assistant";
  avatar.textContent = "DSA";

  const bubble = document.createElement("div");
  bubble.className = "message-bubble loading-bubble";
  bubble.innerHTML = `
    <div class="typing-dots" aria-hidden="true">
      <span></span><span></span><span></span>
    </div>
    <span>Analyzing problem &amp; drafting response...</span>
  `;

  row.append(avatar, bubble);
  messagesList.appendChild(row);
  scrollToBottom();
}

function removeLoadingIndicator() {
  document.getElementById("loadingRow")?.remove();
}

function scrollToBottom() {
  requestAnimationFrame(() => {
    chatContainer.scrollTop = chatContainer.scrollHeight;
  });
}

function renderActiveChat() {
  const chat = getActiveChat();
  currentChatTitle.textContent = chat.title || "New DSA Session";
  messagesList.innerHTML = "";

  if (!chat.messages.length) {
    welcomeScreen.style.display = "block";
  } else {
    welcomeScreen.style.display = "none";
    chat.messages.forEach((msg) => appendMessageElement(msg));
    scrollToBottom();
  }
}

function renderAll() {
  renderSidebar();
  renderActiveChat();
}

function deleteChat(chatId) {
  chats = chats.filter((c) => c.id !== chatId);
  if (!chats.length) {
    chats = [createEmptyChat()];
  }
  if (activeChatId === chatId || !chats.some((c) => c.id === activeChatId)) {
    activeChatId = chats[0].id;
  }
  saveState();
  renderAll();
}

function handleNewChat() {
  if (isGenerating) return;
  const active = getActiveChat();
  if (active && active.messages.length === 0) {
    messageInput.focus();
    closeMobileSidebar();
    return;
  }

  const fresh = createEmptyChat();
  chats.unshift(fresh);
  activeChatId = fresh.id;
  saveState();
  renderAll();
  messageInput.focus();
  closeMobileSidebar();
}

function handleClearCurrentChat() {
  if (isGenerating) return;
  const chat = getActiveChat();
  chat.messages = [];
  chat.interactionId = null;
  chat.title = "New DSA Session";
  chat.updatedAt = Date.now();
  saveState();
  renderAll();
  messageInput.focus();
}

function handleClearAllChats() {
  if (isGenerating) return;
  const fresh = createEmptyChat();
  chats = [fresh];
  activeChatId = fresh.id;
  saveState();
  renderAll();
  closeMobileSidebar();
}

function autoResizeInput() {
  messageInput.style.height = "auto";
  messageInput.style.height = `${Math.min(messageInput.scrollHeight, 180)}px`;
  sendBtn.disabled = isGenerating || !messageInput.value.trim();
}

async function sendPrompt(promptText, isRetry = false) {
  const trimmed = promptText.trim();
  if (!trimmed || isGenerating) return;

  const chat = getActiveChat();
  isGenerating = true;
  sendBtn.disabled = true;

  if (!isRetry) {
    if (chat.messages.length === 0) {
      chat.title = trimmed.length > 42 ? `${trimmed.slice(0, 42)}...` : trimmed;
    }
    const userMsg = { role: "user", content: trimmed, timestamp: Date.now() };
    chat.messages.push(userMsg);
    chat.updatedAt = Date.now();
    saveState();

    welcomeScreen.style.display = "none";
    appendMessageElement(userMsg);
    renderSidebar();
    currentChatTitle.textContent = chat.title;

    messageInput.value = "";
    autoResizeInput();
  }

  showLoadingIndicator();

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: trimmed,
        previousInteractionId: chat.interactionId,
      }),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data?.error || `Server responded with status ${response.status}`);
    }

    removeLoadingIndicator();

    if (data.interactionId) {
      chat.interactionId = data.interactionId;
    }

    const aiMsg = {
      role: "assistant",
      content: data.reply,
      timestamp: Date.now(),
    };
    chat.messages.push(aiMsg);
    chat.updatedAt = Date.now();
    saveState();

    appendMessageElement(aiMsg);
    scrollToBottom();
  } catch (err) {
    removeLoadingIndicator();
    const errorRow = appendMessageElement(
      {
        role: "error",
        content: err?.message || "Network error while contacting the DSA Instructor.",
      },
      () => {
        errorRow.remove();
        sendPrompt(trimmed, true);
      }
    );
    scrollToBottom();
  } finally {
    isGenerating = false;
    autoResizeInput();
    messageInput.focus();
  }
}

function openMobileSidebar() {
  sidebar.classList.add("open");
  sidebarBackdrop.classList.add("visible");
}

function closeMobileSidebar() {
  sidebar.classList.remove("open");
  sidebarBackdrop.classList.remove("visible");
}

function toggleSidebar() {
  if (window.innerWidth <= 768) {
    if (sidebar.classList.contains("open")) {
      closeMobileSidebar();
    } else {
      openMobileSidebar();
    }
  } else {
    sidebar.classList.toggle("collapsed");
  }
}

async function fetchModelInfo() {
  try {
    const res = await fetch("/api/health");
    if (!res.ok) return;
    const data = await res.json();
    if (data?.model) {
      modelBadge.textContent = data.model;
    }
  } catch {
    // Keep default label
  }
}

function bindEvents() {
  chatForm.addEventListener("submit", (e) => {
    e.preventDefault();
    sendPrompt(messageInput.value);
  });

  messageInput.addEventListener("input", autoResizeInput);

  messageInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!sendBtn.disabled) {
        sendPrompt(messageInput.value);
      }
    }
  });

  document.querySelectorAll(".starter-card").forEach((card) => {
    card.addEventListener("click", () => {
      const prompt = card.getAttribute("data-prompt");
      if (prompt) sendPrompt(prompt);
    });
  });

  newChatBtn.addEventListener("click", handleNewChat);
  clearChatBtn.addEventListener("click", handleClearCurrentChat);
  clearAllBtn.addEventListener("click", handleClearAllChats);
  menuToggleBtn.addEventListener("click", toggleSidebar);
  closeSidebarBtn.addEventListener("click", closeMobileSidebar);
  sidebarBackdrop.addEventListener("click", closeMobileSidebar);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeMobileSidebar();
  });
}

// Initialize
configureMarkdown();
loadState();
renderAll();
bindEvents();
fetchModelInfo();
autoResizeInput();