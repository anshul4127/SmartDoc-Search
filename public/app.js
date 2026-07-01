(function () {
  const API = "/api";
  let token = localStorage.getItem("docsearch_token") || null;
  let userName = localStorage.getItem("docsearch_name") || null;
  let currentTheme = localStorage.getItem("docsearch_theme") || (matchMedia("(prefers-color-scheme:dark)").matches ? "dark" : "light");
  document.documentElement.setAttribute("data-theme", currentTheme);

  const app = document.getElementById("app");
  const navRight = document.getElementById("navRight");
  const toastEl = document.getElementById("toast");

  function showToast(msg, type) {
    toastEl.textContent = msg;
    toastEl.className = "toast show " + (type || "");
    setTimeout(() => { toastEl.className = "toast"; }, 2600);
  }

  function themeToggleSVG() {
    return currentTheme === "dark"
      ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>'
      : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  }

  function renderNav() {
    navRight.innerHTML = "";
    const themeBtn = document.createElement("button");
    themeBtn.className = "icon-btn";
    themeBtn.setAttribute("aria-label", "Toggle theme");
    themeBtn.innerHTML = themeToggleSVG();
    themeBtn.onclick = () => {
      currentTheme = currentTheme === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", currentTheme);
      localStorage.setItem("docsearch_theme", currentTheme);
      renderNav();
    };
    navRight.appendChild(themeBtn);

    if (token) {
      const greet = document.createElement("span");
      greet.textContent = "Hi, " + (userName || "there");
      greet.style.fontSize = "0.9rem";
      greet.style.color = "var(--color-text-muted)";
      navRight.appendChild(greet);

      const logoutBtn = document.createElement("button");
      logoutBtn.className = "btn btn-ghost";
      logoutBtn.textContent = "Log out";
      logoutBtn.onclick = () => {
        token = null; userName = null;
        localStorage.removeItem("docsearch_token");
        localStorage.removeItem("docsearch_name");
        route();
      };
      navRight.appendChild(logoutBtn);
    }
  }

  function authHeaders() {
    return token ? { Authorization: "Bearer " + token } : {};
  }

  async function api(path, options) {
    options = options || {};
    options.headers = Object.assign({}, options.headers, authHeaders());
    const res = await fetch(API + path, options);
    let data = {};
    try { data = await res.json(); } catch (e) {}
    if (!res.ok) throw new Error(data.message || "Request failed");
    return data;
  }

  function renderLogin() {
    app.innerHTML = `
      <div class="auth-card">
        <h1>Welcome back</h1>
        <p class="sub">Log in to search and manage your documents.</p>
        <form id="loginForm">
          <div class="field">
            <label for="loginEmail">Email</label>
            <input type="email" id="loginEmail" required />
          </div>
          <div class="field">
            <label for="loginPassword">Password</label>
            <input type="password" id="loginPassword" required />
          </div>
          <p class="error-text" id="loginError"></p>
          <button type="submit" class="btn btn-primary" style="width:100%;">Log in</button>
        </form>
        <p class="switch-link">No account? <a id="toRegister">Create one</a></p>
      </div>
    `;
    document.getElementById("toRegister").onclick = () => { location.hash = "#register"; };
    document.getElementById("loginForm").onsubmit = async (e) => {
      e.preventDefault();
      const email = document.getElementById("loginEmail").value.trim();
      const password = document.getElementById("loginPassword").value;
      const errEl = document.getElementById("loginError");
      errEl.className = "error-text";
      try {
        const data = await api("/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password })
        });
        token = data.token; userName = data.name;
        localStorage.setItem("docsearch_token", token);
        localStorage.setItem("docsearch_name", userName || "");
        showToast("Logged in successfully", "success");
        location.hash = "#search";
      } catch (err) {
        errEl.textContent = err.message;
        errEl.className = "error-text show";
      }
    };
  }

  function renderRegister() {
    app.innerHTML = `
      <div class="auth-card">
        <h1>Create account</h1>
        <p class="sub">Sign up to start uploading and searching documents.</p>
        <form id="registerForm">
          <div class="field">
            <label for="regName">Name</label>
            <input type="text" id="regName" required />
          </div>
          <div class="field">
            <label for="regEmail">Email</label>
            <input type="email" id="regEmail" required />
          </div>
          <div class="field">
            <label for="regPassword">Password</label>
            <input type="password" id="regPassword" required minlength="6" />
          </div>
          <p class="error-text" id="regError"></p>
          <button type="submit" class="btn btn-primary" style="width:100%;">Sign up</button>
        </form>
        <p class="switch-link">Already have an account? <a id="toLogin">Log in</a></p>
      </div>
    `;
    document.getElementById("toLogin").onclick = () => { location.hash = "#login"; };
    document.getElementById("registerForm").onsubmit = async (e) => {
      e.preventDefault();
      const name = document.getElementById("regName").value.trim();
      const email = document.getElementById("regEmail").value.trim();
      const password = document.getElementById("regPassword").value;
      const errEl = document.getElementById("regError");
      errEl.className = "error-text";
      try {
        await api("/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, password })
        });
        showToast("Account created. Please log in.", "success");
        location.hash = "#login";
      } catch (err) {
        errEl.textContent = err.message;
        errEl.className = "error-text show";
      }
    };
  }

  let debounceTimer = null;
  let activeSuggestionIndex = -1;

  function renderSearch() {
    app.innerHTML = `
      <section class="search-hero">
        <h1>Search your documents</h1>
        <p>Upload text-based files and find them instantly with ranked, typo-tolerant search.</p>
      </section>

      <div class="upload-panel">
        <div class="info">Upload a .txt, .pdf, or .docx file to index it for search.</div>
        <form id="uploadForm" class="upload-form">
          <input type="text" id="docTitle" placeholder="Document title (optional)" />
          <label class="file-label">
            <input type="file" id="docFile" accept=".txt,.pdf,.docx" required />
            <span id="fileLabelText">Choose file</span>
          </label>
          <button type="submit" class="btn btn-primary">Upload</button>
        </form>
      </div>

      <div class="search-box">
        <div class="search-input-wrap">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.5" y2="16.5"/></svg>
          <input type="text" id="searchInput" placeholder="Type to search... e.g. operating system" autocomplete="off" />
        </div>
        <ul id="suggestions" class="suggestions"></ul>
      </div>

      <h2 class="section-title">Results</h2>
      <div id="resultsArea">
        <div class="empty-state">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.5" y2="16.5"/></svg>
          <h3>No search yet</h3>
          <p>Type a query above and press Enter to see ranked results.</p>
        </div>
      </div>

      <h2 class="section-title" style="margin-top: var(--space-10);">Your documents</h2>
      <div id="docsArea" class="doc-grid"></div>
    `;

    const fileInput = document.getElementById("docFile");
    fileInput.addEventListener("change", () => {
      document.getElementById("fileLabelText").textContent = fileInput.files[0] ? fileInput.files[0].name : "Choose file";
    });

    document.getElementById("uploadForm").onsubmit = async (e) => {
      e.preventDefault();
      const file = fileInput.files[0];
      if (!file) return;
      const formData = new FormData();
      formData.append("file", file);
      formData.append("title", document.getElementById("docTitle").value.trim());
      try {
        await api("/documents/upload", { method: "POST", body: formData });
        showToast("Document uploaded and indexed", "success");
        document.getElementById("uploadForm").reset();
        document.getElementById("fileLabelText").textContent = "Choose file";
        loadDocuments();
      } catch (err) {
        showToast(err.message, "error");
      }
    };

    const searchInput = document.getElementById("searchInput");
    const suggestionsEl = document.getElementById("suggestions");

    searchInput.addEventListener("input", () => {
      clearTimeout(debounceTimer);
      const q = searchInput.value.trim();
      activeSuggestionIndex = -1;
      if (!q) { suggestionsEl.className = "suggestions"; return; }
      debounceTimer = setTimeout(async () => {
        try {
          const res = await fetch(API + "/search/autocomplete?q=" + encodeURIComponent(q));
          const suggestions = await res.json();
          renderSuggestions(suggestions);
        } catch (e) {}
      }, 200);
    });

    searchInput.addEventListener("keydown", (e) => {
      const items = suggestionsEl.querySelectorAll("li");
      if (e.key === "ArrowDown") {
        e.preventDefault();
        activeSuggestionIndex = Math.min(activeSuggestionIndex + 1, items.length - 1);
        highlightSuggestion(items);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        activeSuggestionIndex = Math.max(activeSuggestionIndex - 1, 0);
        highlightSuggestion(items);
      } else if (e.key === "Enter") {
        if (activeSuggestionIndex >= 0 && items[activeSuggestionIndex]) {
          searchInput.value = items[activeSuggestionIndex].textContent;
        }
        suggestionsEl.className = "suggestions";
        runSearch(searchInput.value.trim());
      } else if (e.key === "Escape") {
        suggestionsEl.className = "suggestions";
      }
    });

    document.addEventListener("click", (e) => {
      if (!suggestionsEl.contains(e.target) && e.target !== searchInput) {
        suggestionsEl.className = "suggestions";
      }
    });

    function renderSuggestions(suggestions) {
      if (!suggestions.length) { suggestionsEl.className = "suggestions"; return; }
      suggestionsEl.innerHTML = suggestions.map((s) => `<li>${s}</li>`).join("");
      suggestionsEl.className = "suggestions show";
      Array.from(suggestionsEl.querySelectorAll("li")).forEach((li) => {
        li.onclick = () => {
          searchInput.value = li.textContent;
          suggestionsEl.className = "suggestions";
          runSearch(li.textContent);
        };
      });
    }

    function highlightSuggestion(items) {
      items.forEach((item, i) => item.classList.toggle("active", i === activeSuggestionIndex));
    }

    async function runSearch(query) {
      if (!query) return;
      const resultsArea = document.getElementById("resultsArea");
      resultsArea.innerHTML = '<div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>';
      try {
        const res = await fetch(API + "/search?q=" + encodeURIComponent(query));
        const data = await res.json();
        renderResults(data.results || []);
      } catch (err) {
        showToast("Search failed", "error");
        resultsArea.innerHTML = "";
      }
    }

    function renderResults(results) {
      const resultsArea = document.getElementById("resultsArea");
      if (!results.length) {
        resultsArea.innerHTML = `
          <div class="empty-state">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.5" y2="16.5"/></svg>
            <h3>No matches found</h3>
            <p>Try a different keyword or check your spelling.</p>
          </div>`;
        return;
      }
      resultsArea.innerHTML = `<div class="result-list">${results.map((r) => `
        <div class="result-card">
          <div class="title-row">
            <h3>${escapeHtml(r.title)}</h3>
            ${r.fuzzy ? '<span class="badge fuzzy">Fuzzy match</span>' : '<span class="badge">Match</span>'}
          </div>
          <p class="snippet">${escapeHtml(r.snippet)}...</p>
          <p class="score">Relevance score: ${r.score.toFixed(2)}</p>
        </div>`).join("")}</div>`;
    }

    loadDocuments();
  }

  async function loadDocuments() {
    const docsArea = document.getElementById("docsArea");
    if (!docsArea) return;
    docsArea.innerHTML = '<div class="skeleton"></div><div class="skeleton"></div>';
    try {
      const docs = await api("/documents");
      if (!docs.length) {
        docsArea.innerHTML = `
          <div class="empty-state" style="grid-column: 1/-1;">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>
            <h3>No documents yet</h3>
            <p>Upload your first file above to get started.</p>
          </div>`;
        return;
      }
      docsArea.innerHTML = docs.map((d) => `
        <div class="doc-card">
          <h4>${escapeHtml(d.title)}</h4>
          <div class="meta">
            <span>${d.fileType.split("/").pop()}</span>
            <span>${new Date(d.uploadedAt).toLocaleDateString()}</span>
          </div>
        </div>`).join("");
    } catch (err) {
      docsArea.innerHTML = "";
    }
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str || "";
    return div.innerHTML;
  }

  function route() {
    renderNav();
    const hash = location.hash.replace("#", "") || (token ? "search" : "login");
    if (!token && hash !== "login" && hash !== "register") {
      location.hash = "#login";
      return;
    }
    if (token && (hash === "login" || hash === "register")) {
      location.hash = "#search";
      return;
    }
    if (hash === "login") renderLogin();
    else if (hash === "register") renderRegister();
    else renderSearch();
  }

  window.addEventListener("hashchange", route);
  route();
})();