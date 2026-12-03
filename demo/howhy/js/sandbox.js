// Menjalankan kode dari blok kode di iframe sandbox dan menampilkan keluarannya tepat di bawah blok itu.
const LIMIT = { js: 10_000, py: 120_000 };
const MAX_OUTPUT = 20_000;

export function runCode(lang, code, block, btn) {
  if (btn.disabled) return;
  let out = block.querySelector('.cb-out');
  if (!out) { out = document.createElement('pre'); out.className = 'cb-out'; block.append(out); }
  out.classList.remove('err'); out.textContent = 'Menjalankan…';
  const label = btn.textContent; btn.disabled = true; btn.textContent = 'Berjalan…';

  const frame = document.createElement('iframe');
  frame.setAttribute('sandbox', 'allow-scripts'); frame.hidden = true; frame.src = '/demo/howhy/sandbox.html';
  let text = '';
  const add = (t) => { text += (text ? '\n' : '') + t; };
  const finish = (note, failed) => {
    clearTimeout(timer); removeEventListener('message', onMessage); frame.remove();
    btn.disabled = false; btn.textContent = label;
    if (note) add(note);
    out.textContent = text.slice(0, MAX_OUTPUT) || '(Selesai tanpa keluaran)';
    out.classList.toggle('err', Boolean(failed));
  };
  const onMessage = (e) => {
    if (e.source !== frame.contentWindow) return;
    const d = e.data || {};
    if (d.type === 'ready') frame.contentWindow.postMessage({ lang, code }, '*');
    else if (d.type === 'status') out.textContent = String(d.text);
    else if (d.type === 'out') { add(String(d.text)); out.textContent = text.slice(0, MAX_OUTPUT); }
    else if (d.type === 'done') finish();
    else if (d.type === 'error') finish(String(d.text), true);
  };
  const timer = setTimeout(() => finish('Dihentikan: waktu habis.', true), LIMIT[lang]);
  addEventListener('message', onMessage);
  document.body.append(frame);
}
