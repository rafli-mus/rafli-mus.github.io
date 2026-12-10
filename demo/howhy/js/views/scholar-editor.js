// Phase 6 final: Rich Text (Visual) editor untuk Workspace Scholar. Sumber kebenaran tetap Markdown di <textarea> (autosave,
// optimistic locking, riwayat versi tidak berubah). Mode Visual = contenteditable dengan subset format akademik:
// heading 1–3, paragraf, tebal, miring, daftar berpoin/bernomor, kutipan, dan penanda sitasi [@kunci] (tidak bisa diedit
// sebagian). Blok yang tidak didukung (tabel, blok kode) ditampilkan sebagai blok mentah yang dikembalikan APA ADANYA.
// Konversi hanya terjadi saat pengguna mengetik di mode Visual, jadi dokumen yang hanya dibuka tidak pernah diubah.
import { h, esc } from '../core.js';

const CITE = /\[@[^\]\n]{1,200}\]/g;
function inlineMd(s) {
  // escape dulu, lalu pola Markdown yang didukung (urutan penting: sitasi → tebal → miring)
  return esc(s).replace(CITE, (m) => `<span class="sc-cite" contenteditable="false">${m}</span>`)
    .replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<i>$2</i>');
}
const b64 = (s) => btoa(unescape(encodeURIComponent(s))); const unb64 = (s) => decodeURIComponent(escape(atob(s)));

