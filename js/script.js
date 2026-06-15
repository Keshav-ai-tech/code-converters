/*
  DevTools Platform - Interaction Logic
*/

// Dynamically inject Firebase Auth observer
(function() {
  const firebaseScript = document.createElement('script');
  firebaseScript.type = 'module';
  firebaseScript.src = 'js/firebase-auth.js';
  document.head.appendChild(firebaseScript);
})();

// --- Dynamic Rendering & Logic ---

// State
let currentCategory = 'All Tools';
let searchQuery = '';

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initViewToggle();
  initMobileMenu();

  // Check for category in URL
  const urlParams = new URLSearchParams(window.location.search);
  const catParam = urlParams.get('cat');
  if (catParam) {
    currentCategory = decodeURIComponent(catParam);
    // Clear param from URL without reload
    window.history.replaceState({}, document.title, window.location.pathname);
  }

  // Only render app if we are on dashboard (renderApp handles tools-grid check internally anyway?)
  // Actually renderApp calls renderSidebar and renderTools.
  // renderTools checks for .tools-grid.
  // renderSidebar works everywhere (now).
  renderSidebar(); // Explicitly call this early or let renderApp do it?
  // Let's stick to existing flow but make sure renderTools doesn't crash if grid missing
  renderApp();
});

function initMobileMenu() {
  const btn = document.getElementById('mobile-menu-btn');
  const sidebar = document.querySelector('.sidebar');
  const overlay = document.getElementById('sidebar-overlay');

  // Only return if critical elements are missing. 
  // Overlay might be optional on some pages if I didn't add it yet
  if (!btn || !sidebar) return;

  function toggleMenu() {
    sidebar.classList.toggle('open');
    const isOpened = sidebar.classList.contains('open');

    if (overlay) {
      overlay.classList.toggle('active', isOpened);
    }

    // Prevent body scroll when menu is open
    document.body.style.overflow = isOpened ? 'hidden' : '';
  }

  function closeMenu() {
    sidebar.classList.remove('open');
    if (overlay) overlay.classList.remove('active');
    document.body.style.overflow = '';
  }

  btn.addEventListener('click', toggleMenu);

  if (overlay) {
    overlay.addEventListener('click', closeMenu);
  }

  // Close on link click
  sidebar.addEventListener('click', (e) => {
    if (e.target.closest('a')) {
      closeMenu();
    }
  });

  // Close on escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && sidebar.classList.contains('open')) {
      closeMenu();
    }
  });
}

// Old renderApp removed, new one defined above with shuffling logic

function renderSidebar() {
  const navList = document.querySelector('.sidebar-nav .nav-list');
  if (!navList) return;

  // Check if we are on the main dashboard (index.html)
  const isDashboard = !!document.querySelector('.tools-grid');

  // Detect active category
  const activeCategory = detectActiveCategory();

  // If we are on a tool page, update the currentCategory global to match
  if (!isDashboard) {
    currentCategory = activeCategory;
  }

  // Extract unique categories
  const categories = ['All Tools', ...new Set(toolsData.map(t => t.category))];

  // Clear list
  navList.innerHTML = '';

  categories.forEach(cat => {
    const li = document.createElement('li');
    const a = document.createElement('a');

    // If on dashboard, use # for internal state. If on tool page, direct to index with param.
    if (isDashboard) {
      a.href = '#';
      a.onclick = (e) => {
        e.preventDefault();
        currentCategory = cat;
        visibleCount = BATCH_SIZE; // Reset pagination
        renderSidebar(); // Re-render to update active state
        renderTools();
        updatePageHeader(currentCategory);

        // Scroll to top of grid
        const mainContent = document.querySelector('.main-content');
        if (mainContent) mainContent.scrollTop = 0;
      };
    } else {
      // Encode category for URL
      a.href = `index.html?cat=${encodeURIComponent(cat)}`;
    }

    a.className = `nav-item ${activeCategory === cat ? 'active' : ''}`;

    // Icon Mapping Helper
    const iconClass = getCategoryIcon(cat);

    a.innerHTML = `<i class="ph ${iconClass}"></i> ${cat}`;
    li.appendChild(a);
    navList.appendChild(li);
  });
}

// Pagination State
const BATCH_SIZE = 15;
let visibleCount = BATCH_SIZE;
let shuffledTools = [];

function renderApp() {
  // Initialize shuffled tools for "All Tools" view
  shuffledTools = [...toolsData].sort(() => 0.5 - Math.random());

  renderSidebar();
  renderTools();
  setupSearchListener();
}

