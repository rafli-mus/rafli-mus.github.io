// Minimal, safe Markdown renderer. Everything is HTML-escaped FIRST; only whitelisted tags are produced and
// only http(s)/mailto links are allowed, so model output can never inject script or attributes.
import { esc, copyText, h, api, download, toast } from './core.js';
import { renderChart } from './chart.js';

const KW = {
  js: 'const let var function return if else for while do switch case break continue new class extends import from export default async await try catch finally throw typeof instanceof in of null undefined true false this super yield static get set',
  py: 'def class return if elif else for while in not and or is import from as with try except finally raise lambda None True False pass break continue yield async await global nonlocal self',
  sql: 'select from where group by order having insert into values update set delete create table alter drop join left right inner outer on as and or not null is in like limit offset distinct union primary key foreign references index',
  bash: 'if then else fi for do done while case esac function echo cd ls cat grep sudo export source return exit',
  css: 'important',
  go: 'func package import var const type struct interface return if else for range switch case default go defer chan map nil true false',
  java: 'public private protected class interface extends implements static final void int long double boolean new return if else for while try catch finally throw throws import package null true false this super',
  php: 'function class public private protected static return if else elseif foreach for while echo new null true false namespace use',
};
const ALIAS = { javascript: 'js', jsx: 'js', ts: 'js', typescript: 'js', tsx: 'js', node: 'js', json: 'js', python: 'py', sh: 'bash', shell: 'bash', zsh: 'bash', c: 'java', cpp: 'java', 'c++': 'java', csharp: 'java', cs: 'java', kotlin: 'java', rust: 'go', golang: 'go', mysql: 'sql', postgres: 'sql' };

function highlight(code, lang) {
  const key = ALIAS[lang] || lang; const kws = new Set((KW[key] || '').split(' ').filter(Boolean));
  const hash = ['py', 'bash'].includes(key); const dash = key === 'sql';
  const re = new RegExp(`(\\/\\*[\\s\\S]*?\\*\\/|${hash ? '#[^\\n]*' : dash ? '--[^\\n]*' : '\\/\\/[^\\n]*'})|("(?:\\\\.|[^"\\\\\\n])*"|'(?:\\\\.|[^'\\\\\\n])*'|\`(?:\\\\.|[^\`\\\\])*\`)|(\\b\\d+(?:\\.\\d+)?\\b)|([A-Za-z_$][\\w$]*)(\\s*\\()?`, 'g');
  let out = ''; let last = 0; let m;
  while ((m = re.exec(code))) {
    out += esc(code.slice(last, m.index)); last = re.lastIndex;
    const [all, com, str, n, id, call] = m;
    if (com) out += `<span class="tok-c">${esc(com)}</span>`;
    else if (str) out += `<span class="tok-s">${esc(str)}</span>`;
    else if (n) out += `<span class="tok-n">${esc(n)}</span>`;
    else if (id && (kws.has(id) || kws.has(id.toLowerCase()) && key === 'sql')) out += `<span class="tok-k">${esc(id)}</span>${esc(call || '')}`;
    else if (id && call) out += `<span class="tok-f">${esc(id)}</span>${esc(call)}`;
    else out += esc(all);
  }
  return out + esc(code.slice(last));
}

// Rumus LaTeX. KaTeX memakai trust:false, jadi perintah yang bisa menyisipkan tautan atau HTML ditolak.
function math(tex, display) {
  if (!window.katex) return esc(display ? `$$${tex}$$` : `$${tex}$`);
  return window.katex.renderToString(tex, { displayMode: display, throwOnError: false, trust: false, strict: 'ignore', output: 'html' });
}
const safeUrl = (u) => (/^(https?:\/\/|mailto:)/i.test(u) ? u : null);
function inline(s) {
  const codes = [];
  s = s.replace(/`([^`\n]+)`/g, (_, c) => { codes.push(`<code>${esc(c)}</code>`); return `\u0000${codes.length - 1}\u0000`; });
  // $ harus menempel rumusnya dan tidak diikuti angka, supaya harga seperti $5 dan $10 tetap teks biasa.
  s = s.replace(/\\\((.+?)\\\)|(?<![\\$\w])\$(?![\s$])([^$\n]+?)(?<!\s)\$(?![\d$])/g, (_, a, b) => { codes.push(math(a ?? b, false)); return `\u0000${codes.length - 1}\u0000`; });
  s = esc(s);
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => { const url = safeUrl(u.replace(/&amp;/g, '&')); return url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer nofollow">${t}</a>` : m; });
  s = s.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>').replace(/~~([^~\n]+)~~/g, '<del>$1</del>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => codes[+i]);
}

