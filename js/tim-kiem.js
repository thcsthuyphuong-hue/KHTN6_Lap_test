/* =====================================================================
   TÌM KIẾM NHANH TRONG CÁC Ô CHỌN (trường, giáo viên, đề, chủ đề…)
   - Gõ vài chữ, có dấu hoặc không dấu, theo thứ tự bất kì:
     "thcs thanh" → THCS Thanh Thủy, THCS Thủy Thanh, THCS Thanh Hóa…
   - Tự gắn vào mọi ô chọn có từ 8 lựa chọn trở lên (và các ô trong danh sách ID_LUON_TIM).
   ===================================================================== */
const ID_LUON_TIM = ['zSch', 'rSch', 'rName', 'emS', 'aTruong', 'fS', 'fO', 'caF', 'kTopic', 'uTopic', 'sTopic', 'aTopic', 'aLop'];
const chuanHoa = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
/* Điểm khớp: -1 = không khớp; càng cao càng phù hợp (ưu tiên từ bắt đầu bằng chữ đã gõ, đúng thứ tự) */
function diemKhop(text, q) {
  const t = chuanHoa(text), toks = chuanHoa(q).split(' ').filter(Boolean);
  if (!toks.length) return 0;
  const words = t.split(' ');
  let sc = 0;
  for (const k of toks) {
    if (!t.includes(k)) return -1;
    sc += words.some(w => w === k) ? 3 : words.some(w => w.startsWith(k)) ? 2 : 1;
  }
  if (t.includes(toks.join(' '))) sc += 2;
  return sc;
}
const khopTu = (text, q) => diemKhop(text, q) >= 0;

function ganTimKiem(sel) {
  if (sel.dataset.cbx) return; sel.dataset.cbx = '1';
  const wrap = document.createElement('div'); wrap.className = 'cbx';
  wrap.innerHTML = `<input class="cbx-in" type="search" autocomplete="off" spellcheck="false" placeholder="🔎 Gõ vài chữ để tìm…"><div class="cbx-list" hidden></div>`;
  sel.insertAdjacentElement('afterend', wrap); sel.classList.add('cbx-sel');
  const inp = wrap.querySelector('input'), list = wrap.querySelector('.cbx-list');
  let hits = [], hi = 0;
  const opts = () => [...sel.options].filter(o => !o.hidden);
  const label = () => { const o = sel.options[sel.selectedIndex]; return o && o.value !== '' ? o.text : ''; };
  const ph = () => { const o = sel.options[0]; return o && o.value === '' ? o.text : '🔎 Gõ vài chữ để tìm…'; };
  function sync() { if (document.activeElement !== inp) { inp.value = label(); inp.placeholder = '🔎 ' + ph().replace(/^[–\-\s]+|[–\-\s]+$/g, ''); } inp.disabled = sel.disabled; }
  function draw() {
    const q = inp.value.trim();
    hits = opts().filter(o => !(o.value === '' && q)).map(o => ({ o, s: q ? diemKhop(o.text, q) : 0 })).filter(x => x.s >= 0);
    if (q) hits.sort((a, b) => b.s - a.s);
    hi = Math.max(0, hits.findIndex(x => x.o.value === sel.value && !q)); if (q) hi = 0;
    const shown = hits.slice(0, 80);
    list.innerHTML = shown.length ? shown.map((x, i) => `<div class="cbx-o${i === hi ? ' hi' : ''}${x.o.value === sel.value ? ' cur' : ''}" data-i="${i}">${esc(x.o.text)}</div>`).join('') + (hits.length > 80 ? `<p class="cbx-more">… còn ${hits.length - 80} kết quả – gõ thêm chữ để lọc</p>` : '')
      : `<p class="cbx-more">Không tìm thấy “${esc(q)}”. Thử gõ không dấu hoặc ít chữ hơn.</p>`;
    list.hidden = false;
    $$('.cbx-o', list).forEach(d => d.onmousedown = e => { e.preventDefault(); choose(+d.dataset.i); });
  }
  function choose(i) {
    const x = hits[i]; if (!x) return;
    sel.value = x.o.value; inp.value = x.o.value === '' ? '' : x.o.text; list.hidden = true; inp.blur();
    sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true }));
  }
  inp.addEventListener('focus', () => { inp.select(); inp.value = ''; draw(); });
  inp.addEventListener('input', draw);
  inp.addEventListener('blur', () => setTimeout(() => { list.hidden = true; sync(); }, 120));
  inp.addEventListener('keydown', e => {
    if (list.hidden) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); hi = Math.max(0, Math.min(Math.min(hits.length, 80) - 1, hi + (e.key === 'ArrowDown' ? 1 : -1))); $$('.cbx-o', list).forEach((d, i) => d.classList.toggle('hi', i === hi)); const d = $$('.cbx-o', list)[hi]; d && d.scrollIntoView({ block: 'nearest' }); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(hi); }
    else if (e.key === 'Escape') { list.hidden = true; inp.blur(); }
  });
  sel.addEventListener('change', sync);
  sel.__cbxSync = sync; sync();
}
/* Gắn tự động khi giao diện thay đổi */
(function () {
  let t = null;
  const scan = () => {
    t = null;
    document.querySelectorAll('select:not(.langsel)').forEach(s => {
      if (s.dataset.cbx) { s.__cbxSync && s.__cbxSync(); return; }
      if (s.closest('#labView')) return;
      if (s.options.length >= 8 || ID_LUON_TIM.includes(s.id)) ganTimKiem(s);
    });
  };
  new MutationObserver(() => { if (!t) t = setTimeout(scan, 60); }).observe(document.documentElement, { childList: true, subtree: true });
  setInterval(() => document.querySelectorAll('select[data-cbx]').forEach(s => s.__cbxSync && s.__cbxSync()), 700);
})();

