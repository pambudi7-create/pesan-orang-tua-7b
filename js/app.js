(() => {
  const $ = id => document.getElementById(id);
  const SAPAAN = ['Ayah dan Ibu', 'Ibu', 'Ayah', 'Bunda', 'Papa dan Mama', 'Wali'];
  const MIN_KATA_ASLI = 10, MIN_KATA_FINAL = 25;
  const S = { token: null, profile: null, status: 'Belum', sisa: 8, dirty: false, saving: false,
    undo: null, timer: null, lastSent: '', busy: false };

  // ---------- util ----------
  const words = t => (t.trim() ? t.trim().split(/\s+/).length : 0);
  const hhmm = d => d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace(':', '.');
  const lsKey = () => 'pesan7b_' + S.profile.id;
  function toast(m) { const t = $('toast'); t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 3500); }
  function show(id) { ['s-login', 's-edit', 's-locked'].forEach(s => $(s).hidden = s !== id); window.scrollTo(0, 0); }
  function setBusy(btn, on, label) {
    if (on) { btn.dataset.l = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="spin"></span> ' + label; }
    else { btn.innerHTML = btn.dataset.l || btn.innerHTML; btn.disabled = false; }
  }
  const form = () => ({ citaCita: $('cita').value.trim(), sapaan: sapaanValue(), teks: $('teks').value });
  const snapshot = () => JSON.stringify(form());

  // ---------- login ----------
  SAPAAN.forEach(s => $('sapaan').add(new Option(s, s)));
  $('sapaan').add(new Option('Lainnya (tulis sendiri)', '__lain'));
  function sapaanValue() { return $('sapaan').value === '__lain' ? $('sapaan-lain').value.trim() : $('sapaan').value; }
  function setSapaan(v) {
    v = v || 'Ayah dan Ibu';
    if (SAPAAN.includes(v)) { $('sapaan').value = v; $('sapaan-lain').hidden = true; $('sapaan-lain').value = ''; }
    else { $('sapaan').value = '__lain'; $('sapaan-lain').value = v; $('sapaan-lain').hidden = false; }
  }

  async function loadNames() {
    if (!/^https:\/\//.test(GAS_URL)) { $('nama').innerHTML = '<option value="">URL server belum diisi</option>'; return; }
    const r = await API.call('listNames');
    const sel = $('nama');
    if (!r.success) { sel.innerHTML = '<option value="">Gagal memuat. Muat ulang halaman.</option>'; return; }
    sel.innerHTML = '<option value="">— Pilih namamu —</option>';
    r.data.forEach(n => sel.add(new Option(n.nama, n.id)));
  }

  $('f-login').addEventListener('submit', async e => {
    e.preventDefault();
    const err = $('login-err'); err.hidden = true;
    const btn = $('btn-login'); setBusy(btn, true, 'Masuk…');
    const r = await API.call('login', { id: $('nama').value, password: $('pw').value.trim() });
    setBusy(btn, false);
    if (!r.success) { err.textContent = r.message; err.hidden = false; return; }
    $('pw').value = '';
    S.token = r.data.token; S.profile = r.data.profile;
    sessionStorage.setItem('tok', S.token); sessionStorage.setItem('prof', JSON.stringify(S.profile));
    enter(r.data.pesan);
  });

  function logout() {
    sessionStorage.clear(); S.token = null; S.profile = null; clearTimeout(S.timer);
    S.dirty = false; show('s-login');
  }
  $('btn-out').onclick = $('btn-out2').onclick = () => {
    if (S.dirty && !confirm('Ada tulisan yang belum tersimpan di server. Tetap keluar? (Tersimpan di HP ini)')) return;
    logout();
  };

  // ---------- masuk ke layar sesuai status ----------
  function enter(p) {
    S.status = p.status; S.sisa = p.sisaJatah;
    if (p.status === 'Final') return showLocked(p);
    let f = { citaCita: p.citaCita, sapaan: p.sapaan, teks: p.teks };
    // pulihkan cadangan lokal bila lebih baru
    try {
      const b = JSON.parse(localStorage.getItem(lsKey()) || 'null');
      const srv = p.updatedAt ? Date.parse(p.updatedAt) : 0;
      if (b && b.ts > srv && (b.citaCita !== f.citaCita || b.teks !== f.teks)) { f = b; S.dirty = true; }
    } catch (e) {}
    $('cita').value = f.citaCita || ''; setSapaan(f.sapaan); $('teks').value = f.teks || '';
    $('hi').textContent = 'Halo, ' + S.profile.nama.split(' ')[0].toLowerCase().replace(/^./, c => c.toUpperCase()) + '!';
    S.undo = null; $('btn-undo').hidden = true;
    S.lastSent = S.dirty ? '' : snapshot();
    refresh(); show('s-edit');
    if (S.dirty) scheduleSave(500);
    else setChip('Tersimpan');
  }

  function showLocked(p) {
    $('lock-cita').textContent = 'Cita-cita: ' + (p.citaCita || '-');
    $('lock-teks').textContent = p.teks;
    $('lock-chip').textContent = '🔒 Terkunci' + (p.finalAt ? ' · terkirim ' + hhmm(new Date(p.finalAt)) : '');
    show('s-locked');
  }

  // ---------- editor ----------
  function setChip(t) { $('save-chip').textContent = t; }
  function refresh() {
    const t = $('teks').value, n = words(t);
    $('cnt').textContent = n + ' kata · ' + t.length + '/1200';
    $('banner').hidden = !S.dirty;
    const ai = $('btn-ai');
    const cukup = n >= MIN_KATA_ASLI;
    ai.disabled = S.busy || !cukup || S.sisa <= 0;
    $('ai-hint').textContent = S.sisa <= 0 ? 'Jatah Rapikan habis. Kamu masih bisa mengedit sendiri.'
      : !cukup ? 'Tulis dulu minimal ' + MIN_KATA_ASLI + ' kata dengan kata-katamu sendiri (kurang ' + (MIN_KATA_ASLI - n) + ' kata). Sisa jatah: ' + S.sisa + ' kali.'
      : 'Sisa jatah Rapikan: ' + S.sisa + ' kali.';
  }
  function onEdit() {
    S.dirty = snapshot() !== S.lastSent;
    try { localStorage.setItem(lsKey(), JSON.stringify(Object.assign(form(), { ts: Date.now() }))); } catch (e) {}
    setChip(S.dirty ? 'Belum tersimpan' : 'Tersimpan');
    refresh();
    if (S.dirty) scheduleSave(3000);
  }
  ['cita', 'sapaan', 'teks'].forEach(id => $(id).addEventListener('input', onEdit));
  $('sapaan').addEventListener('change', () => { $('sapaan-lain').hidden = $('sapaan').value !== '__lain'; if (!$('sapaan-lain').hidden) $('sapaan-lain').focus(); onEdit(); });
  $('sapaan-lain').addEventListener('input', onEdit);
  document.querySelectorAll('.pill').forEach(b => b.onclick = () => { $('permintaan').value = b.dataset.p; });

  function scheduleSave(ms) { clearTimeout(S.timer); S.timer = setTimeout(save, ms); }
  async function save() {
    if (S.saving || !S.token || S.status === 'Final') return;
    const snap = snapshot();
    if (snap === S.lastSent) { S.dirty = false; refresh(); return; }
    S.saving = true; setChip('Menyimpan…');
    const r = await API.call('saveDraft', Object.assign({ token: S.token }, form()));
    S.saving = false;
    if (r.success) {
      S.lastSent = snap; S.dirty = snapshot() !== S.lastSent;
      setChip(S.dirty ? 'Belum tersimpan' : 'Tersimpan otomatis ' + hhmm(new Date()));
      if (S.dirty) scheduleSave(1000);
    } else if (r.code === 'UNAUTHORIZED') { toast(r.message); logout(); }
    else if (r.code === 'LOCKED') { toast(r.message); await reload(); }
    else { setChip('Belum tersimpan'); scheduleSave(8000); }
    refresh();
  }
  async function reload() {
    const r = await API.call('getState', { token: S.token });
    if (r.success) enter(r.data.pesan);
  }
  window.addEventListener('beforeunload', e => { if (S.dirty) { e.preventDefault(); e.returnValue = ''; } });

  // ---------- AI ----------
  $('btn-ai').onclick = async () => {
    if (S.busy) return;
    clearTimeout(S.timer); await save();
    const before = $('teks').value;
    S.busy = true; const btn = $('btn-ai'); setBusy(btn, true, 'AI sedang menulis… ±5–15 detik'); $('btn-final').disabled = true;
    const r = await API.call('generate', { token: S.token, permintaan: $('permintaan').value.trim(), teks: before, sapaan: sapaanValue() },
      () => toast('Server sedang ramai, mencoba lagi…'));
    S.busy = false; setBusy(btn, false); $('btn-final').disabled = false;
    if (r.success) {
      S.undo = before; $('btn-undo').hidden = false;
      $('teks').value = r.data.hasil; S.sisa = r.data.sisaJatah; onEdit();
    } else if (r.code === 'UNAUTHORIZED') { toast(r.message); logout(); }
    else if (r.code === 'LOCKED') { toast(r.message); await reload(); }
    else toast(r.message);
    refresh();
  };
  $('btn-undo').onclick = () => {
    if (S.undo == null) return;
    $('teks').value = S.undo; S.undo = null; $('btn-undo').hidden = true; onEdit();
  };

  // ---------- kirim final ----------
  $('btn-final').onclick = () => {
    const f = form(), err = $('m-err'); err.hidden = true;
    if ($('sapaan').value === '__lain' && !f.sapaan) return toast('Tulis dulu pesan ini untuk siapa ya (mis. Bude).');
    if (f.citaCita.length < 3) return toast('Isi cita-citamu dulu ya (minimal 3 huruf).');
    if (words(f.teks) < MIN_KATA_FINAL) return toast('Pesanmu masih pendek. Minimal ' + MIN_KATA_FINAL + ' kata ya.');
    $('m-cita').textContent = 'Cita-cita: ' + f.citaCita + ' · Untuk: ' + f.sapaan;
    $('m-teks').textContent = f.teks;
    $('m-ok').checked = false; $('m-send').disabled = true;
    $('modal').hidden = false;
  };
  $('m-ok').onchange = () => $('m-send').disabled = !$('m-ok').checked;
  $('m-back').onclick = () => $('modal').hidden = true;
  $('m-send').onclick = async () => {
    const btn = $('m-send'), err = $('m-err'); err.hidden = true;
    clearTimeout(S.timer); setBusy(btn, true, 'Mengirim…'); $('m-back').disabled = true;
    const r = await API.call('submitFinal', Object.assign({ token: S.token }, form()));
    setBusy(btn, false); $('m-back').disabled = false;
    if (r.success) {
      $('modal').hidden = true; S.dirty = false; S.status = 'Final';
      try { localStorage.removeItem(lsKey()); } catch (e) {}
      const f = form();
      showLocked({ citaCita: f.citaCita, teks: f.teks, finalAt: r.data.finalAt });
    } else if (r.code === 'UNAUTHORIZED') { $('modal').hidden = true; toast(r.message); logout(); }
    else { err.textContent = r.message + ' Tulisanmu tidak hilang. Tekan Kirim untuk coba lagi.'; err.hidden = false; }
  };

  // ---------- mulai ----------
  (async function init() {
    loadNames();
    const tok = sessionStorage.getItem('tok'), prof = sessionStorage.getItem('prof');
    if (tok && prof) {
      S.token = tok; S.profile = JSON.parse(prof);
      const r = await API.call('getState', { token: tok });
      if (r.success) return enter(r.data.pesan);
      sessionStorage.clear();
    }
    show('s-login');
  })();
})();