export function renderMarkdown(src) {
  src = String(src || '').replace(/\[\[CHAT\]\]/gi, '').replace(/\[\[DETAIL\]\]/gi, '\n\n');
  const lines = String(src || '').replace(/\r\n?/g, '\n').split('\n'); const out = []; let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const fence = /^\s*(```|~~~)\s*([\w+#.-]*)/.exec(line);
    if (fence) { // fenced code (also tolerates an unterminated block while streaming)
      const buf = []; i++;
      while (i < lines.length && !lines[i].trim().startsWith(fence[1])) buf.push(lines[i++]);
      i++; const lang = (fence[2] || '').toLowerCase(); const code = buf.join('\n');
      const file = /^\s*(?:```|~~~)\s*file[:\s]\s*(.+?)\s*$/i.exec(line);
      if (file) { out.push(`<div class="filecard" data-name="${esc(file[1])}" data-content="${esc(code)}"><span class="fc-name">📄 ${esc(file[1])}</span><button type="button" class="btn sm primary" data-make>Unduh</button></div>`); continue; }
      if (lang === 'chart') { const svg = renderChart(code); out.push(svg ? `<div class="chart-box">${svg}</div>` : '<div class="chart-box muted small">Menyusun grafik…</div>'); continue; }
      if (lang === 'mermaid') { out.push(`<div class="mermaid-box" data-src="${esc(code)}"><div class="muted small">Menyusun diagram…</div></div>`); continue; }
      const runnable = { js: 'js', javascript: 'js', py: 'py', python: 'py' }[lang];
      out.push(`<div class="codeblock"><div class="cb-h"><span>${esc(lang || 'kode')}</span><span class="cb-acts">${runnable ? `<button type="button" data-run="${runnable}">Jalankan</button>` : ''}<button type="button" data-copy>Salin</button></span></div><pre><code>${highlight(code, lang)}</code></pre></div>`); continue;
    }
    if (/^\s*$/.test(line)) { i++; continue; }
    const mathOpen = /^\s*(\$\$|\\\[)(.*)$/.exec(line);
    if (mathOpen) {
      const close = mathOpen[1] === '$$' ? '$$' : '\\]'; const buf = [mathOpen[2]]; let found = mathOpen[2].includes(close); let j = i + 1;
      while (!found && j < lines.length) { buf.push(lines[j]); found = lines[j].includes(close); j++; }
      if (found) { const all = buf.join('\n'); out.push(`<div class="math-block">${math(all.slice(0, all.indexOf(close)), true)}</div>`); i = j; continue; }
    }
    let m;
    if ((m = /^(#{1,4})\s+(.*)$/.exec(line))) { out.push(`<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`); i++; continue; }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) { out.push('<hr>'); i++; continue; }
    if (/^\s*>/.test(line)) { const buf = []; while (i < lines.length && /^\s*>/.test(lines[i])) buf.push(lines[i++].replace(/^\s*>\s?/, '')); out.push(`<blockquote>${renderMarkdown(buf.join('\n'))}</blockquote>`); continue; }
    if (/^\s*\|.*\|\s*$/.test(line) && /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(lines[i + 1] || '')) {
      const cells = (l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => inline(c.trim()));
      const head = cells(line); i += 2; const rows = [];
      while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) rows.push(cells(lines[i++]));
      out.push(`<table><thead><tr>${head.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`); continue;
    }
    if ((m = /^(\s*)([-*+]|\d+[.)])\s+/.exec(line))) {
      const ordered = /\d/.test(m[2]); const items = [];
      while (i < lines.length && (m = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/.exec(lines[i]))) {
        let text = m[3]; i++;
        while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^\s*([-*+]|\d+[.)])\s+/.test(lines[i])) text += ` ${lines[i++].trim()}`;
        items.push(`<li>${inline(text)}</li>`);
      }
      out.push(`<${ordered ? 'ol' : 'ul'}>${items.join('')}</${ordered ? 'ol' : 'ul'}>`); continue;
    }
    const buf = [line]; i++;
    while (i < lines.length && lines[i].trim() && !/^(\s*(```|~~~)|#{1,4}\s|\s*>|\s*([-*+]|\d+[.)])\s)/.test(lines[i])) buf.push(lines[i++]);
    out.push(`<p>${buf.map(inline).join('<br>')}</p>`);
  }
  return out.join('');
}

async function makeFile(btn) {
  const card = btn.closest('.filecard'); const label = btn.textContent; btn.disabled = true; btn.textContent = 'Membuat…';
  try {
    const res = await api('POST', '/chat/make-file', { name: card.dataset.name, content: card.dataset.content }, { raw: true });
    download(card.dataset.name, await res.blob());
  } catch (e) { toast(e.message || 'File gagal dibuat', 'err'); } finally { btn.disabled = false; btn.textContent = label; }
}
// Mermaid cukup besar, jadi hanya dimuat saat ada diagram. Selama jawaban masih mengalir, diagram belum digambar.
let mermaidReady;
function loadMermaid() {
  mermaidReady = mermaidReady || new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = '/demo/howhy/vendor/mermaid/mermaid.min.js';
    s.onload = () => { window.mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: document.documentElement.dataset.theme === 'light' ? 'default' : 'dark' }); ok(window.mermaid); };
    s.onerror = no; document.head.append(s);
  });
  return mermaidReady;
}
let diagramId = 0;
async function drawDiagrams(root) {
  const boxes = [...root.querySelectorAll('.mermaid-box')]; if (!boxes.length) return;
  try {
    const mermaid = await loadMermaid();
    for (const box of boxes) {
      try { const { svg } = await mermaid.render(`howhy-d${++diagramId}`, box.dataset.src); box.innerHTML = svg; }
      catch { box.replaceChildren(h('pre.small', box.dataset.src)); }
    }
  } catch { boxes.forEach((b) => b.replaceChildren(h('pre.small', b.dataset.src))); }
}
// Element with rendered markdown; copy buttons inside code blocks work through delegation.
export function mdEl(src) {
  const el = h('div.md', { html: renderMarkdown(src) });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-copy]'); if (b) copyText(b.closest('.codeblock').querySelector('code').textContent);
    const r = e.target.closest('[data-run]');
    if (r) { const block = r.closest('.codeblock'); import('./sandbox.js').then(({ runCode }) => runCode(r.dataset.run, block.querySelector('code').textContent, block, r)); }
    const f = e.target.closest('[data-make]');
    if (f) makeFile(f);
  });
  drawDiagrams(el);
  return el;
}
export function setMd(el, src) { el.innerHTML = renderMarkdown(src); }
