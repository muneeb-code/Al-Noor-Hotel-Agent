/**
 * Al Noor Grand Hotel & Suites — MCP Services Dashboard Logic
 * Handles static tool catalog rendering, overview stats, category/search
 * filtering, Grid/List layout toggle, URL copy, and read-only tool details.
 */
(function () {
  "use strict";

  const CATEGORIES = ["All", "Knowledge", "Data", "Communication", "Utility", "Search"];

  const ICONS = {
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/></svg>',
    users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    bed: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/></svg>',
    clipboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M9 12h6"/><path d="M9 16h4"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    calculator: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="11" x2="8.01" y2="11"/><line x1="12" y1="11" x2="12.01" y2="11"/><line x1="16" y1="11" x2="16.01" y2="11"/><line x1="8" y1="15" x2="8.01" y2="15"/><line x1="12" y1="15" x2="12.01" y2="15"/><line x1="16" y1="15" x2="16.01" y2="15"/><line x1="8" y1="19" x2="16" y2="19"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
    building: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M8 10h.01"/><path d="M16 10h.01"/><path d="M12 10h.01"/><path d="M8 14h.01"/><path d="M16 14h.01"/><path d="M12 14h.01"/></svg>',
    globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
    arrowRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m13 5 7 7-7 7"/></svg>'
  };

  /**
   * Static tools mirroring the n8n "MCP SERVER WITH RAG" workflow.
   */
  const STATIC_TOOLS = [
    {
      id: "hotel-knowledge-base",
      name: "Hotel Knowledge Base",
      source: "Simple Vector Store, RAG",
      description: "Hotel info, policies, FAQs, room details, packages.",
      category: "Knowledge",
      icon: "book",
      accessLabel: "Knowledge retrieval",
      usage: "Searches curated Al Noor Grand Hotel & Suites documentation using vector retrieval so the assistant answers accurately about check-in/out hours, cancellation rules, spa and dining facilities, and seasonal packages.",
      prompts: [
        "What is your cancellation policy?",
        "What facilities and dining options are available at the hotel?",
        "Tell me about your family suite packages."
      ]
    },
    {
      id: "customers",
      name: "customers",
      source: "Google Sheets, read",
      description: "Customer records.",
      category: "Data",
      icon: "users",
      accessLabel: "Read-only",
      usage: "Looks up existing guest profiles in the connected Google Sheet so the assistant can recognize returning guests and verify contact details during reservation inquiries.",
      prompts: [
        "Can you check if my guest profile is already on file?",
        "Verify the email address linked to my previous stay."
      ]
    },
    {
      id: "rooms",
      name: "rooms",
      source: "Google Sheets, read",
      description: "Room inventory, types, rates, status.",
      category: "Data",
      icon: "bed",
      accessLabel: "Read-only",
      usage: "Reads the live room inventory sheet to report room categories, nightly rates, occupancy capacity, and current availability status.",
      prompts: [
        "Show available rooms for this weekend.",
        "What is the nightly rate for a Deluxe King room?"
      ]
    },
    {
      id: "bookings",
      name: "Bookings",
      source: "Google Sheets, read",
      description: "Booking records and statuses.",
      category: "Data",
      icon: "clipboard",
      accessLabel: "Read-only",
      usage: "Checks reservation records and confirmation statuses stored in Google Sheets when guests ask to review or confirm their stay details.",
      prompts: [
        "Check my booking status for next Friday.",
        "Confirm the check-in date on my reservation."
      ]
    },
    {
      id: "send-a-message",
      name: "Send a message",
      source: "Gmail",
      description: "Sends booking confirmation emails.",
      category: "Communication",
      icon: "mail",
      accessLabel: "Write action",
      usage: "Sends formatted booking confirmations and guest summary messages via Gmail once a reservation or inquiry is confirmed inside the n8n agent workflow.",
      prompts: [
        "Please email me a confirmation summary of my booking.",
        "Send the hotel check-in details to my email address."
      ]
    },
    {
      id: "create-an-event",
      name: "Create an event",
      source: "Google Calendar",
      description: "Creates calendar events.",
      category: "Communication",
      icon: "calendar",
      accessLabel: "Write action",
      usage: "Adds stay check-in/check-out schedules or arranged concierge appointments directly onto Google Calendar from inside n8n.",
      prompts: [
        "Schedule a check-in reminder on the calendar for my arrival.",
        "Add my airport pickup appointment to the calendar."
      ]
    },
    {
      id: "calculator",
      name: "Calculator",
      source: "Built-in utility",
      description: "Totals, nights x rate, meal plan costs.",
      category: "Utility",
      icon: "calculator",
      accessLabel: "Computation",
      usage: "Performs exact arithmetic for multi-night stays, optional breakfast or half-board meal plans, extra guests, and tax/fee totals before quoting guests.",
      prompts: [
        "Calculate the total cost for 3 nights in a Grand Suite with breakfast.",
        "How much extra is half-board for 2 guests over 4 nights?"
      ]
    },
    {
      id: "tavily",
      name: "tavily",
      source: "Web search, HTTP POST",
      description: "External web search.",
      category: "Search",
      icon: "search",
      accessLabel: "External search",
      usage: "Queries the web for timely Riyadh information such as local events, attractions, airport distances, or current travel advisories outside the hotel knowledge base.",
      prompts: [
        "What major events are happening in Riyadh this week?",
        "How far is King Khalid International Airport from the hotel area?"
      ]
    },
    {
      id: "serina-hotel",
      name: "serina hotel",
      source: "HTTP GET",
      description: "Other hotels / external hotel information.",
      category: "Search",
      icon: "building",
      accessLabel: "External lookup",
      usage: "Retrieves external hotel information via HTTP GET when comparing nearby partner options or answering questions involving other properties.",
      prompts: [
        "Share details about Serina Hotel for comparison.",
        "What external hotel information is available right now?"
      ]
    },
    {
      id: "wikipedia",
      name: "Wikipedia",
      source: "Reference lookup",
      description: "General knowledge.",
      category: "Search",
      icon: "globe",
      accessLabel: "Reference lookup",
      usage: "Pulls concise factual background on Riyadh landmarks, cultural districts, history, and general travel topics to enrich guest concierge replies.",
      prompts: [
        "Tell me about the history of Diriyah in Riyadh.",
        "What is Kingdom Centre Tower known for?"
      ]
    }
  ];

  const state = {
    activeCategory: "All",
    searchQuery: "",
    viewMode: "grid", // "grid" | "list"
    lastFocusedElement: null
  };

  const dom = {};

  function cacheDom() {
    dom.brandNames = document.querySelectorAll("[data-hotel-name]");
    dom.mcpUrlDisplay = document.getElementById("mcp-url-display");
    dom.copyUrlBtn = document.getElementById("copy-url-btn");
    dom.copyUrlLabel = document.getElementById("copy-url-label");

    dom.statTotal = document.getElementById("stat-total");
    dom.statCategories = document.getElementById("stat-categories");
    dom.statReadonly = document.getElementById("stat-readonly");
    dom.statActions = document.getElementById("stat-actions");

    dom.categoryFilters = document.getElementById("category-filters");
    dom.searchInput = document.getElementById("tool-search");
    dom.searchClear = document.getElementById("search-clear");
    dom.viewGridBtn = document.getElementById("view-grid-btn");
    dom.viewListBtn = document.getElementById("view-list-btn");
    dom.toolsCountLabel = document.getElementById("tools-count-label");
    dom.toolsGrid = document.getElementById("tools-grid");

    dom.detailModal = document.getElementById("detail-modal");
    dom.detailIcon = document.getElementById("detail-modal-icon");
    dom.detailTitle = document.getElementById("detail-modal-title");
    dom.detailSubtitle = document.getElementById("detail-modal-subtitle");
    dom.detailMetaRow = document.getElementById("detail-meta-row");
    dom.detailUsage = document.getElementById("detail-usage");
    dom.detailPrompts = document.getElementById("detail-prompts");
    dom.detailCloseBtn = document.getElementById("detail-close-btn");
    dom.detailCloseFooterBtn = document.getElementById("detail-close-footer-btn");
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function categoryClass(category) {
    return "cat-" + String(category || "utility").toLowerCase().replace(/[^a-z]/g, "");
  }

  function getConfig() {
    if (typeof CONFIG !== "undefined" && CONFIG) {
      return CONFIG;
    }
    return {
      HOTEL_NAME: "Al Noor Grand Hotel & Suites",
      MCP_SERVER_URL: ""
    };
  }

  function renderOverviewStats() {
    const uniqueCats = {};
    STATIC_TOOLS.forEach(function (t) { uniqueCats[t.category] = true; });
    const readOnlyCount = STATIC_TOOLS.filter(function (t) { return t.accessLabel === "Read-only"; }).length;
    const commCount = STATIC_TOOLS.filter(function (t) { return t.category === "Communication"; }).length;

    dom.statTotal.textContent = String(STATIC_TOOLS.length);
    dom.statCategories.textContent = String(Object.keys(uniqueCats).length);
    dom.statReadonly.textContent = String(readOnlyCount);
    dom.statActions.textContent = String(commCount);
  }

  function renderCategoryFilters() {
    const counts = { All: STATIC_TOOLS.length };
    CATEGORIES.slice(1).forEach(function (cat) {
      counts[cat] = STATIC_TOOLS.filter(function (t) {
        return t.category === cat;
      }).length;
    });

    dom.categoryFilters.innerHTML = CATEGORIES.map(function (cat) {
      const active = state.activeCategory === cat;
      return (
        '<button type="button" role="tab" aria-selected="' + String(active) + '" ' +
        'class="filter-btn' + (active ? " is-active" : "") + '" data-category="' + escapeHtml(cat) + '">' +
          '<span>' + escapeHtml(cat) + '</span>' +
          '<span class="filter-count">' + counts[cat] + '</span>' +
        '</button>'
      );
    }).join("");
  }

  function setViewMode(mode) {
    state.viewMode = mode === "list" ? "list" : "grid";
    const isList = state.viewMode === "list";
    dom.toolsGrid.classList.toggle("is-list", isList);
    dom.viewGridBtn.classList.toggle("is-active", !isList);
    dom.viewGridBtn.setAttribute("aria-pressed", String(!isList));
    dom.viewListBtn.classList.toggle("is-active", isList);
    dom.viewListBtn.setAttribute("aria-pressed", String(isList));
  }

  function renderToolsGrid() {
    const query = state.searchQuery.trim().toLowerCase();

    const filtered = STATIC_TOOLS.filter(function (tool) {
      const matchesCat = state.activeCategory === "All" || tool.category === state.activeCategory;
      if (!matchesCat) return false;
      if (!query) return true;
      const haystack = [tool.name, tool.source, tool.description, tool.category, tool.accessLabel].join(" ").toLowerCase();
      return haystack.indexOf(query) !== -1;
    });

    const total = STATIC_TOOLS.length;
    if (filtered.length === total && !query && state.activeCategory === "All") {
      dom.toolsCountLabel.textContent = "Showing " + total + " tools";
    } else {
      dom.toolsCountLabel.textContent = "Showing " + filtered.length + " of " + total + " tools";
    }

    if (filtered.length === 0) {
      dom.toolsGrid.innerHTML = (
        '<div class="empty-state">' +
          '<h3>No matching tools</h3>' +
          '<p>No tools match your current filter or search text. Clear your search or switch back to All categories.</p>' +
          '<button type="button" class="btn btn-outline btn-sm" id="reset-filters-btn">Show all tools</button>' +
        '</div>'
      );
      const resetBtn = document.getElementById("reset-filters-btn");
      if (resetBtn) {
        resetBtn.addEventListener("click", function () {
          state.activeCategory = "All";
          state.searchQuery = "";
          dom.searchInput.value = "";
          dom.searchClear.classList.add("hidden");
          renderCategoryFilters();
          renderToolsGrid();
        });
      }
      return;
    }

    dom.toolsGrid.innerHTML = filtered.map(function (tool) {
      const iconSvg = ICONS[tool.icon] || ICONS.search;
      const catCls = categoryClass(tool.category);

      return (
        '<article class="tool-card" role="button" tabindex="0" data-tool-id="' + escapeHtml(tool.id) + '" aria-label="View details for ' + escapeHtml(tool.name) + '">' +
          '<div class="tool-card-head">' +
            '<div class="tool-icon-wrap ' + catCls + '">' + iconSvg + '</div>' +
            '<div class="tool-badges">' +
              '<span class="category-badge">' + escapeHtml(tool.category) + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="tool-title-block">' +
            '<h3 class="tool-name">' + escapeHtml(tool.name) + '</h3>' +
            '<p class="tool-source">' + escapeHtml(tool.source) + '</p>' +
          '</div>' +
          '<p class="tool-description">' + escapeHtml(tool.description) + '</p>' +
          '<div class="tool-card-footer">' +
            '<span class="tool-access">' + escapeHtml(tool.accessLabel) + '</span>' +
            '<span class="tool-detail-cue" aria-hidden="true">Details ' + ICONS.arrowRight + '</span>' +
          '</div>' +
        '</article>'
      );
    }).join("");
  }

  /* -------------------------------------------------------------------
   * Read-Only Tool Details Modal
   * ------------------------------------------------------------------- */
  function openDetailModal(toolId) {
    const tool = STATIC_TOOLS.find(function (t) { return t.id === toolId; });
    if (!tool) return;

    state.lastFocusedElement = document.activeElement;

    dom.detailIcon.className = "tool-icon-wrap " + categoryClass(tool.category);
    dom.detailIcon.innerHTML = ICONS[tool.icon] || ICONS.search;
    dom.detailTitle.textContent = tool.name;
    dom.detailSubtitle.textContent = tool.source;

    dom.detailMetaRow.innerHTML =
      '<span class="category-badge">' + escapeHtml(tool.category) + '</span>' +
      '<span class="detail-meta-sep" aria-hidden="true">·</span>' +
      '<span>' + escapeHtml(tool.accessLabel) + '</span>' +
      '<span class="detail-meta-sep" aria-hidden="true">·</span>' +
      '<span>Executed inside n8n</span>';

    dom.detailUsage.textContent = tool.usage;

    dom.detailPrompts.innerHTML = tool.prompts.map(function (promptText, idx) {
      return (
        '<li class="prompt-item">' +
          '<span class="prompt-text">&ldquo;' + escapeHtml(promptText) + '&rdquo;</span>' +
          '<button type="button" class="btn btn-outline btn-sm" data-copy-prompt="' + idx + '" aria-label="Copy example prompt">Copy</button>' +
        '</li>'
      );
    }).join("");

    // Bind copy buttons for this tool's prompts
    dom.detailPrompts.querySelectorAll("[data-copy-prompt]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const idx = parseInt(btn.getAttribute("data-copy-prompt"), 10);
        const text = tool.prompts[idx];
        if (!text) return;
        copyTextToClipboard(text, function () {
          btn.textContent = "Copied";
          setTimeout(function () {
            btn.textContent = "Copy";
          }, 1600);
        });
      });
    });

    dom.detailModal.classList.remove("hidden");
    setTimeout(function () {
      dom.detailCloseBtn.focus();
    }, 20);
  }

  function closeDetailModal() {
    dom.detailModal.classList.add("hidden");
    if (state.lastFocusedElement && typeof state.lastFocusedElement.focus === "function") {
      state.lastFocusedElement.focus();
    }
  }

  /* -------------------------------------------------------------------
   * Copy Helper (with fallback for file:// / restricted clipboards)
   * ------------------------------------------------------------------- */
  function copyTextToClipboard(text, onSuccess) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(text).then(onSuccess).catch(function () {
        fallbackCopy(text, onSuccess);
      });
    } else {
      fallbackCopy(text, onSuccess);
    }
  }

  function fallbackCopy(text, onSuccess) {
    const temp = document.createElement("textarea");
    temp.value = text;
    temp.setAttribute("readonly", "");
    temp.style.position = "fixed";
    temp.style.opacity = "0";
    document.body.appendChild(temp);
    temp.select();
    try {
      document.execCommand("copy");
      if (typeof onSuccess === "function") onSuccess();
    } catch (_err) {
      // Ignore copy failure quietly.
    }
    document.body.removeChild(temp);
  }

  /* -------------------------------------------------------------------
   * Event Binding & Initialization
   * ------------------------------------------------------------------- */
  function bindEvents() {
    dom.copyUrlBtn.addEventListener("click", function () {
      const url = getConfig().MCP_SERVER_URL;
      copyTextToClipboard(url, function () {
        dom.copyUrlLabel.textContent = "Copied";
        setTimeout(function () {
          dom.copyUrlLabel.textContent = "Copy";
        }, 1800);
      });
    });

    dom.categoryFilters.addEventListener("click", function (event) {
      const btn = event.target.closest("[data-category]");
      if (!btn) return;
      state.activeCategory = btn.getAttribute("data-category");
      renderCategoryFilters();
      renderToolsGrid();
    });

    dom.searchInput.addEventListener("input", function () {
      state.searchQuery = dom.searchInput.value;
      if (state.searchQuery.trim()) {
        dom.searchClear.classList.remove("hidden");
      } else {
        dom.searchClear.classList.add("hidden");
      }
      renderToolsGrid();
    });

    dom.searchClear.addEventListener("click", function () {
      state.searchQuery = "";
      dom.searchInput.value = "";
      dom.searchClear.classList.add("hidden");
      dom.searchInput.focus();
      renderToolsGrid();
    });

    dom.viewGridBtn.addEventListener("click", function () {
      setViewMode("grid");
    });

    dom.viewListBtn.addEventListener("click", function () {
      setViewMode("list");
    });

    dom.toolsGrid.addEventListener("click", function (event) {
      const card = event.target.closest("[data-tool-id]");
      if (!card) return;
      openDetailModal(card.getAttribute("data-tool-id"));
    });

    dom.toolsGrid.addEventListener("keydown", function (event) {
      if (event.key !== "Enter" && event.key !== " ") return;
      const card = event.target.closest("[data-tool-id]");
      if (!card) return;
      event.preventDefault();
      openDetailModal(card.getAttribute("data-tool-id"));
    });

    dom.detailCloseBtn.addEventListener("click", closeDetailModal);
    dom.detailCloseFooterBtn.addEventListener("click", closeDetailModal);
    dom.detailModal.addEventListener("click", function (event) {
      if (event.target === dom.detailModal) {
        closeDetailModal();
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !dom.detailModal.classList.contains("hidden")) {
        closeDetailModal();
      }
    });
  }

  function init() {
    cacheDom();
    const cfg = getConfig();

    dom.brandNames.forEach(function (el) {
      el.textContent = cfg.HOTEL_NAME;
    });
    document.title = cfg.HOTEL_NAME + " — MCP Services";
    dom.mcpUrlDisplay.textContent = cfg.MCP_SERVER_URL || "Not configured";

    renderOverviewStats();
    renderCategoryFilters();
    renderToolsGrid();
    bindEvents();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
