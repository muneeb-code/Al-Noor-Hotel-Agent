/**
 * Al Noor Grand Hotel & Suites — Chatbot Page Logic
 * Connects to the n8n Chat Trigger webhook using session continuity in
 * localStorage, safe markdown rendering (XSS-protected), timeout & retry.
 */
(function () {
  "use strict";

  const STORAGE_KEYS = {
    sessionId: "alnoor_chat_session_id",
    history: "alnoor_chat_history"
  };

  const REQUEST_TIMEOUT_MS = 60000;

  const SUGGESTION_CHIPS = [
    "Show available rooms",
    "I want to book a room",
    "Check my booking",
    "Hotel facilities",
    "Cancellation policy"
  ];

  const state = {
    sessionId: "",
    messages: [],
    isSending: false,
    activeAbortController: null,
    lastFailedText: null
  };

  const dom = {};

  function cacheDom() {
    dom.brandNames = document.querySelectorAll("[data-hotel-name]");
    dom.messagesEl = document.getElementById("chat-messages");
    dom.chatForm = document.getElementById("chat-form");
    dom.chatInput = document.getElementById("chat-input");
    dom.sendBtn = document.getElementById("send-btn");
    dom.newChatBtn = document.getElementById("new-chat-btn");
    dom.sessionIndicator = document.getElementById("session-indicator");
    dom.sideToggleBtn = document.getElementById("side-toggle-btn");
    dom.sidePanel = document.getElementById("chat-side-panel");
  }

  function getConfig() {
    if (typeof CONFIG !== "undefined" && CONFIG) {
      return CONFIG;
    }
    return {
      HOTEL_NAME: "Al Noor Grand Hotel & Suites",
      CHAT_WEBHOOK_URL: ""
    };
  }

  /* -------------------------------------------------------------------
   * Security & Safe Markdown Rendering
   * Always escape HTML FIRST before converting any markdown tokens.
   * ------------------------------------------------------------------- */
  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function isSafeHttpUrl(url) {
    const trimmed = String(url || "").trim();
    return /^https?:\/\/[^\s<>"']+$/i.test(trimmed);
  }

  function renderInlineMarkdown(escapedLine) {
    const placeholders = [];

    function stash(html) {
      const token = "\u0000LINK" + placeholders.length + "\u0000";
      placeholders.push(html);
      return token;
    }

    // Inline code spans (protect contents from bold/link parsing)
    let text = escapedLine.replace(/`([^`]+)`/g, function (_m, code) {
      return stash("<code>" + code + "</code>");
    });

    // Markdown links: [label](https://...)
    text = text.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, function (_m, label, url) {
      const unescapedUrl = url.replace(/&amp;/g, "&");
      if (!isSafeHttpUrl(unescapedUrl)) return label;
      return stash(
        '<a href="' + escapeHtml(unescapedUrl) + '" target="_blank" rel="noopener noreferrer">' + label + "</a>"
      );
    });

    // Bare URLs: https://... or http://...
    text = text.replace(/(^|\s)(https?:\/\/[^\s<]+)/g, function (_m, prefix, rawUrl) {
      let cleanUrl = rawUrl;
      let trailing = "";
      while (/[.,;:!?)]$/.test(cleanUrl)) {
        trailing = cleanUrl.slice(-1) + trailing;
        cleanUrl = cleanUrl.slice(0, -1);
      }
      const unescapedUrl = cleanUrl.replace(/&amp;/g, "&");
      if (!isSafeHttpUrl(unescapedUrl)) return _m;
      return (
        prefix +
        stash('<a href="' + escapeHtml(unescapedUrl) + '" target="_blank" rel="noopener noreferrer">' + cleanUrl + "</a>") +
        trailing
      );
    });

    // Bold (**text** or __text__)
    text = text.replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>");
    text = text.replace(/__([^_\n]+)__/g, "<strong>$1</strong>");

    // Italic (*text*)
    text = text.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1<em>$2</em>");

    // Restore protected tokens
    for (let i = 0; i < placeholders.length; i++) {
      text = text.replace("\u0000LINK" + i + "\u0000", placeholders[i]);
    }

    return text;
  }

  function renderSafeMarkdown(rawText) {
    const escaped = escapeHtml(rawText).replace(/\r\n/g, "\n");
    const lines = escaped.split("\n");
    const htmlParts = [];
    let listType = null; // "ul" | "ol" | null
    let paragraphLines = [];

    function flushParagraph() {
      if (paragraphLines.length === 0) return;
      htmlParts.push("<p>" + paragraphLines.map(renderInlineMarkdown).join("<br>") + "</p>");
      paragraphLines = [];
    }

    function closeList() {
      if (!listType) return;
      htmlParts.push("</" + listType + ">");
      listType = null;
    }

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();

      if (!trimmed) {
        flushParagraph();
        closeList();
        continue;
      }

      const bulletMatch = trimmed.match(/^(?:[-*•])\s+(.*)$/);
      if (bulletMatch) {
        flushParagraph();
        if (listType !== "ul") {
          closeList();
          htmlParts.push("<ul>");
          listType = "ul";
        }
        htmlParts.push("<li>" + renderInlineMarkdown(bulletMatch[1]) + "</li>");
        continue;
      }

      const orderedMatch = trimmed.match(/^\d+\.\s+(.*)$/);
      if (orderedMatch) {
        flushParagraph();
        if (listType !== "ol") {
          closeList();
          htmlParts.push("<ol>");
          listType = "ol";
        }
        htmlParts.push("<li>" + renderInlineMarkdown(orderedMatch[1]) + "</li>");
        continue;
      }

      const headingMatch = trimmed.match(/^#{1,4}\s+(.*)$/);
      if (headingMatch) {
        flushParagraph();
        closeList();
        htmlParts.push("<p><strong>" + renderInlineMarkdown(headingMatch[1]) + "</strong></p>");
        continue;
      }

      closeList();
      paragraphLines.push(trimmed);
    }

    flushParagraph();
    closeList();

    return htmlParts.join("");
  }

  /* -------------------------------------------------------------------
   * Session & History Storage
   * ------------------------------------------------------------------- */
  function generateSessionId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
      const r = (Math.random() * 16) | 0;
      const v = c === "x" ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  function safeStorageGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (_err) {
      return null;
    }
  }

  function safeStorageSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (_err) {
      // Ignore storage quota or privacy-mode restrictions.
    }
  }

  function safeStorageRemove(key) {
    try {
      window.localStorage.removeItem(key);
    } catch (_err) {
      // Ignore storage errors.
    }
  }

  function loadSessionAndHistory() {
    const savedId = safeStorageGet(STORAGE_KEYS.sessionId);
    if (savedId) {
      state.sessionId = savedId;
    } else {
      state.sessionId = generateSessionId();
      safeStorageSet(STORAGE_KEYS.sessionId, state.sessionId);
    }

    const rawHistory = safeStorageGet(STORAGE_KEYS.history);
    if (rawHistory) {
      try {
        const parsed = JSON.parse(rawHistory);
        if (Array.isArray(parsed)) {
          state.messages = parsed.filter(function (m) {
            return m && (m.role === "user" || m.role === "bot" || m.role === "error") && typeof m.text === "string";
          });
        }
      } catch (_err) {
        state.messages = [];
      }
    }

    updateSessionIndicator();
  }

  function saveHistory() {
    // Only persist user and bot messages (omit transient error rows if desired, or keep them cleanly).
    const toStore = state.messages.filter(function (m) {
      return m.role === "user" || m.role === "bot";
    });
    safeStorageSet(STORAGE_KEYS.history, JSON.stringify(toStore));
  }

  function updateSessionIndicator() {
    if (!dom.sessionIndicator) return;
    dom.sessionIndicator.textContent = "Session " + state.sessionId.slice(0, 8);
  }

  function formatTimestamp(isoString) {
    const date = isoString ? new Date(isoString) : new Date();
    if (isNaN(date.getTime())) return "";
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  /* -------------------------------------------------------------------
   * Rendering
   * ------------------------------------------------------------------- */
  function scrollToBottom() {
    dom.messagesEl.scrollTop = dom.messagesEl.scrollHeight;
  }

  function renderEmptyState() {
    const cfg = getConfig();
    const chipsHtml = SUGGESTION_CHIPS.map(function (chip) {
      return (
        '<button type="button" class="chip-btn" data-chip="' + escapeHtml(chip) + '">' +
          escapeHtml(chip) +
        "</button>"
      );
    }).join("");

    dom.messagesEl.innerHTML =
      '<div class="chat-empty">' +
        '<div class="chat-empty-emblem" aria-hidden="true">' +
          '<svg viewBox="0 0 32 32" fill="none">' +
            '<path d="M16 4L19.8 11.2L27.6 12.4L21.9 18L23.2 25.8L16 22.1L8.8 25.8L10.1 18L4.4 12.4L12.2 11.2L16 4Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>' +
            '<circle cx="16" cy="15.6" r="2.5" fill="currentColor"/>' +
          "</svg>" +
        "</div>" +
        "<h2>Welcome to " + escapeHtml(cfg.HOTEL_NAME) + "</h2>" +
        "<p>I am your Riyadh concierge assistant. Ask me to check room availability, review policies, calculate a stay, or start a reservation.</p>" +
        '<div class="suggestion-chips" aria-label="Quick suggestions">' + chipsHtml + "</div>" +
      "</div>";
  }

  function buildMessageHtml(msg, index) {
    const isUser = msg.role === "user";
    const isError = msg.role === "error";
    const rowClass = isUser ? "msg-row is-user" : (isError ? "msg-row is-bot is-error" : "msg-row is-bot");

    const bodyHtml = isUser
      ? '<div class="msg-content"><p>' + escapeHtml(msg.text).replace(/\n/g, "<br>") + "</p></div>"
      : '<div class="msg-content">' + renderSafeMarkdown(msg.text) + "</div>";

    const retryHtml = isError && msg.retryText
      ? '<button type="button" class="retry-btn" data-retry-index="' + index + '">' +
          '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/>' +
          "</svg>" +
          "<span>Retry</span>" +
        "</button>"
      : "";

    const timeLabel = formatTimestamp(msg.timestamp);
    const authorLabel = isUser ? "You" : (isError ? "Notice" : "Al Noor Assistant");

    return (
      '<div class="' + rowClass + '">' +
        '<div class="msg-bubble">' +
          bodyHtml +
          retryHtml +
        "</div>" +
        '<div class="msg-meta">' +
          "<span>" + escapeHtml(authorLabel) + "</span>" +
          (timeLabel ? '<span aria-hidden="true">·</span><time datetime="' + escapeHtml(msg.timestamp || "") + '">' + escapeHtml(timeLabel) + "</time>" : "") +
        "</div>" +
      "</div>"
    );
  }

  function renderTypingIndicator() {
    return (
      '<div class="msg-row is-bot" id="typing-indicator" aria-label="Assistant is typing">' +
        '<div class="msg-bubble">' +
          '<div class="typing-dots" aria-hidden="true"><span></span><span></span><span></span></div>' +
        "</div>" +
        '<div class="msg-meta"><span>Al Noor Assistant is typing…</span></div>' +
      "</div>"
    );
  }

  function renderMessages() {
    if (state.messages.length === 0 && !state.isSending) {
      renderEmptyState();
      return;
    }

    const html = state.messages.map(buildMessageHtml).join("");
    dom.messagesEl.innerHTML = html + (state.isSending ? renderTypingIndicator() : "");
    scrollToBottom();
  }

  function setSendingState(sending) {
    state.isSending = sending;
    dom.sendBtn.disabled = sending;
    dom.chatInput.disabled = sending;
  }

  function autoResizeTextarea() {
    dom.chatInput.style.height = "auto";
    const nextHeight = Math.min(dom.chatInput.scrollHeight, 140);
    dom.chatInput.style.height = Math.max(nextHeight, 44) + "px";
  }

  /* -------------------------------------------------------------------
   * Webhook Communication (n8n Chat Trigger Format)
   * ------------------------------------------------------------------- */
  function extractReplyText(rawBody) {
    const trimmed = String(rawBody || "").trim();
    if (!trimmed) {
      return "";
    }

    function pickFromObject(obj) {
      if (!obj) return "";
      if (typeof obj === "string") return obj.trim();
      if (Array.isArray(obj)) {
        return obj.length > 0 ? pickFromObject(obj[0]) : "";
      }
      if (typeof obj === "object") {
        if (typeof obj.output === "string" && obj.output.trim()) return obj.output.trim();
        if (typeof obj.text === "string" && obj.text.trim()) return obj.text.trim();
        if (typeof obj.message === "string" && obj.message.trim()) return obj.message.trim();
        if (typeof obj.response === "string" && obj.response.trim()) return obj.response.trim();
        if (typeof obj.reply === "string" && obj.reply.trim()) return obj.reply.trim();
        if (obj.json && typeof obj.json === "object") return pickFromObject(obj.json);
        if (obj.data && typeof obj.data === "object") return pickFromObject(obj.data);
      }
      return "";
    }

    try {
      const parsed = JSON.parse(trimmed);
      return pickFromObject(parsed);
    } catch (_err) {
      // Plain text response from webhook.
      return trimmed;
    }
  }

  async function sendToWebhook(userText, skipAddingUserBubble) {
    if (state.isSending) return;

    const cleanText = String(userText || "").trim();
    if (!cleanText) return;

    const webhookUrl = getConfig().CHAT_WEBHOOK_URL;
    if (!webhookUrl) {
      state.messages.push({
        role: "error",
        text: "Chat webhook URL is not configured in config.js.",
        timestamp: new Date().toISOString(),
        retryText: null
      });
      renderMessages();
      return;
    }

    if (!skipAddingUserBubble) {
      state.messages.push({
        role: "user",
        text: cleanText,
        timestamp: new Date().toISOString()
      });
      saveHistory();
    }

    state.lastFailedText = null;
    setSendingState(true);
    renderMessages();

    const controller = new AbortController();
    state.activeAbortController = controller;
    const timeoutId = setTimeout(function () {
      controller.abort();
    }, REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "sendMessage",
          sessionId: state.sessionId,
          chatInput: cleanText
        }),
        signal: controller.signal
      });

      if (!response.ok) {
        throw new Error("HTTP " + response.status);
      }

      const rawBody = await response.text();
      const reply = extractReplyText(rawBody);

      if (!reply) {
        throw new Error("Empty reply");
      }

      state.messages.push({
        role: "bot",
        text: reply,
        timestamp: new Date().toISOString()
      });
      saveHistory();
    } catch (err) {
      const isTimeout = err && err.name === "AbortError";
      // Ignore abort caused by starting a "New chat".
      if (state.activeAbortController !== controller) {
        return;
      }

      const friendlyMessage = isTimeout
        ? "Sorry, the hotel assistant took too long to respond (60-second timeout). Please try again."
        : "Sorry, I couldn't reach the hotel assistant. Please try again.";

      state.lastFailedText = cleanText;
      state.messages.push({
        role: "error",
        text: friendlyMessage,
        timestamp: new Date().toISOString(),
        retryText: cleanText
      });
    } finally {
      clearTimeout(timeoutId);
      if (state.activeAbortController === controller) {
        state.activeAbortController = null;
      }
      setSendingState(false);
      renderMessages();
      dom.chatInput.focus();
    }
  }

  function startNewChat() {
    if (state.activeAbortController) {
      const prev = state.activeAbortController;
      state.activeAbortController = null;
      prev.abort();
    }

    state.sessionId = generateSessionId();
    state.messages = [];
    state.lastFailedText = null;
    setSendingState(false);

    safeStorageSet(STORAGE_KEYS.sessionId, state.sessionId);
    safeStorageRemove(STORAGE_KEYS.history);

    updateSessionIndicator();
    dom.chatInput.value = "";
    autoResizeTextarea();
    renderMessages();
    dom.chatInput.focus();
  }

  /* -------------------------------------------------------------------
   * Event Binding & Init
   * ------------------------------------------------------------------- */
  function bindEvents() {
    dom.chatForm.addEventListener("submit", function (event) {
      event.preventDefault();
      if (state.isSending) return;
      const text = dom.chatInput.value.trim();
      if (!text) return;
      dom.chatInput.value = "";
      autoResizeTextarea();
      sendToWebhook(text, false);
    });

    dom.chatInput.addEventListener("input", autoResizeTextarea);

    dom.chatInput.addEventListener("keydown", function (event) {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        if (state.isSending) return;
        const text = dom.chatInput.value.trim();
        if (!text) return;
        dom.chatInput.value = "";
        autoResizeTextarea();
        sendToWebhook(text, false);
      }
    });

    dom.messagesEl.addEventListener("click", function (event) {
      const chipBtn = event.target.closest("[data-chip]");
      if (chipBtn && !state.isSending) {
        const prompt = chipBtn.getAttribute("data-chip");
        sendToWebhook(prompt, false);
        return;
      }

      const retryBtn = event.target.closest("[data-retry-index]");
      if (retryBtn && !state.isSending) {
        const idx = parseInt(retryBtn.getAttribute("data-retry-index"), 10);
        const errorMsg = state.messages[idx];
        if (errorMsg && errorMsg.retryText) {
          const retryText = errorMsg.retryText;
          // Remove the error bubble before retrying so the thread stays clean.
          state.messages.splice(idx, 1);
          sendToWebhook(retryText, true);
        }
      }
    });

    dom.newChatBtn.addEventListener("click", startNewChat);

    dom.sideToggleBtn.addEventListener("click", function () {
      const expanded = dom.sideToggleBtn.getAttribute("aria-expanded") === "true";
      dom.sideToggleBtn.setAttribute("aria-expanded", String(!expanded));
      dom.sidePanel.classList.toggle("is-collapsed", expanded);
    });
  }

  function init() {
    cacheDom();
    const cfg = getConfig();

    dom.brandNames.forEach(function (el) {
      el.textContent = cfg.HOTEL_NAME;
    });
    document.title = cfg.HOTEL_NAME + " — Chatbot";

    loadSessionAndHistory();
    renderMessages();
    bindEvents();
    autoResizeTextarea();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