/** Markdown (subset) → HTML untuk contenteditable. */
export function mdToHtml(md) {
  const lines = String(md || '').replace(/\r\n?/g, '\n').split('\n'); const out = []; let i = 0;
  const raw = (block) => out.push(`<pre class="sc-raw" contenteditable="false" data-raw="${b64(block)}">${esc(block)}</pre>`);
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    if (/^\s*(```|~~~)/.test(l)) { const st = i++; while (i < lines.length && !/^\s*(```|~~~)/.test(lines[i])) i++; i = Math.min(i + 1, lines.length); raw(lines.slice(st, i).join('\n')); continue; }
    if (/^\s*\|/.test(l)) { const st = i; while (i < lines.length && /^\s*\|/.test(lines[i])) i++; raw(lines.slice(st, i).join('\n')); continue; }
    let m;
    if ((m = /^(#{1,3})\s+(.*)$/.exec(l))) { out.push(`<h${m[1].length}>${inlineMd(m[2])}</h${m[1].length}>`); i++; continue; }
    if (/^#{4,6}\s/.test(l) || /^\s{2,}([-*+]|\d+[.)])\s/.test(l)) { raw(l); i++; continue; } // heading dalam / daftar bersarang: dipertahankan mentah
    if (/^[-*+]\s+/.test(l) || /^\d+[.)]\s+/.test(l)) {
      const ordered = /^\d/.test(l); const items = [];
      while (i < lines.length && (ordered ? /^\d+[.)]\s+/ : /^[-*+]\s+/).test(lines[i])) { items.push(`<li>${inlineMd(lines[i].replace(/^([-*+]|\d+[.)])\s+/, ''))}</li>`); i++; }
      out.push(`<${ordered ? 'ol' : 'ul'}>${items.join('')}</${ordered ? 'ol' : 'ul'}>`); continue;
    }
    if (/^>\s?/.test(l)) { const q = []; while (i < lines.length && /^>\s?/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, '')); out.push(`<blockquote>${q.map(inlineMd).join('<br>')}</blockquote>`); continue; }
    const p = []; while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|[-*+]\s|\d+[.)]\s|>|\s*\||\s*```|\s*~~~)/.test(lines[i])) p.push(lines[i++]);
    out.push(`<p>${p.map(inlineMd).join('<br>')}</p>`);
  }
  return out.join('') || '<p><br></p>';
}

// Spasi di tepi dipindah ke luar penanda (Markdown tidak mengenali "**teks **").
function wrapMark(x, mk) { if (!x.trim()) return x; const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(x); return `${m[1]}${mk}${m[2]}${mk}${m[3]}`; }
// Chrome memecah tebal/miring di sekitar sitasi yang tidak bisa diedit: "**A** [@k]**B**" → "**A [@k]B**".
function mergeMarks(s) {
  let prev;
  do { prev = s; s = s.replace(/\*\*([^*\n]+?)\*\*(\s*\[@[^\]\n]+\]\s*)\*\*([^*\n]+?)\*\*/g, '**$1$2$3**').replace(/(^|[^*])\*([^*\n]+?)\*(\s*\[@[^\]\n]+\]\s*)\*([^*\n]+?)\*(?!\*)/g, '$1*$2$3$4*'); } while (s !== prev);
  return s;
}
function inlineOf(node) { return mergeMarks(inlineRaw(node)); }
function inlineRaw(node) {
  let s = '';
  for (const n of node.childNodes) {
    if (n.nodeType === 3) { s += n.nodeValue.replace(/ /g, ' '); continue; }
    if (n.nodeType !== 1) continue;
    const t = n.tagName;
    if (t === 'BR') s += '\n';
    else if (n.classList.contains('sc-cite')) s += n.textContent;
    else if (t === 'B' || t === 'STRONG') s += wrapMark(inlineOf(n), '**');
    else if (t === 'I' || t === 'EM') s += wrapMark(inlineOf(n), '*');
    else if (['DIV', 'P'].includes(t)) s += `${s && !s.endsWith('\n') ? '\n' : ''}${inlineOf(n)}`;
    else s += inlineOf(n);
  }
  return s;
}
/** HTML contenteditable → Markdown. */
export function htmlToMd(root) {
  const blocks = [];
  const lines = (s) => s.replace(/\n{2,}/g, '\n').replace(/[ \t]+\n/g, '\n').trim();
  for (const n of root.childNodes) {
    if (n.nodeType === 3) { const t = n.nodeValue.trim(); if (t) blocks.push(t); continue; }
    if (n.nodeType !== 1) continue;
    const t = n.tagName;
    if (n.classList.contains('sc-raw')) { try { blocks.push(unb64(n.dataset.raw)); } catch { blocks.push(n.textContent); } continue; }
    if (/^H[1-6]$/.test(t)) { const lvl = Math.min(3, Number(t[1])); const x = lines(inlineOf(n)).replace(/\n/g, ' '); if (x) blocks.push(`${'#'.repeat(lvl)} ${x}`); continue; }
    if (t === 'UL' || t === 'OL') { const items = [...n.children].filter((c) => c.tagName === 'LI').map((li, k) => `${t === 'OL' ? `${k + 1}.` : '-'} ${lines(inlineOf(li)).replace(/\n/g, ' ')}`).filter((x) => !/^(-|\d+\.)\s*$/.test(x)); if (items.length) blocks.push(items.join('\n')); continue; }
    if (t === 'BLOCKQUOTE') { const x = lines(inlineOf(n)); if (x) blocks.push(x.split('\n').map((q) => `> ${q}`).join('\n')); continue; }
    const x = lines(inlineOf(n)); if (x) blocks.push(x);
  }
  return blocks.join('\n\n');
}
/** Bentuk kanonik Markdown subset (untuk membandingkan apakah mode Visual akan mengubah format). */
export function canonical(md) { const d = document.createElement('div'); d.innerHTML = mdToHtml(md); return htmlToMd(d); }

/**
 * Pasang editor Visual di samping textarea Markdown.
 * @param {HTMLTextAreaElement} textarea  sumber kebenaran
 * @param {{ onChange: () => void }} o     dipanggil setelah textarea diperbarui dari mode Visual
 */
export function visualEditor(textarea, { onChange }) {
  const area = h('div.sc-visual.md.prose', { contenteditable: 'true', role: 'textbox', 'aria-multiline': 'true', 'aria-label': 'Editor visual dokumen', spellcheck: 'true' });
  const cmd = (c, v) => { area.focus(); document.execCommand(c, false, v); sync(); };
  const btn = (label, title, fn) => h('button.btn.ghost.sm', { type: 'button', title, 'aria-label': title, onmousedown: (e) => e.preventDefault(), onclick: fn }, label);
  const bar = h('div.sc-rt', { role: 'toolbar', 'aria-label': 'Format teks' },
    btn('B', 'Tebal', () => cmd('bold')), btn('I', 'Miring', () => cmd('italic')),
    btn('H1', 'Judul 1', () => cmd('formatBlock', 'H1')), btn('H2', 'Judul 2', () => cmd('formatBlock', 'H2')), btn('H3', 'Judul 3', () => cmd('formatBlock', 'H3')), btn('¶', 'Paragraf', () => cmd('formatBlock', 'P')),
    btn('•', 'Daftar berpoin', () => cmd('insertUnorderedList')), btn('1.', 'Daftar bernomor', () => cmd('insertOrderedList')), btn('❝', 'Kutipan', () => cmd('formatBlock', 'BLOCKQUOTE')),
    btn('↶', 'Urungkan', () => cmd('undo')), btn('↷', 'Ulangi', () => cmd('redo')));
  let last = null;
  function sync() { const md = htmlToMd(area); if (md !== last) { last = md; textarea.value = md; onChange?.(); } }
  area.addEventListener('input', sync);
  // tempel selalu sebagai teks biasa (tidak membawa HTML/script dari luar)
  area.addEventListener('paste', (e) => { e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain')); });
  area.addEventListener('drop', (e) => e.preventDefault());
  return {
    el: h('div.sc-visual-wrap', bar, area),
    load() { area.innerHTML = mdToHtml(textarea.value); last = null; const changes = canonical(textarea.value) !== textarea.value.replace(/\r\n?/g, '\n').trim(); return { changesFormat: changes }; },
    insert(text) { area.focus(); document.execCommand('insertText', false, text); sync(); },
    area,
  };
}
