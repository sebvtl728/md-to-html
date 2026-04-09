// ── État global ──────────────────────────────
let importedFileName = null;
let debounceTimer    = null;

// ── Init CodeMirror ──────────────────────────
// Note: convertNow() et exportHTML() sont référencées ici via closures.
// Elles sont définies plus bas dans ce fichier. En JS, les closures dans
// extraKeys sont évaluées à l'appel (pas à la définition), ce qui fonctionne
// car tout script.js est chargé avant toute interaction utilisateur.
const editor = CodeMirror.fromTextArea(document.getElementById('editor'), {
  mode:           'markdown',
  theme:          'default',
  lineNumbers:    true,
  lineWrapping:   true,
  autofocus:      true,
  tabSize:        2,
  indentWithTabs: false,
  extraKeys: {
    'Ctrl-Enter': () => convertNow(),
    // 'handled' est requis dans CodeMirror 5 pour bloquer l'event natif du navigateur
    'Ctrl-S':     (cm) => { exportHTML(); return 'handled'; }
  }
});

// Contenu de démonstration
editor.setValue(`# Titre Principal\n\n## Introduction\n\nTexte avec du **gras**, de l'*italique* et du \`code inline\`.\n\n> Ceci est une citation en bloc.\n\n## Liste\n\n- Premier élément\n- Deuxième élément\n- Troisième élément\n\n[Lien exemple](https://example.com)\n\n---\n\n\`\`\`js\nconsole.log('Hello, World!');\n\`\`\`\n`);

// ── Éléments DOM ─────────────────────────────
const preview      = document.getElementById('preview');
const editorInfo   = document.getElementById('editorInfo');
const statusState  = document.getElementById('statusState');

// ── Vérification dépendances CDN ─────────────
function checkDeps() {
  if (typeof marked === 'undefined') {
    preview.innerHTML = '<p style="color:#e11d48">⚠ marked.js non chargé. Vérifiez votre connexion.</p>';
    return false;
  }
  if (typeof DOMPurify === 'undefined') {
    alert('⚠ DOMPurify non chargé. La conversion est désactivée pour des raisons de sécurité.');
    return false;
  }
  return true;
}

// ── Status bar ────────────────────────────────
let statusTimer = null;
function setStatus(msg, duration = 0) {
  statusState.innerHTML = `<span class="status-dot"></span> ${msg}`;
  if (duration > 0) {
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => setStatus('Prêt'), duration);
  }
}

// ── Conversion ────────────────────────────────
function convertNow() {
  clearTimeout(debounceTimer);
  if (!checkDeps()) return;
  setStatus('Conversion...');
  const raw    = editor.getValue();
  const html   = marked.parse(raw);
  const clean  = DOMPurify.sanitize(html);
  preview.innerHTML = clean;
  // Post-render: highlight.js sur les blocs de code
  preview.querySelectorAll('pre code').forEach(block => {
    hljs.highlightElement(block);
  });
  setStatus('Prêt');
}

// ── Debounce 300ms sur l'input ────────────────
editor.on('change', () => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(convertNow, 300);
  updateEditorInfo();
});

// ── Compteur mots/lignes ──────────────────────
function updateEditorInfo() {
  const text  = editor.getValue();
  const words = text.trim() === '' ? 0 : text.trim().split(/\s+/).length;
  const lines = editor.lineCount();
  editorInfo.textContent = `${words} mots · ${lines} lignes`;
}

// ── Trigger initial ───────────────────────────
convertNow();
updateEditorInfo();

// ── Toast d'erreur ────────────────────────────
function showToast(msg) {
  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    toast.style.cssText = [
      'position:fixed', 'bottom:40px', 'left:50%', 'transform:translateX(-50%)',
      'background:#1e293b', 'color:#f1f5f9', 'padding:10px 20px',
      'border-radius:6px', 'font-size:13px', 'z-index:9999',
      'box-shadow:0 4px 12px rgba(0,0,0,.3)', 'pointer-events:none',
      'transition:opacity .3s'
    ].join(';');
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.style.opacity = '1';
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => { toast.style.opacity = '0'; }, 3000);
}

// ── Éléments toolbar ─────────────────────────
const renderSelect = document.getElementById('renderTheme');
const previewWrap  = document.getElementById('previewWrap');
const statusTheme  = document.getElementById('statusTheme');

// ── Toggle Light/Dark ─────────────────────────
const themeToggle = document.getElementById('themeToggle');

function updateStatusTheme() {
  const theme  = document.documentElement.dataset.theme === 'dark' ? 'Dark Mode' : 'Light Mode';
  const render = renderSelect.options[renderSelect.selectedIndex].text;
  statusTheme.textContent = `Thème: ${render} · ${theme}`;
}

function handleDarkModeForSombreTheme(isDark) {
  const sombreOption = renderSelect.querySelector('option[value="dark"]');
  if (isDark) {
    sombreOption.disabled = true;
    sombreOption.text = 'Sombre (indisponible en dark mode)';
    if (renderSelect.value === 'dark') {
      renderSelect.value = 'minimal';
      applyRenderTheme('minimal');
    }
  } else {
    sombreOption.disabled = false;
    sombreOption.text = 'Sombre';
  }
}

themeToggle.addEventListener('click', () => {
  const html   = document.documentElement;
  const isDark = html.dataset.theme !== 'dark';
  html.dataset.theme = isDark ? 'dark' : 'light';
  editor.setOption('theme', isDark ? 'dracula' : 'default');
  handleDarkModeForSombreTheme(isDark);
  updateStatusTheme();
});

// ── Thème de rendu ────────────────────────────
function applyRenderTheme(theme) {
  previewWrap.dataset.renderTheme = theme;
  updateStatusTheme();
}

renderSelect.addEventListener('change', () => {
  applyRenderTheme(renderSelect.value);
});

// ── Bouton Convertir ──────────────────────────
document.getElementById('btnConvert').addEventListener('click', () => {
  convertNow();
});

// ── Init thèmes ───────────────────────────────
handleDarkModeForSombreTheme(false);
applyRenderTheme('github');
updateStatusTheme();
