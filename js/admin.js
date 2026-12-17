(() => {
  const $ = id => document.getElementById(id);
  const G = { token: sessionStorage.getItem('gtok'), rows: [], filter: 'all', sel: new Set() };

  function toast(m) { const t = $('toast'); t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 4000); }
  function el(tag, props = {}, ...kids) {
    const e = document.createElement(tag);
    for (const k in props) { if (k === 'class') e.className = props[k]; else if (k === 'text') e.textContent = props[k]; else e[k] = props[k]; }
    kids.forEach(k => k && e.append(k));
    return e;
  }
  const fmt = iso => { if (!iso) return ''; const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); };

  function logout(msg) {
    sessionStorage.removeItem('gtok'); G.token = null;
    $('g-main').hidden = true; $('g-login').hidden = false;
    if (msg) toast(msg);
  }

  $('gf-login').addEventListener('submit', async e => {
    e.preventDefault();
    const err = $('g-err'); err.hidden = true;
    const b = $('g-btn'); b.disabled = true; b.textContent = 'Masuk…';
    const r = await API.call('guruLogin', { password: $('gpw').value });
    b.disabled = false; b.textContent = 'Masuk';
    if (!r.success) { err.textContent = r.message; err.hidden = false; return; }
    $('gpw').value = ''; G.token = r.data.token; sessionStorage.setItem('gtok', G.token);
    load();
  });
  $('g-out').onclick = () => logout();
  $('g-refresh').onclick = () => load();

  async function load() {
    const r = await API.call('guruList', { token: G.token });
    if (!r.success) {
      if (r.code === 'UNAUTHORIZED') return logout(r.message);
      return toast(r.message);
    }
    G.rows = r.data.rows;
    if (!$('g-tpl').value) $('g-tpl').value = r.data.template;
    $('g-fonnte').textContent = r.data.fonnte ? '✅ Fonnte terhubung.' : '⚠ Token Fonnte belum diatur (menu spreadsheet: Pesan 7B → Atur token Fonnte).';
    $('g-login').hidden = true; $('g-main').hidden = false;
    $('g-upd').textContent = 'Diperbarui ' + new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    render();
  }

  function render() {
    const c = { Final: 0, Draft: 0, Belum: 0 };
    G.rows.forEach(r => c[r.status] = (c[r.status] || 0) + 1);
    $('n-final').textContent = c.Final; $('n-draft').textContent = c.Draft; $('n-belum').textContent = c.Belum;
    $('n-sel').textContent = G.sel.size;
    const list = $('g-list'); list.textContent = '';
    G.rows.filter(r => G.filter === 'all' || r.status === G.filter).forEach(r => list.append(row(r)));
    if (!list.children.length) list.append(el('p', { class: 'hint', text: 'Tidak ada data.' }));
  }

  function block(title, text) {
    if (!text) return null;
    return el('div', { class: 'blk' }, el('h4', { text: title }), el('div', { class: 'paper', text }));
  }

  function row(r) {
    const cb = el('input', { type: 'checkbox', checked: G.sel.has(r.id), ariaLabel: 'Tandai ' + r.nama });
    cb.onchange = () => { cb.checked ? G.sel.add(r.id) : G.sel.delete(r.id); $('n-sel').textContent = G.sel.size; };
    const wa = el('span', { class: 'chip', text: r.hasWA ? 'WA …' + r.waTail : 'tanpa WA' });
    const btn = el('button', { class: 'btn small', type: 'button', text: '🔔 Ingatkan' });
    btn.disabled = r.status === 'Final' || !r.hasWA;
    btn.onclick = () => remind([r.id], r.nama, btn);
    const head = el('div', { class: 'shead' }, cb, el('span', { class: 'nm', text: r.nama }),
      el('span', { class: 'tag ' + r.status, text: r.status === 'Belum' ? 'Belum mulai' : r.status }), wa, btn);

    const det = el('details', {}, el('summary', { text: 'Lihat pesan' }));
    const meta = [];
    if (r.citaCita) meta.push('Cita-cita: ' + r.citaCita);
    if (r.sapaan) meta.push('Untuk: ' + r.sapaan);
    if (r.jumlahGenerate) meta.push('Rapikan AI: ' + r.jumlahGenerate + '×');
    if (r.finalAt) meta.push('Dikirim: ' + fmt(r.finalAt)); else if (r.updatedAt) meta.push('Terakhir diubah: ' + fmt(r.updatedAt));
    if (meta.length) det.append(el('p', { class: 'hint', text: meta.join(' · ') }));
    // "asli" = tulisan siswa sebelum AI; bila belum pernah memakai AI, tampilkan draft sebagai tulisannya
    det.append(block('Tulisan asli siswa' + (r.pesanAsli ? '' : ' (belum memakai AI)'), r.pesanAsli || (r.status !== 'Final' ? r.draft : '')));
    det.append(block('Permintaan ke AI (terakhir)', r.permintaan));
    det.append(block('Hasil AI terakhir', r.hasilAI));
    det.append(block(r.status === 'Final' ? 'Pesan Final' : 'Draft terbaru', r.status === 'Final' ? r.pesanFinal : (r.pesanAsli ? r.draft : '')));
    if (det.children.length === 1) det.append(el('p', { class: 'hint', text: 'Belum ada tulisan.' }));
    return el('div', { class: 'srow' }, head, det);
  }

  async function remind(ids, label, btn) {
    const pesan = $('g-tpl').value.trim();
    if (!confirm('Kirim pengingat WhatsApp ke ' + label + '?')) return;
    if (btn) btn.disabled = true;
    $('g-send-sel').disabled = $('g-send-all').disabled = true;
    $('g-res').textContent = 'Mengirim ke Fonnte…';
    const r = await API.call('guruRemind', { token: G.token, ids, pesan });
    $('g-send-sel').disabled = $('g-send-all').disabled = false;
    if (btn) btn.disabled = false;
    if (r.code === 'UNAUTHORIZED') return logout(r.message);
    if (!r.success) { $('g-res').textContent = '❌ ' + r.message; return toast(r.message); }
    const t = r.data.tanpaWA || [];
    $('g-res').textContent = '✅ ' + r.data.terkirim + ' pengingat masuk antrean Fonnte (dikirim bertahap)' +
      (t.length ? '. Tanpa nomor WA: ' + t.join(', ') : '.');
    toast('Pengingat terkirim ke antrean');
  }

  $('g-send-sel').onclick = () => {
    if (!G.sel.size) return toast('Tandai dulu siswa yang mau diingatkan.');
    remind([...G.sel], G.sel.size + ' siswa yang ditandai');
  };
  $('g-send-all').onclick = () => {
    const ids = G.rows.filter(r => r.status !== 'Final' && r.hasWA).map(r => r.id);
    if (!ids.length) return toast('Semua siswa sudah Final (atau tidak punya nomor WA).');
    remind(ids, ids.length + ' siswa yang belum Final');
  };
  $('g-mark-open').onclick = () => { G.rows.forEach(r => { if (r.status !== 'Final') G.sel.add(r.id); }); render(); };
  $('g-mark-none').onclick = () => { G.sel.clear(); render(); };
  document.querySelectorAll('.tools [data-f]').forEach(b => b.onclick = () => {
    G.filter = b.dataset.f;
    document.querySelectorAll('.tools [data-f]').forEach(x => x.classList.toggle('on', x === b));
    render();
  });

  if (G.token) load();
})();
