/* LAGZERO — bridge DEMO untuk web portofolio.
   Di aplikasi Android, window.LagNative disediakan kode Java (ping TCP, suhu baterai, RAM, dll).
   Browser tidak bisa mengukur itu, jadi di sini angkanya SIMULASI dan halaman diberi label "DEMO". */
(function (w) {
  const rnd = (a, b) => a + Math.random() * (b - a);
  const r1 = (x) => Math.round(x * 10) / 10;
  let temp = r1(rnd(33.5, 36.5)), bat = Math.round(rnd(62, 88)), charging = false;

  const GAMES = [
    { pkg: 'com.mobile.legends', label: 'Mobile Legends', installed: true },
    { pkg: 'com.tencent.ig', label: 'PUBG Mobile', installed: true },
    { pkg: 'com.dts.freefireth', label: 'Free Fire', installed: true },
    { pkg: 'com.miHoYo.GenshinImpact', label: 'Genshin Impact', installed: false },
  ];
  const APPS = [
    { pkg: 'com.miHoYo.GenshinImpact', label: 'Genshin Impact' },
    { pkg: 'com.supercell.clashofclans', label: 'Clash of Clans' },
    { pkg: 'com.roblox.client', label: 'Roblox' },
    { pkg: 'com.ea.games.r3_row', label: 'Real Racing 3' },
  ];

  function network() {
    const hosts = ['1.1.1.1', '8.8.8.8', 'speed.cloudflare.com'];
    const eps = hosts.map((h) => ({ host: h, ok: true, avg: rnd(18, 46), jitter: rnd(1.5, 9), loss: Math.random() < .85 ? 0 : 1 }));
    const best = eps.slice().sort((a, b) => a.avg - b.avg)[0];
    return { ok: true, ping: best.avg, jitter: best.jitter, loss: best.loss, bestHost: best.host,
      download: r1(rnd(18, 64)), upload: r1(rnd(6, 22)), endpoints: eps, ts: Date.now() };
  }

  const handlers = {
    network: () => [2600, network()],
    boost: () => {
      const be = network(), af = network();
      af.ping = Math.max(12, be.ping - rnd(-2, 6));
      return [3200, { before: be, after: af, pingDelta: Math.round(be.ping - af.ping), jitterDelta: Math.round(be.jitter - af.jitter),
        actions: ['Wi-Fi ditahan ke mode performa tinggi (WifiLock)', 'CPU WakeLock aktif selama sesi', 'Cache memori LAGZERO dilepas'] }];
    },
    checkUpdate: () => [900, { latest: '1.0.0', newer: false }],
    update: () => [600, { ok: false }],
  };

  w.LagNative = {
    capabilities: () => JSON.stringify({ device: true, update: false }),
    deviceInfo: () => JSON.stringify({ model: 'POCO F7', android: '15', sdk: 35, cpuCores: 8 }),
    deviceStatus: () => {
      temp = r1(Math.min(41.5, Math.max(31, temp + rnd(-.25, .3))));
      const total = 12 * 1024 ** 3, used = rnd(.52, .68);
      return JSON.stringify({ batteryPct: bat, batteryTemp: temp, charging, cpuFreqMhz: Math.round(rnd(1400, 3100) / 100) * 100,
        memTotal: total, memAvail: Math.round(total * (1 - used)), memUsedPct: Math.round(used * 100), memLow: false, thermal: temp >= 40 ? 2 : 0, conn: 'wifi' });
    },
    games: () => JSON.stringify({ games: GAMES }),
    installedApps: () => JSON.stringify({ apps: APPS }),
    appVersion: () => '1.0.0 · demo web',
    appIcon: () => '',
    launchGame: () => '',
    openSetting: () => '',
    call: (method, json) => {
      const { id } = JSON.parse(json);
      const h = handlers[method];
      const [ms, res] = h ? h() : [300, null];
      setTimeout(() => w.__lzResolve && w.__lzResolve(id, res), ms);
    },
  };

  // penanda DEMO supaya pengunjung tahu ini simulasi
  addEventListener('DOMContentLoaded', () => {
    const s = document.createElement('style');
    s.textContent = '#lz-demo{position:fixed;z-index:99;top:22px;right:64px;white-space:nowrap;padding:4px 8px;border-radius:99px;font:600 10px/1 system-ui,sans-serif;letter-spacing:.12em;color:#00E676;background:rgba(0,230,118,.1);border:1px solid rgba(0,230,118,.35);pointer-events:none}';
    document.head.appendChild(s);
    const b = document.createElement('div'); b.id = 'lz-demo'; b.textContent = 'DEMO · SIMULASI';
    document.body.appendChild(b);
  });
})(window);
