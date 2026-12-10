// Phase 7: halaman HoWhy Hologram Desktop di web — unduh aplikasi, setujui kode login perangkat, kelola perangkat, lihat
// riwayat aksi yang dilaporkan aplikasi (tanpa isi file/teks/gambar). Semua data dari /api/v1/desktop/overview.
import { h, GET, POST, DEL, toast, fail, confirmDialog, skeleton, errorState, emptyState, dt, ago, num } from '../core.js';

const DECISION = { auto: ['ok', 'otomatis'], approved: ['ok', 'disetujui'], denied: ['warn', 'ditolak pengguna'], blocked: ['bad', 'diblokir izin'], stopped: ['bad', 'Emergency Stop'], info: ['', 'info'] };
export async function desktop(ctx) {
  const box = h('div.col');
  async function load() {
    box.replaceChildren(skeleton(3, 40));
    try {
      const d = await GET('/desktop/overview');
      const approve = h('div.card.col', h('h3', 'Setujui login perangkat'), h('p.muted.small', 'Masukkan kode yang tampil di aplikasi HoWhy Hologram Desktop. Hanya setujui kode yang Anda minta sendiri.'));
      const codeIn = h('input.input', { placeholder: 'XXXX-XXXX', maxlength: 9, value: ctx.query?.code || '', style: 'max-width:180px;font-family:var(--mono);letter-spacing:.1em', 'aria-label': 'Kode perangkat' });
      const info = h('div.small');
      const act = async (kind) => {
        const userCode = codeIn.value.trim().toUpperCase(); if (!/^[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(userCode)) { toast('Format kode XXXX-XXXX', 'warn'); return; }
        try {
          const l = await POST('/code/device/lookup', { userCode });
          if (l.client !== 'desktop') { info.textContent = 'Kode ini untuk HoWhy Code, bukan Hologram Desktop. Setujui di halaman HoWhy Code.'; return; }
          if (kind === 'approve' && !(await confirmDialog({ title: 'Hubungkan perangkat?', message: `Perangkat "${l.name || 'tanpa nama'}" akan bisa memakai akun Anda di Hologram Desktop. Aksi di komputer tetap dibatasi izin & konfirmasi di aplikasi.`, confirmLabel: 'Setujui' }))) return;
          await POST(`/code/device/${kind}`, { userCode }); toast(kind === 'approve' ? 'Perangkat terhubung. Kembali ke aplikasi.' : 'Login ditolak.'); codeIn.value = ''; load();
        } catch (e) { fail(e); }
      };
      approve.append(h('div.row.wrap', codeIn, h('button.btn.primary', { onclick: () => act('approve') }, 'Setujui'), h('button.btn.ghost', { onclick: () => act('deny') }, 'Tolak')), info);
      const devices = h('div.card.col', h('h3', `Perangkat terhubung (${d.devices.length})`),
        d.devices.length ? h('div.col', d.devices.map((x) => h('div.row.between', h('div', h('b', x.name || 'Perangkat'), h('div.xs.faint', `Terakhir dipakai ${x.lastUsedAt ? ago(x.lastUsedAt) : '—'} · sejak ${dt(x.createdAt)}`)),
          h('button.btn.ghost.sm', { onclick: async () => { if (await confirmDialog({ title: 'Cabut perangkat?', message: 'Aplikasi di perangkat itu harus login lagi.', danger: true, confirmLabel: 'Cabut' })) { try { await DEL(`/code/devices/${x.id}`); load(); } catch (e) { fail(e); } } } }, 'Cabut')))) : h('p.muted', 'Belum ada perangkat.'));
      const activity = h('div.card.col', h('h3', 'Aktivitas terbaru'), h('p.muted.small', 'Dilaporkan aplikasi: nama aksi, keputusan izin, dan ringkasan pendek — tanpa isi file, teks yang diketik, atau gambar layar.'),
        d.activity.length ? h('div.tbl-wrap', h('table.tbl', h('thead', h('tr', ['Waktu', 'Aksi', 'Keputusan', 'Hasil', 'Ringkasan'].map((t) => h('th', t)))),
          h('tbody', d.activity.map((a) => h('tr', h('td.xs', dt(a.createdAt)), h('td', h('code', a.tool)), h('td', h(`span.badge${DECISION[a.decision]?.[0] ? `.${DECISION[a.decision][0]}` : ''}`, DECISION[a.decision]?.[1] || a.decision)), h('td', a.status), h('td.small', a.summary || '—')))))) : h('p.muted', 'Belum ada aktivitas.'));
      const dl = d.download ? h('a.btn.primary', { href: d.download, download: '' }, `⬇ Unduh untuk Windows (v${d.version})`) : h('span.badge', 'Paket unduhan belum tersedia');
      box.replaceChildren(
        d.enabled ? null : h('div.alert.warn.mb', 'Hologram Desktop sedang dinonaktifkan administrator.'),
        h('div.card.col', h('h3', 'Pasang aplikasi'), h('ol.small', h('li', 'Butuh Windows 10/11, Node.js 20+, dan Microsoft Edge atau Chrome.'), h('li', 'Unduh, ekstrak, jalankan start.cmd.'), h('li', 'Di aplikasi: isi alamat server ini, tekan "Masuk dengan kode perangkat", lalu setujui kodenya di sini.')),
          h('div.row.wrap', dl, d.quota ? h('span.small.muted', `Kuota langkah AI: ${num(d.quota.used)} / ${d.quota.limit == null ? '∞' : num(d.quota.limit)} per hari`) : null),
          h('p.small.muted', 'Aplikasi berjalan dengan hak akun Windows Anda. Batasnya: 4 tingkat izin (bawaan READ ONLY), daftar izin, konfirmasi setiap aksi yang mengubah sesuatu, dan tombol EMERGENCY STOP.')),
        h('div.grid.g2', approve, devices), activity);
    } catch (e) { box.replaceChildren(errorState(e, load)); }
  }
  load();
  return h('div.page', h('div.page-h', h('div', h('h2', 'HoWhy Hologram Desktop'), h('p', 'Asisten suara untuk Windows — memakai Central Brain yang sama, dengan izin yang Anda kendalikan.'))), box);
}
export { emptyState };