// ... existing renderSidebar ...

function renderTools() {
  const grid = document.querySelector('.tools-grid');
  if (!grid) return;

  // Clear current grid
  grid.innerHTML = '';

  // Remove existing 'View More' button if any (it's usually outside grid or appended after)
  const existingBtn = document.getElementById('btn-load-more');
  if (existingBtn) existingBtn.remove();

  // Determine Source Data
  // If "All Tools" and no search, use shuffled list. Otherwise use grouped list.
  let sourceData = (currentCategory === 'All Tools' && !searchQuery)
    ? shuffledTools
    : toolsData;

  // Filter Data
  const filtered = sourceData.filter(tool => {
    const matchesCategory = currentCategory === 'All Tools' || tool.category === currentCategory;
    const matchesSearch = tool.name.toLowerCase().includes(searchQuery) ||
      tool.desc.toLowerCase().includes(searchQuery);
    return matchesCategory && matchesSearch;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `<div style="grid-column: 1/-1; text-align: center; padding: 40px; color: var(--color-text-muted);">
            <h3>No tools found</h3>
            <p>Try adjusting your search or category.</p>
        </div>`;
    return;
  }

  // Pagination Slice
  const toolsToShow = filtered.slice(0, visibleCount);

  // Render Cards
  toolsToShow.forEach(tool => {
    const card = document.createElement('div');
    card.className = 'tool-card';
    card.style.animation = 'fadeIn 0.3s ease forwards';

    const toolIcon = getToolIcon(tool.name);
    const colorClass = getIconColor(tool.name);

    // Determine link
    let toolLink = getToolLink(tool.name);

    card.innerHTML = `
            <div class="tool-icon ${colorClass}">
                <i class="ph ${toolIcon}"></i>
            </div>
            <div class="tool-info">
                <h3>${tool.name}</h3>
                <p>${tool.desc}</p>
            </div>
            <div class="tool-actions">
                <span class="tag">${getFirstWord(tool.category)}</span>
                <a href="${toolLink}" class="btn-tool" style="text-decoration: none;">Open <i class="ph ph-arrow-right"></i></a>
            </div>
        `;

    // Make the entire card clickable
    card.addEventListener('click', (e) => {
      if (e.target.closest('a')) return;
      window.location.href = toolLink;
    });

    grid.appendChild(card);
  });

  // Append "View More" Button if there are more tools
  if (filtered.length > visibleCount) {
    const loadMoreContainer = document.createElement('div');
    loadMoreContainer.id = 'btn-load-more';
    loadMoreContainer.style.gridColumn = '1/-1';
    loadMoreContainer.style.textAlign = 'center';
    loadMoreContainer.style.marginTop = '24px';

    const btn = document.createElement('button');
    btn.className = 'btn-primary'; // Reuse existing class
    btn.innerHTML = `View More (${filtered.length - visibleCount} remaining)`;
    btn.onclick = () => {
      visibleCount += BATCH_SIZE;
      renderTools();
    };

    loadMoreContainer.appendChild(btn);
    grid.appendChild(loadMoreContainer);
  }
}

function setupSearchListener() {
  const searchInput = document.getElementById('global-search');
  if (!searchInput) return;

  const grid = document.querySelector('.tools-grid');
  const searchWrapper = searchInput.parentElement;

  // Create Dropdown Container if it doesn't exist
  let dropdown = document.getElementById('search-dropdown');
  if (!dropdown) {
    dropdown = document.createElement('div');
    dropdown.id = 'search-dropdown';
    dropdown.className = 'search-dropdown';
    searchWrapper.style.position = 'relative'; // Ensure wrapper is relative
    searchWrapper.appendChild(dropdown);
  }

  searchInput.addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase().trim();
    searchQuery = query;

    if (grid) {
      // Home Page: Filter Grid
      renderTools();
      // Hide dropdown on home (optional, or show both? let's hide dropdown to avoid clutter if grid updates)
      dropdown.innerHTML = '';
      dropdown.classList.remove('active');
    } else {
      // Tool Page: Show Dropdown
      if (query.length === 0) {
        dropdown.innerHTML = '';
        dropdown.classList.remove('active');
        return;
      }

      const matches = toolsData.filter(t => t.name.toLowerCase().includes(query) || t.desc.toLowerCase().includes(query));

      if (matches.length > 0) {
        dropdown.innerHTML = matches.map(tool => {
          // Determine link
          let toolLink = getToolLink(tool.name);

          return `
                        <a href="${toolLink}" class="search-result-item">
                            <i class="ph ${getToolIcon(tool.name)}"></i>
                            <div>
                                <div class="result-name">${tool.name}</div>
                                <div class="result-cat">${tool.category}</div>
                            </div>
                        </a>
                    `;
        }).join('');
        dropdown.classList.add('active');
      } else {
        dropdown.innerHTML = '<div class="search-no-results">No tools found</div>';
        dropdown.classList.add('active');
      }
    }
  });

  // Close dropdown on click outside
  document.addEventListener('click', (e) => {
    if (!searchWrapper.contains(e.target)) {
      dropdown.classList.remove('active');
    }
  });

  // Focus keyboard shortcut (Ctrl + / on Windows, Cmd + / on Mac)
  const isMac = /Mac|iPhone|iPod|iPad/i.test(navigator.userAgent || navigator.platform || "");
  
  // Update UI hints dynamically based on OS
  if (searchInput) {
    searchInput.placeholder = `Search tools (Press ${isMac ? 'Cmd+/' : 'Ctrl+/'} to focus...)`;
  }
  const hintEl = searchWrapper.querySelector('.shortcut-hint');
  if (hintEl) {
    hintEl.textContent = isMac ? '⌘/' : 'Ctrl+/';
  }

  document.addEventListener('keydown', (e) => {
    const isShortcutPressed = e.key === '/' && ((isMac && e.metaKey) || (!isMac && e.ctrlKey));
    if (isShortcutPressed && document.activeElement !== searchInput) {
      e.preventDefault();
      searchInput.focus();
    }
  });
}

