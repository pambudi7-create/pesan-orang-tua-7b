// Helper fetch ke GAS. POST pakai text/plain agar tidak memicu preflight CORS.
const API = (() => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  async function once(body) {
    const res = await fetch(GAS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body),
      redirect: 'follow'
    });
    return res.json();
  }
  // retry maks 2x untuk error jaringan / AI_BUSY
  async function call(action, data = {}, onRetry) {
    const body = Object.assign({ action }, data);
    let last;
    for (let i = 0; i < 3; i++) {
      try {
        last = await once(body);
        if (last.code !== 'AI_BUSY' || i === 2) return last;
      } catch (e) {
        last = { success: false, code: 'NETWORK', message: 'Koneksi terputus. Tulisanmu aman di HP, coba lagi ya.', data: {} };
        if (i === 2) return last;
      }
      if (onRetry) onRetry();
      await sleep(1000 + Math.random() * 2000);
    }
    return last;
  }
  return { call };
})();