/* Ô tìm nhanh cho một danh sách (đề, kết quả, học sinh…): ẩn các mục không khớp */
function locDanhSach(inp, items, textOf) {
  const q = inp.value.trim(); let n = 0;
  items.forEach(el => { const ok = !q || khopTu(textOf ? textOf(el) : el.textContent, q); el.hidden = !ok; el.style.display = ok ? '' : 'none'; if (ok) n++; });
  return n;
}

/* ===== Bộ lọc nâng cao cho bảng kết quả: tìm chữ, khoảng ngày nộp, khoảng điểm (thang 10) ===== */
function boLocHTML(p, f) {
  return `<div class="row bl"><input class="inp blq" type="search" id="${p}Q" placeholder="🔎 Tìm họ tên, SBD, lớp, trường, đề…" value="${esc(f.q || '')}">
    <label class="blx">Từ ngày <input type="date" id="${p}D1" value="${f.d1 || ''}"></label><label class="blx">Đến ngày <input type="date" id="${p}D2" value="${f.d2 || ''}"></label>
    <label class="blx">Điểm từ <input class="num" id="${p}S1" inputmode="decimal" placeholder="0" value="${f.s1 == null ? '' : f.s1}"></label><label class="blx">đến <input class="num" id="${p}S2" inputmode="decimal" placeholder="10" value="${f.s2 == null ? '' : f.s2}"></label>
    <button class="btn ghost sm" id="${p}X">✖ Bỏ lọc</button></div>`;
}
function boLocGan(p, f, redraw) {
  const num = v => { v = String(v).trim().replace(',', '.'); return v === '' || isNaN(+v) ? null : +v; };
  const rd = () => { f.q = $('#' + p + 'Q').value; f.d1 = $('#' + p + 'D1').value; f.d2 = $('#' + p + 'D2').value; f.s1 = num($('#' + p + 'S1').value); f.s2 = num($('#' + p + 'S2').value); redraw(); };
  ['Q', 'S1', 'S2'].forEach(k => $('#' + p + k).addEventListener('input', rd));
  ['D1', 'D2'].forEach(k => $('#' + p + k).addEventListener('change', rd));
  $('#' + p + 'X').onclick = () => { ['Q', 'D1', 'D2', 'S1', 'S2'].forEach(k => $('#' + p + k).value = ''); rd(); };
}
const ngayCuaBai = r => { try { const d = new Date(r.submitAt); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; } catch (_) { return ''; } };
function khopBoLoc(r, f) {
  if (!f) return true;
  if (f.q && !khopTu([r.name, r.sbd, r.lop, r.truong, r.topicName].join(' '), f.q)) return false;
  const d = ngayCuaBai(r);
  if (f.d1 && d < f.d1) return false;
  if (f.d2 && d > f.d2) return false;
  const s = r.score10 != null ? +r.score10 : (r.max ? r.score / r.max * 10 : +r.score / 7 * 10);
  if (f.s1 != null && !(s >= f.s1)) return false;
  if (f.s2 != null && !(s <= f.s2)) return false;
  return true;
}