// --- Helpers ---

function getFirstWord(str) {
  return str.split(' ')[0];
}

function getCategoryIcon(cat) {
  if (cat.includes('Format')) return 'ph-brackets-curly';
  if (cat.includes('Convert')) return 'ph-arrows-left-right';
  if (cat.includes('Security') || cat.includes('Auth') || cat.includes('DevSecOps')) return 'ph-shield-check';
  if (cat.includes('Image')) return 'ph-image';
  if (cat.includes('Web') || cat.includes('SEO')) return 'ph-globe';
  if (cat.includes('DevOps') || cat.includes('Cloud')) return 'ph-cloud';
  if (cat.includes('Database') || cat.includes('Storage')) return 'ph-database';
  if (cat.includes('Mobile')) return 'ph-device-mobile';
  if (cat.includes('Testing')) return 'ph-flask';
  if (cat.includes('Network')) return 'ph-wifi-high';
  return 'ph-squares-four';
}

function getToolIcon(name) {
  const n = name.toLowerCase();
  if (n.includes('json')) return 'ph-brackets-curly';
  if (n.includes('xml') || n.includes('html') || n.includes('c#') || n.includes('java') || n.includes('c++') || n.includes('rust')) return 'ph-code';
  if (n.includes('css')) return 'ph-file-css';
  if (n.includes('sql') || n.includes('database')) return 'ph-database';
  if (n.includes('image') || n.includes('png') || n.includes('svg')) return 'ph-image';
  if (n.includes('generator')) return 'ph-magic-wand';
  if (n.includes('converter')) return 'ph-arrows-left-right';
  if (n.includes('crypt') || n.includes('pass') || n.includes('hash')) return 'ph-lock-key';
  if (n.includes('docker') || n.includes('k8s') || n.includes('container')) return 'ph-shipping-container';
  if (n.includes('git')) return 'ph-git-branch';
  if (n.includes('regex')) return 'ph-asterisk';
  return 'ph-wrench';
}

function getIconColor(name) {
  const n = name.toLowerCase();
  if (n.includes('json')) return ''; // Default
  if (n.includes('css') || n.includes('image')) return 'color-pink';
  if (n.includes('sql') || n.includes('data')) return 'color-orange';
  if (n.includes('security') || n.includes('crypt')) return 'color-indigo';
  if (n.includes('generator')) return 'color-green';
  return 'color-blue';
}

