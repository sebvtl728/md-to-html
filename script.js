// ── État global ──────────────────────────────
let importedFileName = null;
let debounceTimer    = null;

// ── Logo option ───────────────────────────────
const LOGO_URL = 'https://octopusdesign.fr/assets/centre-formation-logo-BnRu_lup.avif';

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
  requestAnimationFrame(() => {
    const raw    = editor.getValue();
    const html   = marked.parse(raw);
    const clean  = DOMPurify.sanitize(html);
    preview.innerHTML = clean;
    // Prepend logo si option activée
    const chkLogo = document.getElementById('chkLogo');
    if (chkLogo && chkLogo.checked) {
      const logoEl = document.createElement('div');
      logoEl.className = 'preview-logo';
      logoEl.innerHTML = `<img src="${LOGO_URL}" alt="Logo">`;
      preview.prepend(logoEl);
    }
    // Post-render: highlight.js sur les blocs de code
    preview.querySelectorAll('pre code').forEach(block => {
      hljs.highlightElement(block);
    });
    setStatus('Prêt');
  });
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

// ── Copier HTML ───────────────────────────────
const btnCopy = document.getElementById('btnCopy');

if (!navigator.clipboard) {
  btnCopy.disabled = true;
  btnCopy.title = 'Non supporté par ce navigateur';
  btnCopy.style.opacity = '.5';
  btnCopy.style.cursor = 'not-allowed';
}

btnCopy.addEventListener('click', async () => {
  if (!navigator.clipboard) return;
  try {
    await navigator.clipboard.writeText(preview.innerHTML);
    setStatus('Copié !', 2000);
  } catch {
    showToast("Impossible de copier — autorisez l'accès au presse-papier");
  }
});

// ── Thèmes de rendu CSS (pour export standalone) ─
const RENDER_THEMES_CSS = {
  github: `body{font-family:'Inter',sans-serif;font-size:15px;line-height:1.75;color:#24292f;max-width:800px;margin:40px auto;padding:0 20px}h1{font-size:2em;font-weight:800;border-bottom:1px solid #e2e8f0;padding-bottom:.4em;margin:0 0 .8em}h2{font-size:1.4em;font-weight:700;margin:1.4em 0 .6em}h3{font-size:1.15em;font-weight:600;margin:1.2em 0 .5em}p{margin-bottom:.9em}a{color:#2563eb}code{background:#f1f5f9;padding:.15em .4em;border-radius:4px;font-family:monospace;font-size:.87em;color:#e11d48}pre{background:#f1f5f9;border:1px solid #e2e8f0;border-radius:6px;padding:1em 1.2em;overflow-x:auto;margin-bottom:1em}pre code{background:none;color:inherit;padding:0}blockquote{border-left:4px solid #3b82f6;margin:1em 0;padding:.6em 1em;background:#dbeafe;color:#64748b;font-style:italic}hr{border:none;border-top:1px solid #e2e8f0;margin:1.5em 0}ul,ol{padding-left:1.6em;margin-bottom:.9em}li{margin-bottom:.3em}table{border-collapse:collapse;width:100%}th,td{border:1px solid #e2e8f0;padding:.5em .8em}th{background:#f1f5f9}`,
  notion: `body{font-family:Georgia,serif;font-size:16px;line-height:1.9;color:#37352f;max-width:720px;margin:40px auto;padding:0 20px}h1{font-size:1.9em;font-weight:700;margin:0 0 .8em}h2{font-size:1.35em;font-weight:600;margin:1.4em 0 .6em}p{margin-bottom:1em}a{color:#2563eb}code{background:#f1f5f9;padding:.15em .4em;border-radius:3px;font-family:monospace;font-size:.85em}pre{background:#f7f6f3;border-radius:4px;padding:1em 1.2em;overflow-x:auto}blockquote{border-left:3px solid #b0b0b0;margin:1em 0;padding:.4em 1em;color:#6b6b6b}hr{border:none;border-top:1px solid #e8e8e8;margin:2em 0}ul,ol{padding-left:1.4em;margin-bottom:1em}`,
  minimal: `body{font-family:system-ui,sans-serif;font-size:14px;line-height:1.6;color:#111;max-width:760px;margin:40px auto;padding:0 20px}h1,h2,h3{margin:.8em 0 .4em}a{color:#2563eb}code{background:#f5f5f5;padding:.1em .3em;font-size:.9em}pre{background:#f5f5f5;padding:1em;overflow-x:auto}blockquote{margin:1em 0;padding-left:1em;border-left:3px solid #ccc;color:#555}`,
  dark: `body{font-family:system-ui,sans-serif;font-size:14px;line-height:1.7;color:#f1f5f9;background:#1e293b;max-width:760px;margin:40px auto;padding:0 20px}h1,h2,h3{color:#f1f5f9;margin:.8em 0 .4em}a{color:#60a5fa}code{background:#334155;padding:.15em .4em;border-radius:4px;color:#fb7185}pre{background:#334155;border-radius:6px;padding:1em;overflow-x:auto}blockquote{border-left:4px solid #3b82f6;margin:1em 0;padding:.6em 1em;background:rgba(59,130,246,.1);color:#94a3b8}`
};