function getToolLink(toolName) {
  if (typeof toolsData !== 'undefined') {
    const foundTool = toolsData.find(t => t.name === toolName);
    if (foundTool && foundTool.path) return foundTool.path;
  }
  if (toolName === 'JSON Formatter & Validator') return 'json-formatter.html';
  if (toolName === 'HTML Formatter & Validator') return 'html-formatter.html';
  if (toolName === 'CSS Formatter & Beautifier') return 'css-formatter.html';
  if (toolName === 'Python Formatter (PEP8)') return 'python-formatter.html';
  if (toolName === 'Case Converter') return 'case-converter.html';
  if (toolName === 'XML Formatter & Validator') return 'xml-formatter.html';
  if (toolName === 'JavaScript Formatter & Beautifier') return 'js-formatter.html';
  if (toolName === 'PHP Formatter & Beautifier') return 'php-formatter.html';
  if (toolName === 'SQL Formatter & Validator') return 'sql-formatter.html';
  if (toolName === 'YAML Formatter & Validator') return 'yaml-formatter.html';
  if (toolName === 'Markdown Formatter') return 'markdown-formatter.html';
  if (toolName === 'GraphQL Formatter & Validator') return 'graphql-formatter.html';
  if (toolName === 'Golang Formatter') return 'golang-formatter.html';
  if (toolName === 'Ruby Formatter') return 'ruby-formatter.html';
  if (toolName === 'TypeScript Formatter') return 'typescript-formatter.html';
  if (toolName === 'Java Formatter') return 'java-formatter.html';
  if (toolName === 'C# Formatter') return 'csharp-formatter.html';
  if (toolName === 'C++ Formatter') return 'cpp-formatter.html';
  if (toolName === 'Rust Formatter') return 'rust-formatter.html';
  if (toolName === 'Swift Formatter') return 'swift-formatter.html';
  if (toolName === 'Kotlin Formatter') return 'kotlin-formatter.html';
  if (toolName === 'C Formatter') return 'c-formatter.html';
  if (toolName === 'JSON to YAML Converter') return 'json-to-yaml.html';
  if (toolName === 'JSON to XML Converter') return 'json-to-xml.html';
  if (toolName === 'JSON to CSV Converter') return 'json-to-csv.html';
  if (toolName === 'CSV to JSON Converter') return 'json-to-csv.html?mode=csvToJson';
  if (toolName === 'XML to CSV Converter') return 'xml-to-csv.html';
  if (toolName === 'CSV to XML Converter') return 'xml-to-csv.html?mode=csv-to-xml';
  if (toolName === 'HTML to Markdown Converter') return 'html-to-markdown.html';
  if (toolName === 'Markdown to HTML Converter') return 'html-to-markdown.html?mode=markdown-to-html';
  if (toolName === 'JSON to TypeScript Converter') return 'json-to-ts.html';
  if (toolName === 'TypeScript to JSON Converter') return 'json-to-ts.html?mode=ts-to-json';
  if (toolName === 'SQL to MongoDB Query Converter') return 'sql-to-mongo.html';
  if (toolName === 'CSS to SCSS Converter') return 'css-to-scss-converter.html';
  if (toolName === 'HTML to JSX Converter') return 'html-to-jsx-converter.html';
  if (toolName === 'JSON to POJO (Plain Old Java Object) Converter') return 'json-to-pojo.html';
  if (toolName === 'JSON to C# Class Converter') return 'json-to-csharp.html';
  if (toolName === 'JSON to Go Struct Converter') return 'json-to-go.html';
  if (toolName === 'JSON to Swift Model Converter') return 'json-to-swift.html';
  if (toolName === 'Base64 Encoder/Decoder') return 'base64-converter.html';
  if (toolName === 'URL Encoder/Decoder') return 'url-encoder.html';
  if (toolName === 'HTML Entity Encoder/Decoder') return 'html-entity-encoder.html';
  if (toolName === 'JWT Decoder & Validator') return 'jwt-decoder.html';
  if (toolName === 'Hex to ASCII Converter') return 'hex-to-ascii-converter.html';
  if (toolName === 'Unicode Encoder/Decoder') return 'unicode-converter.html';
  if (toolName === 'Morse Code Translator') return 'morse-code-translator.html';
  if (toolName === 'Binary to Text Converter') return 'binary-to-text-converter.html';
  if (toolName === 'Hex to RGB/RGBA Converter') return 'hex-to-rgb-converter.html';
  if (toolName === 'Hex to Decimal Converter') return 'hex-to-decimal-converter.html';
  if (toolName === 'Hex to Binary Converter') return 'hex-to-binary-converter.html';
  if (toolName === 'Caesar Cipher Encoder/Decoder') return 'caesar-cipher-converter.html';
  if (toolName === 'QR Code Generator') return 'qr-code-generator.html';
  if (toolName === 'Barcode Generator') return 'barcode-generator.html';
  if (toolName === 'URI Component Encoder/Decoder') return 'uri-encoder-decoder.html';
  if (toolName === 'Hash Generator (MD5, SHA-1, SHA-256, etc.)') return 'hash-generator.html';
  if (toolName === 'HMAC Generator') return 'hmac-generator.html';
  if (toolName === 'Password Strength Checker') return 'password-strength-checker.html';
  if (toolName === 'Secure Password Generator') return 'secure-password-generator.html';
  if (toolName === 'SSL Certificate Decoder') return 'ssl-certificate-decoder.html';
  if (toolName === 'JWT Token Generator') return 'jwt-token-generator.html';
  if (toolName === 'CSR (Certificate Signing Request) Generator') return 'csr-generator.html';
  if (toolName === 'SSH Key Generator') return 'ssh-key-generator.html';
  if (toolName === 'OAuth 2.0 Token Generator') return 'oauth2-token-generator.html';
  if (toolName === 'UUID/GUID Generator') return 'uuid-generator.html';
  if (toolName === 'TOTP Generator (Time-based One-Time Password)') return 'totp-generator.html';
  if (toolName === 'Public Key Encryption/Decryption Demo') return 'public-key-encryption.html';
  if (toolName === 'Bcrypt Hash Generator') return 'bcrypt-generator.html';
  if (toolName === 'PBKDF2 Hash Generator') return 'pbkdf2-generator.html';
  if (toolName === 'Encryption/Decryption Tool (AES, DES, etc.)') return 'encryption-decryption.html';
  if (toolName === 'SSL Certificate Information Checker') return 'ssl-checker.html';
  if (toolName === 'CORS Tester') return 'cors-tester.html';
  if (toolName === 'DNS Record Lookup Tool') return 'dns-lookup.html';
  return '#';
}