// ── Export .html ──────────────────────────────
function exportHTML() {
  if (!checkDeps()) return;
  const raw      = editor.getValue();
  const html     = DOMPurify.sanitize(marked.parse(raw));
  const theme    = renderSelect.value;
  const css      = RENDER_THEMES_CSS[theme] || RENDER_THEMES_CSS.github;
  const h1Match  = html.match(/<h1[^>]*>(.*?)<\/h1>/i);
  const title    = h1Match ? h1Match[1].replace(/<[^>]+>/g, '') : 'Document';
  const filename = importedFileName
    ? importedFileName.replace(/\.md$/i, '.html')
    : 'document.html';

  const chkLogo = document.getElementById('chkLogo');
  const logoHtml = (chkLogo && chkLogo.checked)
    ? `<div style="margin-bottom:24px;padding-bottom:16px;border-bottom:1px solid #e2e8f0"><img src="${LOGO_URL}" alt="Logo" style="max-height:70px;display:block"></div>\n`
    : '';

  const full = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
  <style>${css}</style>
</head>
<body>
${logoHtml}${html}
</body>
</html>`;

  const blob = new Blob([full], { type: 'text/html' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url; a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 100);
  setStatus('Exporté !', 2000);
}

document.getElementById('btnExport').addEventListener('click', exportHTML);

// ── Logo toggle ───────────────────────────────
document.getElementById('chkLogo').addEventListener('change', () => convertNow());

// ── Import .md ────────────────────────────────
const btnImport = document.getElementById('btnImport');
const fileInput = document.getElementById('fileInput');

btnImport.addEventListener('click', () => fileInput.click());

fileInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;

  if (!file.name.toLowerCase().endsWith('.md')) {
    alert('Seuls les fichiers .md sont acceptés.');
    fileInput.value = '';
    return;
  }
  if (file.size > 2 * 1024 * 1024) {
    alert('Fichier trop volumineux (max 2 Mo).');
    fileInput.value = '';
    return;
  }

  const reader = new FileReader();
  reader.onload  = (ev) => {
    importedFileName = file.name;
    editor.setValue(ev.target.result);
    convertNow();
    setStatus(`Importé : ${file.name}`, 2000);
  };
  reader.onerror = () => alert('Erreur lors de la lecture du fichier.');
  reader.readAsText(file, 'UTF-8');
  fileInput.value = '';
});

// ── Bouton Effacer (×) ────────────────────────
document.getElementById('btnClear').addEventListener('click', () => {
  if (!window.confirm("Effacer tout le contenu de l'éditeur ?")) return;
  editor.setValue('');
  importedFileName = null;
  preview.innerHTML = '';
  updateEditorInfo();
  setStatus('Éditeur effacé', 2000);
});