function detectActiveCategory() {
  // If we're on index.html, we prioritize the state variable which is already set from URL or default
  const isDashboard = !!document.querySelector('.tools-grid');
  if (isDashboard) return currentCategory;

  // Otherwise, we are on a tool page. Find which tool corresponds to current URL.
  const path = window.location.pathname.split('/').pop(); // e.g., 'json-to-ts.html'

  // We need to check toolsData to see which tool matches this file
  // Since getToolLink only goes Name -> Link, we can iterate toolsData

  for (const tool of toolsData) {
    const link = getToolLink(tool.name);
    // Link might be 'file.html' or 'file.html?mode=...'
    // We only care about the base filename matching
    if (link.startsWith(path)) {
      return tool.category;
    }
  }

  return 'All Tools';
}


// --- Theme Management ---
function initTheme() {
  const themeToggleBtn = document.getElementById('theme-toggle');
  const htmlEl = document.documentElement;
  if (!themeToggleBtn) return;

  const moodIcon = themeToggleBtn.querySelector('i');

  // Check saved preference or system preference
  const savedTheme = localStorage.getItem('theme');
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

  let currentTheme = savedTheme || (systemDark ? 'dark' : 'light');
  applyTheme(currentTheme);

  themeToggleBtn.addEventListener('click', () => {
    currentTheme = currentTheme === 'light' ? 'dark' : 'light';
    applyTheme(currentTheme);
    localStorage.setItem('theme', currentTheme);
  });

  function applyTheme(theme) {
    htmlEl.setAttribute('data-theme', theme);
    if (theme === 'dark') {
      moodIcon.classList.replace('ph-moon', 'ph-sun');
    } else {
      moodIcon.classList.replace('ph-sun', 'ph-moon');
    }
  }
}

// --- View Toggle (Grid vs List) ---
function initViewToggle() {
  const btnGrid = document.getElementById('btn-view-grid');
  const btnList = document.getElementById('btn-view-list');
  const toolsGrid = document.querySelector('.tools-grid');

  if (!btnGrid || !btnList || !toolsGrid) return;

  btnGrid.addEventListener('click', () => {
    toolsGrid.classList.remove('list-view');
    btnGrid.classList.add('active');
    btnList.classList.remove('active');
  });

  btnList.addEventListener('click', () => {
    toolsGrid.classList.add('list-view');
    btnList.classList.add('active');
    btnGrid.classList.remove('active');
  });
}

function updatePageHeader(category) {
  const titleEl = document.getElementById('page-title');
  const subtitleEl = document.getElementById('page-subtitle');

  if (!titleEl || !subtitleEl) return;

  if (category === 'All Tools') {
    titleEl.textContent = 'Developer Utilities';
    subtitleEl.textContent = 'Essential tools to boost your productivity.';
  } else {
    titleEl.textContent = category;
    subtitleEl.textContent = `Explore our collection of ${category.toLowerCase()}.`;
  }
}
