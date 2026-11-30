/* Chế độ thành phố: đăng nhập giáo viên, quản trị, Firebase, gói GitHub */
/* ================== ĐĂNG NHẬP / ĐĂNG KÝ TÀI KHOẢN GIÁO VIÊN ================== */
const PW_OK = p => p.length >= 8 && /[a-zA-Z]/.test(p) && /\d/.test(p);
function tempPw() { const a = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ', d = '23456789', all = a + d; const r = n => crypto.getRandomValues(new Uint32Array(1))[0] % n; let s = a[r(a.length)] + d[r(d.length)]; while (s.length < 10) s += all[r(all.length)]; return s.split('').sort(() => r(3) - 1).join(''); }
async function cityLogin() {
  // đã đăng nhập & hợp lệ trong phiên này?
  if (CITY.load() && sessionStorage.getItem('PDLA_city_ok') === CITY.U.uid) { try { await CITY.token(); if (CITY.isSuper() || await CITY.profile()) return true; } catch (_) {} }
  return new Promise(res => {
    const done = v => { closeModal('cLogin'); res(v); };
    const ov = modal('cLogin', '🔐 Giáo viên đăng nhập', `<div class="adm-tabs"><button data-t="in" class="on">Đăng nhập</button><button data-t="reg">Đăng ký tài khoản</button></div>
      <div class="adm-sec on" id="cl-in"><div class="form-grid"><label>Email<input id="lEm" type="email" autocomplete="username" value="${esc((CITY.U && CITY.U.email) || '')}"></label><label>Mật khẩu<input id="lPw" type="password" autocomplete="current-password"></label></div>
        <div class="row"><button class="btn main" id="lGo">Đăng nhập</button><button class="btn ghost" id="lFor">Quên mật khẩu?</button></div></div>
      <div class="adm-sec" id="cl-reg"><p class="note">Chọn đúng <b>trường</b> và <b>họ tên của thầy/cô</b> trong danh sách giáo viên toàn thành phố. Hệ thống cấp <b>mật khẩu tạm</b>, gửi <b>email xác nhận</b>; sau khi xác nhận email, thầy/cô đăng nhập và <b>đổi sang mật khẩu riêng</b>. Tài khoản khớp danh sách được <b>duyệt tự động</b>; trường hợp khác chờ quản trị duyệt.</p>
        <div class="form-grid"><label>Email (tự gõ)<input id="rEm" type="email" autocomplete="email" placeholder="ten@gmail.com"></label><label>Trường<select id="rSch"><option value="">⏳ Đang tải danh sách trường…</option></select></label>
        <label>Họ và tên<select id="rName" disabled><option value="">– Chọn trường trước –</option></select></label></div>
        <label class="chk"><input type="checkbox" id="rSuper"> Tôi là <b>quản trị tổng</b> (email đã khai báo khi cài đặt hệ thống)</label>
        <div class="row"><button class="btn main" id="rGo">Đăng ký</button></div></div><div class="fb" id="lFb"></div>`,
      `<button class="btn ghost" id="lX">Đóng</button>`);
    $('#lX').onclick = () => done(false); ov.querySelector('.x').onclick = () => done(false);
    $$('#cLogin .adm-tabs button').forEach(b => b.onclick = () => { $$('#cLogin .adm-tabs button').forEach(x => x.classList.toggle('on', x === b)); $$('#cLogin .adm-sec').forEach(s => s.classList.toggle('on', s.id === 'cl-' + b.dataset.t)); if (b.dataset.t === 'reg') loadReg(); });
    const fb = (k, m) => feedback($('#lFb'), k, m);
    // ---- đăng ký ----
    let regLoaded = false;
    async function loadReg() {
      if (regLoaded) return; regLoaded = true;
      try { const S = await CITY.schools(); $('#rSch').innerHTML = `<option value="">– Chọn trường (${S.length}) –</option>` + S.map(s => `<option value="${esc(s._id)}">${esc(s.name)}</option>`).join(''); if (!S.length) fb('info', 'Quản trị tổng chưa tải danh sách trường lên.'); }
      catch (e) { fb('bad', '✘ Không tải được danh sách trường: ' + esc(e.message)); regLoaded = false; }
    }
    $('#rSch').onchange = async () => {
      const sid = $('#rSch').value; $('#rName').disabled = true; if (!sid) return;
      $('#rName').innerHTML = '<option>⏳ Đang tải…</option>';
      try { const [D, C] = await Promise.all([CITY.dir(sid), CITY.claims(sid).catch(() => [])]); const taken = new Set(C.map(c => c._id));
        $('#rName').innerHTML = `<option value="">– Chọn họ và tên (${D.length}) –</option>` + D.map(d => `<option value="${esc(d._id)}" ${taken.has(d._id) ? 'disabled' : ''}>${esc(d.name)}${d.subject ? ' – ' + esc(d.subject) : ''}${taken.has(d._id) ? ' (đã có tài khoản)' : ''}</option>`).join(''); $('#rName').disabled = false;
        if (!D.length) fb('info', 'Trường này chưa có danh sách giáo viên. Đề nghị quản trị tổng bổ sung.'); }
      catch (e) { fb('bad', '✘ ' + esc(e.message)); }
    };
    $('#rSuper').onchange = () => { const s = $('#rSuper').checked; $('#rSch').disabled = s; $('#rName').disabled = s || !$('#rSch').value; };
    $('#rGo').onclick = async () => {
      const em = $('#rEm').value.trim().toLowerCase(), sup = $('#rSuper').checked;
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return fb('bad', 'Email chưa hợp lệ.');
      if (sup && em !== CITY.superEmail()) return fb('bad', 'Email này không phải email quản trị tổng đã khai báo trong cấu hình.');
      const sid = $('#rSch').value, did = $('#rName').value;
      if (!sup && (!sid || !did)) return fb('bad', 'Hãy chọn trường và họ tên của thầy/cô.');
      const pw = tempPw(); fb('info', '⏳ Đang tạo tài khoản…');
      try {
        await CITY.signUp(em, pw); const tok = await CITY.token();
        if (!sup) {
          const d = (await CITY.dir(sid)).find(x => x._id === did);
          try { await CITY.create('claims', did, { uid: CITY.U.uid, school: sid, at: new Date().toISOString() }, tok); }
          catch (e) { await CITY.deleteMe(); CITY.clear('claims_' + sid); return fb('bad', '✘ Họ tên này đã được đăng ký bởi một tài khoản khác. Nếu không phải thầy/cô đăng ký, hãy báo quản trị.'); }
          await CITY.create('users', CITY.U.uid, { email: CITY.U.email, name: d.name, school: sid, dirId: did, role: 'teacher', approved: false, mustChange: true, createdAt: new Date().toISOString() }, tok);
        }
        await CITY.sendVerify().catch(() => {});
        CITY.logout(); CITY.clear('claims_' + sid);
        fb('good', `✔ Đã tạo tài khoản <b>${esc(em)}</b>.<br>🔑 <b>Mật khẩu tạm: <span class="mono big">${pw}</span></b> (hãy ghi lại).<br>📧 Mở hộp thư (kể cả thư rác/Spam), bấm liên kết xác nhận email; sau đó quay lại đăng nhập bằng mật khẩu tạm – hệ thống sẽ yêu cầu đổi mật khẩu riêng.`);
        $('#lEm').value = em;
      } catch (e) { fb('bad', '✘ ' + esc(e.message)); }
    };
    // ---- quên mật khẩu ----
    $('#lFor').onclick = async () => { const em = $('#lEm').value.trim(); if (!em) return fb('info', 'Nhập email rồi bấm "Quên mật khẩu?".'); try { await CITY.sendReset(em); fb('good', '📧 Đã gửi email đặt lại mật khẩu tới ' + esc(em) + '.'); } catch (e) { fb('bad', '✘ ' + esc(e.message)); } };
    // ---- đăng nhập ----
    const go = async () => {
      const em = $('#lEm').value.trim(), pw = $('#lPw').value; if (!em || !pw) return fb('bad', 'Nhập email và mật khẩu.');
      fb('info', '⏳ Đang đăng nhập…');
      try {
        await CITY.signIn(em, pw);
        if (!await CITY.verified()) { $('#lFb').innerHTML = ''; fb('bad', '📧 Email chưa được xác nhận. Hãy mở hộp thư và bấm liên kết xác nhận. <button class="btn sm" id="lRe">Gửi lại email xác nhận</button>'); $('#lRe').onclick = async () => { await CITY.sendVerify().catch(() => {}); toast('Đã gửi lại email xác nhận'); }; CITY.logout(); return; }
        if (CITY.isSuper()) { let p = await CITY.profile(); if (!p) { await CITY.set('users/' + CITY.U.uid, { email: CITY.U.email, name: 'Quản trị tổng', school: '*', role: 'super', approved: true, mustChange: true, createdAt: new Date().toISOString() }); await CITY.profile(); } }
        else {
          let p = await CITY.profile(); if (!p) { CITY.logout(); return fb('bad', 'Tài khoản chưa có hồ sơ giáo viên. Hãy đăng ký lại hoặc liên hệ quản trị.'); }
          if (!p.approved) { // thử duyệt tự động (khớp danh sách giáo viên + đã xác nhận email)
            try { await CITY.patch('users/' + CITY.U.uid, { approved: true, approvedBy: 'auto' }); p = await CITY.profile(); }
            catch (_) { CITY.logout(); return fb('info', '⏳ Tài khoản đang <b>chờ quản trị duyệt</b>. Thầy/cô vui lòng quay lại sau.'); }
          }
        }
        if (CITY.PROF && CITY.PROF.mustChange) { const ok = await forceChangePw(); if (!ok) { CITY.logout(); return fb('info', 'Cần đổi mật khẩu trước khi sử dụng.'); } }
        CITY.patch('users/' + CITY.U.uid, { lastLogin: new Date().toISOString() }).catch(() => {});
        sessionStorage.setItem('PDLA_city_ok', CITY.U.uid); done(true);
      } catch (e) { fb('bad', '✘ ' + esc(e.message)); }
    };
    $('#lGo').onclick = go; $('#lPw').onkeydown = e => { if (e.key === 'Enter') go(); };
  });
}
function forceChangePw(title) {
  return new Promise(res => {
    modal('cPw', title || '🔑 Đổi sang mật khẩu riêng', `<p>${title ? '' : 'Đây là lần đăng nhập đầu tiên với mật khẩu tạm. '}Mật khẩu mới cần <b>ít nhất 8 kí tự, có cả chữ và số</b>.</p><div class="form-grid"><label>Mật khẩu mới<input type="password" id="np1" autocomplete="new-password"></label><label>Nhập lại<input type="password" id="np2" autocomplete="new-password"></label></div><div class="fb" id="npFb"></div>`,
      `<button class="btn ghost" id="npX">Huỷ</button><button class="btn main" id="npOk">Đổi mật khẩu</button>`, true);
    $('#npX').onclick = () => { closeModal('cPw'); res(false); };
    $('#npOk').onclick = async () => {
      const a = $('#np1').value, b = $('#np2').value;
      if (!PW_OK(a)) return feedback($('#npFb'), 'bad', 'Mật khẩu cần ít nhất 8 kí tự, có cả chữ và số.'); if (a !== b) return feedback($('#npFb'), 'bad', 'Hai lần nhập không giống nhau.');
      try { await CITY.changePw(a); await CITY.patch('users/' + CITY.U.uid, { mustChange: false }); closeModal('cPw'); toast('✔ Đã đổi mật khẩu'); res(true); }
      catch (e) { feedback($('#npFb'), 'bad', '✘ ' + esc(e.message)); }
    };
  });
}
/* xác nhận lại bằng mật khẩu của chính tài khoản trước thao tác thay đổi */
async function cityReauth(what) {
  const pw = await askPassword('🛡 Xác nhận thay đổi', `${what}<br>Nhập <b>mật khẩu tài khoản</b> của thầy/cô để xác nhận:`);
  if (pw === null) return false;
  try { await CITY.signIn(CITY.U.email, pw); return true; } catch (e) { toast('✘ ' + e.message + ' – chưa thay đổi gì'); return false; }
}

/* ================== QUẢN TRỊ – CHẾ ĐỘ THÀNH PHỐ ================== */
const SUBJECTS = ['Khoa học tự nhiên', 'Toán', 'Ngữ văn', 'Tiếng Anh', 'Lịch sử và Địa lí', 'Giáo dục công dân', 'Công nghệ', 'Tin học', 'Hoạt động trải nghiệm', 'Khác'];
const EN_POINTS = [1, 1.5, 2, 2.5, 3, 4, 5];
/* đọc bảng Excel/CSV theo tên cột (không phân biệt dấu) */
async function readTable(f, spec, need) {
  const rows = /\.csv$/i.test(f.name) ? parseCSV(await f.text()) : await readXlsx(await f.arrayBuffer());
  const key = Object.keys(spec)[0], hi = rows.findIndex(r => r.some(c => spec[need[0]].test(norm(c))));
  if (hi < 0) throw new Error('Không thấy dòng tiêu đề của bảng (cần các cột: ' + need.join(', ') + ').');
  const H = rows[hi].map(norm), ci = {}; Object.keys(spec).forEach(k => ci[k] = H.findIndex(h => spec[k].test(h)));
  need.forEach(k => { if (ci[k] < 0) throw new Error('Thiếu cột "' + k + '" trong file.'); });
  return rows.slice(hi + 1).map(r => { const o = {}; Object.keys(ci).forEach(k => o[k] = ci[k] >= 0 ? String(r[ci[k]] ?? '').trim() : ''); return o; }).filter(o => o[need[0]]);
}
/* nén hình trong đề (mỗi đề lưu trong 1 tài liệu Firestore ≤ 1 MB) */
async function shrinkBankImages(bank, maxW = 900, q = 0.78) {
  const one = src => new Promise(res => { if (!/^data:image\/(png|jpe?g|gif|bmp|webp)/.test(src) || src.length < 60000) return res(src);
    const im = new Image(); im.onload = () => { const k = Math.min(1, maxW / im.naturalWidth), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); const out = c.toDataURL('image/jpeg', q); res(out.length < src.length ? out : src); }; im.onerror = () => res(src); im.src = src; });
  for (const p of ['mc', 'tf', 'sa']) for (const it of bank[p]) if (it.img && it.img.html) { let h = it.img.html; for (const m of [...h.matchAll(/src="([^"]+)"/g)]) h = h.replace(m[1], await one(m[1])); it.img.html = h; }
  return JSON.stringify(bank).length;
}
let CADM = { tab: 'res', sch: null, res: [], sort: 'timeDesc', f: { topic: 'ALL', mode: 'ALL', lop: 'ALL', truong: 'ALL', q: '', d1: '', d2: '', s1: null, s2: null }, sel: new Set() };
async function openCityAdmin(tab) {
  if (!await cityLogin()) return;
  if (!CITY.isSuper() && !(CITY.PROF && CITY.PROF.approved)) return toast('Tài khoản chưa được duyệt');
  CADM.sch = CADM.sch || (CITY.isSuper() ? 'ALL' : CITY.school());
  await CITY.schools().catch(() => []);
  renderCityAdmin(tab || CADM.tab);
}
function renderCityAdmin(tab) {
  CADM.tab = tab; const SUP = CITY.isSuper(), P = CITY.PROF || {}, S = (CITY._c.schools && CITY._c.schools.v) || [];
  const adm = SUP || P.role === 'school_admin';
  const tabs = [['res', '📊 Kết quả'], ['exam', '📚 Đề của trường'], ['ros', '👥 Học sinh'], ['live', '🪪 Lớp học tương tác'], ['pub', '🔗 Phát đề (link, QR)']]
    .concat(adm ? [['acc', '✅ Tài khoản giáo viên']] : []).concat(SUP ? [['sch', '🏫 Trường & danh sách GV'], ['set', '⚙️ Cài đặt chung'], ['srv', '🛠 Kết nối & GitHub']] : []).concat([['me', '🔑 Tài khoản của tôi']]);
  const schSel = (id, all) => SUP ? `<select class="sel" id="${id}">${all ? `<option value="ALL">Tất cả trường (${S.length})</option>` : ''}${S.map(s => `<option value="${esc(s._id)}" ${CADM.sch === s._id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select>` : `<b>${esc(CITY.schoolName(P.school, S))}</b>`;
  const who = SUP ? 'Quản trị tổng' : `${esc(P.name || '')} · ${esc(CITY.schoolName(P.school, S))}${P.role === 'school_admin' ? ' · Quản trị trường' : ''}`;
  const body = `<p class="note">👤 ${esc(CITY.U.email)} – ${who}</p><div class="adm-tabs">${tabs.map(([t, n]) => `<button data-t="${t}">${n}</button>`).join('')}</div><div id="cadmHelp"></div><div id="cadm"></div>`;
  modal('admin', '🔐 Quản trị – Phòng học đa năng KHTN 6', body, `<button class="btn ghost" onclick="closeModal('admin')">Đóng</button>`);
  $$('#admin .adm-tabs button').forEach(b => { b.classList.toggle('on', b.dataset.t === tab); b.onclick = () => renderCityAdmin(b.dataset.t); });
  $('#cadmHelp').innerHTML = huongDan(tab);
  const box = $('#cadm'); const F = { res: cRes, exam: cExam, ros: cRos, live: cLive, pub: cPub, acc: cAcc, sch: cSch, set: cSet, srv: cSrv, me: cMe }[tab];
  F(box, { SUP, P, S, schSel });
}
/* ---------- 📊 KẾT QUẢ (chỉ của trường mình) ---------- */
async function cityResults(sid) {
  const rd = a => a.map(d => { try { const r = JSON.parse(d.json); r._doc = d._id; return r; } catch (_) { return null; } }).filter(Boolean);
  if (CITY.isSuper() && sid === 'ALL') return rd(await CITY.list('results'));
  const s = sid === 'ALL' ? CITY.school() : sid;
  const [a, b] = await Promise.all([CITY.query('results', [['school', '==', s]]), CITY.query('results', [['examSchool', '==', s]])]);
  const m = new Map(); rd(a.concat(b)).forEach(r => m.set(r.id, r)); return [...m.values()];
}
async function cRes(box, { SUP, S, schSel }) {
  box.innerHTML = `<div class="row">${SUP ? 'Trường: ' + schSel('crSch', true) : 'Kết quả của học sinh trường ' + schSel() + ' và học sinh làm đề của trường'}<button class="btn" id="crLoad">↻ Tải lại</button></div><div id="crBody"><p class="note">⏳ Đang tải kết quả…</p></div>`;
  if (SUP) $('#crSch').onchange = e => { CADM.sch = e.target.value; cRes(box, arguments[1]); };
  $('#crLoad').onclick = () => cRes(box, arguments[1]);
  try { CADM.res = await cityResults(CADM.sch); } catch (e) { $('#crBody').innerHTML = `<p class="rv-no">✘ ${esc(e.message)}</p>`; return; }
  const all = CADM.res, opt = (v, t, c) => `<option value="${esc(v)}" ${c === v ? 'selected' : ''}>${esc(t)}</option>`;
  const uniq = k => [...new Set(all.map(r => r[k]).filter(Boolean))].sort((a, b) => String(a).localeCompare(b, 'vi', { numeric: true }));
  const topics = [...new Map(all.map(r => [r.topic, r.topicName])).entries()];
  $('#crBody').innerHTML = `<div class="row"><select class="sel" id="fT">${opt('ALL', 'Tất cả đề', CADM.f.topic)}${topics.map(([v, t]) => opt(v, t, CADM.f.topic)).join('')}</select>
    <select class="sel" id="fM">${opt('ALL', 'Mọi chế độ', CADM.f.mode)}${opt('test', 'Kiểm tra', CADM.f.mode)}${opt('practice', 'Luyện tập', CADM.f.mode)}${opt('card', 'Chấm thẻ ABCD', CADM.f.mode)}</select>
    <select class="sel" id="fL">${opt('ALL', 'Mọi lớp', CADM.f.lop)}${uniq('lop').map(v => opt(v, 'Lớp ' + v, CADM.f.lop)).join('')}</select>
    <select class="sel" id="fS">${opt('ALL', 'Mọi trường', CADM.f.truong)}${uniq('truong').map(v => opt(v, v, CADM.f.truong)).join('')}</select>
    <select class="sel" id="fO">${[['timeDesc', 'Nộp gần nhất'], ['timeAsc', 'Nộp sớm nhất'], ['scoreDesc', 'Điểm cao → thấp'], ['scoreAsc', 'Điểm thấp → cao'], ['lop', 'Theo lớp'], ['name', 'Theo tên']].map(([v, t]) => opt(v, t, CADM.sort)).join('')}</select></div>
    ${boLocHTML('cF', CADM.f)}
    <div class="row"><button class="btn main" id="crX">⬇ Excel</button><button class="btn ghost" id="crDel">🗑 Xoá đã chọn</button></div><div class="note" id="crSt"></div><div class="adm-wrap"><table class="adm-table" id="crT"></table></div>`;
  const ln = n => { const p = String(n).trim().split(' '); return p[p.length - 1] + ' ' + n; }, cmp = (x, y) => String(x).localeCompare(String(y), 'vi', { numeric: true });
  const list = () => all.filter(r => (CADM.f.topic === 'ALL' || r.topic === CADM.f.topic) && (CADM.f.mode === 'ALL' || r.mode === CADM.f.mode) && (CADM.f.lop === 'ALL' || r.lop === CADM.f.lop) && (CADM.f.truong === 'ALL' || r.truong === CADM.f.truong) && khopBoLoc(r, CADM.f))
    .sort({ timeDesc: (x, y) => y.submitAt.localeCompare(x.submitAt), timeAsc: (x, y) => x.submitAt.localeCompare(y.submitAt), scoreDesc: (x, y) => y.score10 - x.score10 || x.dur - y.dur, scoreAsc: (x, y) => x.score10 - y.score10, lop: (x, y) => cmp(x.lop, y.lop) || cmp(ln(x.name), ln(y.name)), name: (x, y) => cmp(ln(x.name), ln(y.name)) }[CADM.sort]);
  const draw = () => {
    const a = list();
    $('#crSt').textContent = a.length ? `${a.length} bài · Điểm TB (thang 10): ${vn1(r1(a.reduce((s, r) => s + (+r.score10 || 0), 0) / a.length))}` : 'Chưa có kết quả.';
    $('#crT').innerHTML = `<thead><tr><th><input type="checkbox" id="crAll" ${a.length && a.every(r => CADM.sel.has(r.id)) ? 'checked' : ''}></th><th>STT</th><th>Họ và tên</th><th>SBD</th><th>Lớp</th><th>Trường</th><th>Đề</th><th>Chế độ</th><th>Thang 10</th><th>TA</th><th>Thời gian làm</th><th>Nộp lúc</th><th>Ghi chú</th><th></th></tr></thead><tbody>` +
      a.map((r, i) => `<tr><td><input type="checkbox" data-id="${r.id}" ${CADM.sel.has(r.id) ? 'checked' : ''}></td><td>${i + 1}</td><td class="l">${esc(r.name)}</td><td>${esc(r.sbd)}</td><td>${esc(r.lop)}</td><td>${esc(r.truong)}</td><td>${esc(r.topicName)}</td><td>${MODE_VI[r.mode] || ''}</td><td><b>${vn1(r.score10)}</b></td><td>${r.enPts ? '🇬🇧 ' + vn1(r.enPts) : ''}</td><td>${fmtDur(r.dur)}</td><td>${fmtStamp(r.submitAt)}</td><td>${r.auto === 'away' ? '<b class="rv-no">Tự thu (rời màn hình)</b>' : r.auto === 'time' ? 'Hết giờ' : ''}</td><td><button class="btn ghost sm" data-v="${r.id}">👁</button></td></tr>`).join('') + '</tbody>';
    $$('#crT tbody input').forEach(c => c.onchange = () => c.checked ? CADM.sel.add(c.dataset.id) : CADM.sel.delete(c.dataset.id));
    $('#crAll').onchange = e => { a.forEach(r => e.target.checked ? CADM.sel.add(r.id) : CADM.sel.delete(r.id)); draw(); };
    $$('#crT [data-v]').forEach(b => b.onclick = async () => { const r = all.find(x => x.id === b.dataset.v); if (r.mode === 'card') return modal('rvBox', '🪪 ' + esc(r.name), `<p class="mono">Bài làm: ${esc(r.answers)}<br>Đáp án: ${esc(r.keyStr)}</p><p>Điểm: <b>${vn1(r.score10)}</b></p>`, `<button class="btn main" onclick="closeModal('rvBox')">Đóng</button>`);
      try { if (/^EX_/.test(r.topic) && !BANKS[r.topic]) { const m = await CITY.get('exams/' + r.topic.slice(3)); installExam(m || { _id: r.topic.slice(3), title: r.topicName }, await CITY.examBank(r.topic.slice(3))); } modal('rvBox', '👁 ' + esc(r.name) + ' – ' + vn1(r.score10) + ' điểm', reviewHTML(r, 'vi'), `<button class="btn main" onclick="closeModal('rvBox')">Đóng</button>`); } catch (e) { toast('✘ ' + e.message); } });
  };
  draw(); boLocGan('cF', CADM.f, () => { CADM.sel.clear(); draw(); });
  [['#fT', 'topic'], ['#fM', 'mode'], ['#fL', 'lop'], ['#fS', 'truong']].forEach(([id, k]) => $(id).onchange = e => { CADM.f[k] = e.target.value; CADM.sel.clear(); draw(); });
  $('#fO').onchange = e => { CADM.sort = e.target.value; draw(); };
  $('#crX').onclick = () => { const a = list(); if (!a.length) return toast('Chưa có kết quả'); const now = new Date();
    download(buildXlsx({ name: 'KetQua', title: 'BẢNG KẾT QUẢ – ' + (CADM.sch === 'ALL' ? 'TOÀN THÀNH PHỐ' : CITY.schoolName(CADM.sch === 'ALL' ? CITY.school() : CADM.sch).toUpperCase()), sub: ['Kết xuất lúc ' + fmtStamp(now.toISOString())],
      head: ['STT', 'Họ và tên', 'Số báo danh', 'Lớp', 'Trường', 'Đề', 'Chế độ', 'Phần I', 'Phần II', 'Phần III', 'Tổng điểm', 'Quy đổi thang 10', 'Điểm phần tiếng Anh (thang 10)', 'Thời gian làm bài', 'Bắt đầu', 'Nộp bài', 'Số lần cảnh báo', 'Ghi chú'],
      widths: [6, 26, 12, 8, 24, 28, 11, 9, 9, 9, 9, 11, 12, 16, 22, 22, 10, 24],
      rows: a.map((r, i) => [i + 1, r.name, r.sbd, r.lop, r.truong, r.topicName, MODE_VI[r.mode] || '', r2(r.p1), r2(r.p2), r2(r.p3), r2(r.score), r1(r.score10), r.enPts ? r1(r.enPts) : '', fmtDur(r.dur), fmtStamp(r.startAt), fmtStamp(r.submitAt), r.warns || 0, r.auto === 'away' ? 'Tự thu bài do rời màn hình' : r.auto === 'time' ? 'Hết giờ' : ''])
    }), `KetQua_${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}.xlsx`); };
  $('#crDel').onclick = async () => {
    const ids = [...CADM.sel]; if (!ids.length) return toast('Chưa chọn bài nào');
    if (!await cityReauth(`Xoá vĩnh viễn <b>${ids.length}</b> kết quả.`)) return;
    let ok = 0, no = 0; for (const id of ids) { const r = all.find(x => x.id === id); try { await CITY.del('results/' + (r._doc || id)); CITY.del('board/' + id).catch(() => {}); ok++; } catch (_) { no++; } }
    CADM.sel.clear(); toast(`✔ Đã xoá ${ok} bài` + (no ? ` · ${no} bài không có quyền xoá (chỉ quản trị trường hoặc giáo viên ra đề được xoá)` : '')); cRes(box, arguments[1]);
  };
}
/* ---------- 📚 ĐỀ CỦA TRƯỜNG ---------- */
function enLabel(e) { return !e || !e.mode || e.mode === 'none' ? '' : e.mode === 'points' ? `🇬🇧 ${vn1(e.value)} điểm` : `🇬🇧 ${e.value} câu`; }
async function cExam(box, ctx) {
  const { SUP, P, S, schSel } = ctx, sid = SUP ? (CADM.sch === 'ALL' ? null : CADM.sch) : P.school;
  box.innerHTML = `<div class="row">${SUP ? 'Trường: ' + schSel('ceSch', true) : 'Đề của trường ' + schSel()}<label class="btn main">⬆ Đăng đề mới (Word / PDF)<input type="file" id="ceFile" accept=".docx,.pdf" hidden></label><button class="btn" id="ceTpl">⬇ Mẫu đề Word</button></div>
    <div id="ceNew"></div><div class="fb" id="ceFb"></div><input class="inp zq" type="search" id="ceQ" autocomplete="off" placeholder="🔎 Tìm đề theo tên, môn, lớp, ngày, giáo viên…"><div class="adm-wrap"><table class="adm-table" id="ceT"><tr><td>⏳ Đang tải…</td></tr></table></div>
    <p class="note">Học sinh chọn đề theo <b>trường, khối/lớp, môn, ngày, giáo viên</b>. Mỗi lần vào làm, phần mềm trộn thứ tự câu và phương án A–D. Giáo viên trường khác chỉ làm được đề khi vào với vai thí sinh tự do; kết quả chỉ trường ra đề và trường của học sinh xem được.</p>`;
  if (SUP) $('#ceSch').onchange = e => { CADM.sch = e.target.value; cExam(box, ctx); };
  $('#ceTpl').onclick = async () => download(await makeDocxTemplate(), 'Mau_de_Word_PhongDoLuongAo.docx');
  const draw = async () => {
    CITY.clear('exams_' + (sid || 'ALL')); let E = [];
    try { E = await CITY.exams(sid); } catch (e) { $('#ceT').innerHTML = `<tr><td class="rv-no">✘ ${esc(e.message)}</td></tr>`; return; }
    $('#ceT').innerHTML = `<thead><tr><th>Tên đề</th>${SUP ? '<th>Trường</th>' : ''}<th>Khối/Lớp</th><th>Môn</th><th>Ngày</th><th>Giáo viên</th><th>Số câu</th><th>Tiếng Anh</th><th>Thời gian</th><th>Mở cho HS</th><th></th></tr></thead><tbody>` +
      (E.map(e => `<tr><td class="l"><b>${esc(e.title)}</b></td>${SUP ? `<td>${esc(CITY.schoolName(e.school, S))}</td>` : ''}<td>${esc(e.grade || '')}${e.classes ? ' · ' + esc(e.classes) : ''}</td><td>${esc(e.subject || '')}</td><td>${esc(e.date || '')}</td><td>${esc(e.teacher || '')}</td><td>${e.nq || ''}</td><td>${enLabel(e.en)}</td><td>${e.minutes || ''}′</td>
        <td><label class="chk"><input type="checkbox" data-open="${e._id}" ${e.open !== false ? 'checked' : ''}></label></td><td class="nowrap"><button class="btn ghost sm" data-q="${e._id}" title="Link/QR">🔗</button><button class="btn ghost sm" data-w="${e._id}" title="Tải Word">⬇</button><button class="btn ghost sm" data-d="${e._id}" title="Xoá">🗑</button></td></tr>`).join('') || `<tr><td colspan="11">Chưa có đề nào.</td></tr>`) + '</tbody>';
    $$('#ceT [data-open]').forEach(c => c.onchange = async () => { try { await CITY.patch('exams/' + c.dataset.open, { open: c.checked }); toast(c.checked ? '✔ Đã mở đề cho học sinh' : '✔ Đã đóng đề'); } catch (e) { c.checked = !c.checked; toast('✘ ' + e.message); } });
    $$('#ceT [data-q]').forEach(b => b.onclick = () => { const e = E.find(x => x._id === b.dataset.q), base = pubBase(); if (!base) return toast('Nhập địa chỉ web ở thẻ 🔗 Phát đề trước'); showQR(`${base}#go=test:EX_${e._id}`, 'Kiểm tra: ' + e.title, 'Học sinh quét mã để vào làm đề này.'); });
    $$('#ceT [data-w]').forEach(b => b.onclick = async () => { try { const e = E.find(x => x._id === b.dataset.w); download(await bankToDocx(await CITY.examBank(e._id)), 'De_' + slugId(e.title) + '.docx'); } catch (er) { toast('✘ ' + er.message); } });
    $$('#ceT [data-d]').forEach(b => b.onclick = async () => { const e = E.find(x => x._id === b.dataset.d); if (!await cityReauth(`Xoá đề <b>${esc(e.title)}</b>. Kết quả đã nộp vẫn được giữ.`)) return;
      try { await CITY.del('exams/' + e._id); await CITY.del('exambank/' + e._id).catch(() => {}); toast('✔ Đã xoá đề'); draw(); } catch (er) { toast('✘ ' + er.message); } });
    const fq = () => locDanhSach($('#ceQ'), $$('#ceT tbody tr')); $('#ceQ').oninput = fq; fq();
  };
  draw();
  $('#ceFile').onchange = async ev => {
    const f = ev.target.files[0]; ev.target.value = ''; if (!f) return;
    if (SUP && !sid) return toast('Quản trị tổng: chọn một trường trước khi đăng đề');
    const nb = $('#ceNew'); nb.innerHTML = '<p class="note">⏳ Đang đọc và định dạng lại đề…</p>';
    let res; try { res = await parseExamFile(f); } catch (e) { nb.innerHTML = `<p class="rv-no">✘ ${esc(e.message)}</p>`; return; }
    const ok = res.bank, nOk = ok.mc.length + ok.tf.length + ok.sa.length, nEN = ['mc', 'tf', 'sa'].reduce((s, p) => s + ok[p].filter(q => q.en).length, 0), li = a => a.map(x => `<li>${esc(x)}</li>`).join('');
    const today = new Date().toISOString().slice(0, 10);
    nb.innerHTML = `<div class="normbox"><h3>🛠 Đề sau khi định dạng lại: "${esc(ok.title)}"</h3><p>Dùng được <b>${nOk}</b> câu (Phần I: ${ok.mc.length} · Phần II: ${ok.tf.length} · Phần III: ${ok.sa.length})${nEN ? ` · trong đó <b>${nEN}</b> câu tiếng Anh [EN]` : ''}.</p>
      ${res.fixes.length ? `<details><summary>✔ Đã tự chuẩn hoá ${res.fixes.length} mục</summary><ul class="tight">${li(res.fixes)}</ul></details>` : ''}${res.problems.length ? `<p class="rv-no"><b>✘ ${res.problems.length} câu cần bổ sung</b> (chưa đưa vào đề):</p><ul class="tight">${li(res.problems)}</ul>` : ''}${res.warnings.length ? `<ul class="tight">${li(res.warnings)}</ul>` : ''}
      <div class="form-grid"><label>Tên đề<input id="emT" value="${esc(ok.title)}"></label><label>Khối<select id="emG">${[6, 7, 8, 9].map(g => `<option ${g === 6 ? 'selected' : ''}>${g}</option>`).join('')}</select></label>
      <label>Lớp áp dụng (để trống = cả khối)<input id="emC" placeholder="6/1, 6/2"></label><label>Môn<select id="emS">${SUBJECTS.map(s => `<option>${s}</option>`).join('')}</select></label>
      <label>Ngày kiểm tra<input type="date" id="emD" value="${today}"></label><label>Giáo viên<input id="emV" value="${esc(P.name || '')}" ${SUP ? '' : 'readonly'}></label>
      <label>Thời gian làm bài (phút)<input type="number" id="emM" value="${SET.testMinutes}" min="5" max="180"><span class="presets" data-for="emM">${[15, 20, 40, 45, 60].map(v => `<button class="btn ghost sm" data-v="${v}">${v}′</button>`).join('')}</span></label>
      <label>Số câu mỗi lần làm (I / II / III)<span class="row tight"><input type="number" id="emN1" value="${Math.min(12, ok.mc.length)}" min="0" max="${ok.mc.length}" class="num"><input type="number" id="emN2" value="${Math.min(5, ok.tf.length)}" min="0" max="${ok.tf.length}" class="num"><input type="number" id="emN3" value="${Math.min(6, ok.sa.length)}" min="0" max="${ok.sa.length}" class="num"></span></label>
      <label>🇬🇧 Phần làm bằng tiếng Anh<select id="emEn"><option value="none">Không có</option><option value="points" ${nEN ? 'selected' : ''}>Theo số điểm (thang 10)</option><option value="count">Theo số câu</option></select></label>
      <label id="emEvL">Mức<select id="emEv"></select></label></div>
      <label class="chk"><input type="checkbox" id="emShow"> Cho học sinh xem đáp án và lời giải sau khi nộp</label><label class="chk"><input type="checkbox" id="emOpen" checked> Mở đề cho học sinh ngay</label>
      <p class="note">🇬🇧 Câu tiếng Anh lấy từ các câu đánh dấu <b>[EN]</b> trong file Word (câu hỏi và phương án viết bằng tiếng Anh). Phần mềm chọn đủ <b>ít nhất</b> mức đã khai báo.</p>
      <div id="emSua"></div><div class="row"><button class="btn" id="emDoc">⬇ Tải đề đã chuẩn hoá (.docx)</button><button class="btn main" id="emSave">✔ Đăng đề này</button><button class="btn ghost" id="emX">Huỷ</button></div></div>`;
    bangSuaDapAn(res, $('#emSua'), () => { [['#emN1', 'mc', 12], ['#emN2', 'tf', 5], ['#emN3', 'sa', 6]].forEach(([id, p, d]) => { $(id).max = ok[p].length; $(id).value = Math.min(d, ok[p].length); }); });
    $$('#ceNew .presets button').forEach(b => b.onclick = ev2 => { ev2.preventDefault(); $('#' + b.parentElement.dataset.for).value = b.dataset.v; });
    const syncEn = () => { const m = $('#emEn').value; $('#emEvL').hidden = m === 'none'; $('#emEv').innerHTML = m === 'points' ? EN_POINTS.map(v => `<option value="${v}">${vn1(v)} điểm</option>`).join('') : Array.from({ length: 10 }, (_, i) => `<option value="${i + 1}">${i + 1} câu</option>`).join(''); };
    $('#emEn').onchange = syncEn; syncEn();
    $('#emX').onclick = () => nb.innerHTML = '';
    $('#emDoc').onclick = async () => download(await bankToDocx(res.all), 'De_da_chuan_hoa_' + f.name.replace(/\.(docx|pdf)$/i, '') + '.docx');
    $('#emSave').onclick = async () => { if (!(ok.mc.length + ok.tf.length + ok.sa.length)) return toast('Đề chưa có câu nào dùng được');
      const en = { mode: $('#emEn').value, value: +$('#emEv').value || 0 };
      if (en.mode !== 'none' && !nEN) { if (!await confirmBox('Chưa có câu tiếng Anh', 'Đề chưa có câu nào đánh dấu <b>[EN]</b> nên không thể có phần tiếng Anh. Vẫn đăng đề (không có phần tiếng Anh)?', 'Vẫn đăng')) return; en.mode = 'none'; }
      const meta = { title: $('#emT').value.trim() || ok.title, school: sid, grade: $('#emG').value, classes: $('#emC').value.trim(), subject: $('#emS').value, date: $('#emD').value, teacher: $('#emV').value.trim(), ownerUid: CITY.U.uid,
        minutes: clamp(+$('#emM').value || 45, 5, 180), show: $('#emShow').checked, open: $('#emOpen').checked, en, need: [+$('#emN1').value || 0, +$('#emN2').value || 0, +$('#emN3').value || 0], nq: 0, createdAt: new Date().toISOString() };
      meta.nq = meta.need[0] + meta.need[1] + meta.need[2]; if (!meta.nq) return toast('Số câu mỗi lần làm phải lớn hơn 0');
      let size = await shrinkBankImages(ok); if (size > 900000) size = await shrinkBankImages(ok, 640, 0.6);
      if (size > 950000) return feedback($('#ceFb'), 'bad', `✘ Đề quá lớn (${Math.round(size / 1024)} KB, tối đa khoảng 930 KB) do có nhiều hình. Hãy giảm số hình hoặc dùng hình nhỏ hơn rồi tải lên lại.`);
      if (!await cityReauth(`Đăng đề <b>${esc(meta.title)}</b> (${meta.nq} câu mỗi lần làm) cho ${esc(CITY.schoolName(sid, S))}.`)) return;
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      try { ok.title = meta.title; await CITY.create('exambank', id, { school: sid, json: JSON.stringify(ok) }); await CITY.create('exams', id, meta); nb.innerHTML = ''; feedback($('#ceFb'), 'good', `✔ Đã đăng đề "${esc(meta.title)}". Học sinh thấy đề này khi chọn trường ${esc(CITY.schoolName(sid, S))}.`); draw(); }
      catch (e) { feedback($('#ceFb'), 'bad', '✘ ' + esc(e.message) + (e.code === 400 ? ' (đề quá lớn? hãy giảm dung lượng hình ảnh)' : '')); }
    };
  };
}
/* ---------- 👥 HỌC SINH CỦA TRƯỜNG ---------- */
async function cRos(box, ctx) {
  const { SUP, P, S, schSel } = ctx; if (SUP && (!CADM.sch || CADM.sch === 'ALL')) CADM.sch = S[0] ? S[0]._id : null;
  const sid = SUP ? CADM.sch : P.school; if (!sid) { box.innerHTML = '<p class="note">Chưa có danh sách trường.</p>'; return; }
  box.innerHTML = `<div class="row">Trường: ${SUP ? schSel('coSch') : schSel()}</div><p>Danh sách học sinh để học sinh <b>chọn trường → gõ họ và tên đệm → chọn đúng tên</b> (hiện kèm số báo danh và lớp). Cột: <b>STT, Họ và tên, Số báo danh, Lớp</b>.</p>
    <div class="row"><button class="btn" id="coTpl">⬇ File mẫu</button><label class="btn main">⬆ Tải danh sách lên (thay toàn bộ)<input type="file" id="coFile" accept=".xlsx,.csv" hidden></label><button class="btn" id="coExp">⬇ Tải danh sách hiện có</button></div><div class="fb" id="coFb"></div><div class="adm-wrap"><table class="adm-table" id="coT"></table></div>`;
  if (SUP) $('#coSch').onchange = e => { CADM.sch = e.target.value; cRos(box, ctx); };
  CITY.clear('roster_' + sid); let L = [];
  const draw = () => { $('#coT').innerHTML = `<thead><tr><th>STT</th><th>Họ và tên</th><th>SBD</th><th>Lớp</th></tr></thead><tbody>${L.slice(0, 500).map((s, i) => `<tr><td>${i + 1}</td><td class="l">${esc(s.name)}</td><td>${esc(s.sbd)}</td><td>${esc(s.lop)}</td></tr>`).join('')}</tbody>`; feedback($('#coFb'), 'info', `${L.length} học sinh · ${[...new Set(L.map(s => s.lop))].length} lớp` + (L.length > 500 ? ' (hiển thị 500 em đầu)' : '')); };
  try { L = await CITY.roster(sid); draw(); } catch (e) { feedback($('#coFb'), 'bad', '✘ ' + esc(e.message)); }
  $('#coTpl').onclick = () => download(buildXlsx({ name: 'DanhSach', head: ['STT', 'Họ và tên', 'Số báo danh', 'Lớp'], widths: [6, 28, 14, 8], rows: [[1, 'Nguyễn Văn An', '6A01', '6/1'], [2, 'Trần Thị Bình', '6A02', '6/1']] }), 'Mau_DanhSach_HocSinh.xlsx');
  $('#coExp').onclick = () => download(buildXlsx({ name: 'DanhSach', title: 'DANH SÁCH HỌC SINH – ' + CITY.schoolName(sid, S).toUpperCase(), head: ['STT', 'Họ và tên', 'Số báo danh', 'Lớp'], widths: [6, 28, 14, 8], rows: L.map((s, i) => [i + 1, s.name, s.sbd, s.lop]) }), 'DanhSach_' + slugId(CITY.schoolName(sid, S)) + '.xlsx');
  $('#coFile').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      const rows = await readTable(f, { name: /ho va ten|ho ten/, sbd: /bao danh|sbd/, lop: /^lop/ }, ['name', 'sbd']);
      const list = rows.map(r => ({ name: r.name.replace(/\s+/g, ' '), sbd: r.sbd, lop: r.lop, truong: CITY.schoolName(sid, S) }));
      if (!await cityReauth(`Thay danh sách học sinh của <b>${esc(CITY.schoolName(sid, S))}</b> bằng <b>${list.length}</b> học sinh.`)) return;
      await CITY.set('roster/' + sid, { school: sid, json: JSON.stringify(list), count: list.length, updatedAt: new Date().toISOString(), by: CITY.U.email });
      CITY.clear('roster_' + sid); L = list; draw(); toast('✔ Đã cập nhật danh sách học sinh');
    } catch (er) { feedback($('#coFb'), 'bad', '✘ ' + esc(er.message)); }
  };
}
/* ---------- 🔗 PHÁT ĐỀ ---------- */
async function cPub(box, ctx) {
  const sid = ctx.SUP ? (CADM.sch === 'ALL' ? null : CADM.sch) : ctx.P.school;
  const E = await CITY.exams(sid).catch(() => []);
  box.innerHTML = pubAdminHTML();
  $('#uTopic').innerHTML = `<optgroup label="Đề của trường">${E.map(e => `<option value="EX_${e._id}">${esc(e.title)} (${esc(e.date || '')})</option>`).join('')}</optgroup><optgroup label="Đề của phần mềm">${ALLT().map(t => `<option value="${t.id}">${esc(t.name.vi)}</option>`).join('')}</optgroup>`;
  pubAdminBind();
}
/* ---------- ✅ DUYỆT TÀI KHOẢN GIÁO VIÊN ---------- */
async function cAcc(box, ctx) {
  const { SUP, P, S, schSel } = ctx;
  box.innerHTML = `<div class="row">${SUP ? 'Trường: ' + schSel('caSch', true) : 'Giáo viên trường ' + schSel()}<select class="sel" id="caF"><option value="wait">Chờ duyệt</option><option value="all">Tất cả</option><option value="ok">Đã duyệt</option></select><button class="btn" id="caR">↻</button></div>
    <p class="note">🤖 <b>Duyệt tự động:</b> tài khoản đã <b>xác nhận email</b>, chọn đúng họ tên trong danh sách giáo viên của trường (và trùng email nếu danh sách có ghi email) được duyệt ngay ở lần đăng nhập đầu. Các trường hợp còn lại hiện ở đây để duyệt (có thể chọn nhiều rồi duyệt một lần).</p>
    <div class="row"><button class="btn main" id="caOk">✔ Duyệt đã chọn</button><button class="btn ghost" id="caNo">⛔ Thu hồi quyền</button>${SUP ? '<button class="btn" id="caAdm">⭐ Đặt / bỏ quản trị trường</button><button class="btn ghost" id="caDel">🗑 Xoá hồ sơ</button>' : ''}</div><div class="adm-wrap"><table class="adm-table" id="caT"><tr><td>⏳</td></tr></table></div>`;
  if (SUP) $('#caSch').onchange = e => { CADM.sch = e.target.value; cAcc(box, ctx); };
  const sid = SUP ? CADM.sch : P.school; let U = [];
  const sel = new Set();
  const load = async () => { try { U = sid === 'ALL' ? await CITY.list('users') : await CITY.query('users', [['school', '==', sid]]); U = U.filter(u => u.role !== 'super'); draw(); } catch (e) { $('#caT').innerHTML = `<tr><td class="rv-no">✘ ${esc(e.message)}</td></tr>`; } };
  const draw = () => {
    const f = $('#caF').value, a = U.filter(u => f === 'all' || (f === 'wait' ? !u.approved : u.approved)).sort((x, y) => String(x.school).localeCompare(y.school) || String(x.name).localeCompare(y.name, 'vi'));
    $('#caT').innerHTML = `<thead><tr><th><input type="checkbox" id="caAll" ${a.length && a.every(u => sel.has(u._id)) ? 'checked' : ''}></th><th>Họ và tên</th><th>Email</th><th>Trường</th><th>Vai trò</th><th>Trạng thái</th><th>Đăng ký</th><th>Đăng nhập gần nhất</th></tr></thead><tbody>` + (a.map(u => `<tr><td><input type="checkbox" data-u="${u._id}" ${sel.has(u._id) ? 'checked' : ''}></td><td class="l">${esc(u.name)}</td><td>${esc(u.email)}</td><td>${esc(CITY.schoolName(u.school, S))}</td><td>${u.role === 'school_admin' ? '⭐ Quản trị trường' : 'Giáo viên'}</td><td>${u.approved ? `<b class="rv-ok">Đã duyệt</b>${u.approvedBy === 'auto' ? ' 🤖' : ''}` : '<b class="rv-no">Chờ duyệt</b>'}</td><td>${fmtStamp(u.createdAt)}</td><td>${u.lastLogin ? fmtStamp(u.lastLogin) : ''}</td></tr>`).join('') || '<tr><td colspan="8">Không có tài khoản nào.</td></tr>') + '</tbody>';
    $$('#caT [data-u]').forEach(c => c.onchange = () => c.checked ? sel.add(c.dataset.u) : sel.delete(c.dataset.u));
    $('#caAll').onchange = e => { a.forEach(u => e.target.checked ? sel.add(u._id) : sel.delete(u._id)); draw(); };
  };
  $('#caF').onchange = draw; $('#caR').onclick = load;
  const bulk = async (what, fn) => { const ids = [...sel]; if (!ids.length) return toast('Chưa chọn tài khoản nào'); if (!await cityReauth(`${what} <b>${ids.length}</b> tài khoản.`)) return; let ok = 0, no = 0; for (const id of ids) { try { await fn(U.find(u => u._id === id)); ok++; } catch (_) { no++; } } sel.clear(); toast(`✔ ${ok} tài khoản` + (no ? ` · ✘ ${no} lỗi/không có quyền` : '')); load(); };
  $('#caOk').onclick = () => bulk('Duyệt', u => CITY.patch('users/' + u._id, { approved: true, approvedBy: CITY.U.email }));
  $('#caNo').onclick = () => bulk('Thu hồi quyền của', u => CITY.patch('users/' + u._id, { approved: false, approvedBy: CITY.U.email }));
  if (SUP) { $('#caAdm').onclick = () => bulk('Đổi vai trò quản trị trường cho', u => CITY.patch('users/' + u._id, { role: u.role === 'school_admin' ? 'teacher' : 'school_admin' }));
    $('#caDel').onclick = () => bulk('Xoá hồ sơ (giải phóng họ tên để đăng ký lại) của', async u => { await CITY.del('users/' + u._id); if (u.dirId) await CITY.del('claims/' + u.dirId).catch(() => {}); }); }
  load();
}
/* ---------- 🏫 TRƯỜNG & DANH SÁCH GIÁO VIÊN (quản trị tổng) ---------- */
async function cSch(box, ctx) {
  const S = await CITY.schools().catch(() => []);
  box.innerHTML = `<fieldset class="fs"><legend>① Danh sách trường (${S.length})</legend><p>Cột: <b>STT, Tên trường, Phường/Xã</b> (ví dụ 80 trường THCS trên địa bàn thành phố Huế). Tải lên lại sẽ cập nhật theo tên trường.</p>
      <div class="row"><button class="btn" id="csTpl">⬇ File mẫu</button><label class="btn main">⬆ Tải danh sách trường<input type="file" id="csFile" accept=".xlsx,.csv" hidden></label></div><div class="fb" id="csFb"></div>
      <details><summary>Xem ${S.length} trường</summary><ol class="tight">${S.map(s => `<li>${esc(s.name)}${s.area ? ' – ' + esc(s.area) : ''}</li>`).join('')}</ol></details></fieldset>
    <fieldset class="fs"><legend>② Danh sách giáo viên toàn thành phố (theo từng trường)</legend><p>Cột: <b>STT, Trường, Họ và tên, Email</b> (không bắt buộc), <b>Môn</b>. Giáo viên đăng ký sẽ chọn trường rồi chọn đúng họ tên trong danh sách này. Nếu có cột Email, chỉ người dùng đúng email đó mới được duyệt tự động.</p>
      <div class="row"><button class="btn" id="cdTpl">⬇ File mẫu</button><label class="btn main">⬆ Tải danh sách giáo viên<input type="file" id="cdFile" accept=".xlsx,.csv" hidden></label></div><div class="fb" id="cdFb"></div></fieldset>`;
  $('#csTpl').onclick = () => download(buildXlsx({ name: 'Truong', head: ['STT', 'Tên trường', 'Phường/Xã'], widths: [6, 36, 20], rows: [[1, 'THCS Thanh Thủy', 'Thanh Thủy'], [2, 'THCS Nguyễn Tri Phương', 'Thuận Hóa']] }), 'Mau_DanhSach_Truong.xlsx');
  $('#cdTpl').onclick = () => download(buildXlsx({ name: 'GiaoVien', head: ['STT', 'Trường', 'Họ và tên', 'Email', 'Môn'], widths: [6, 30, 28, 30, 20], rows: [[1, 'THCS Thanh Thủy', 'Nguyễn Văn Cần', '', 'Khoa học tự nhiên'], [2, 'THCS Thanh Thủy', 'Trần Thị B', 'tranthib@gmail.com', 'Toán']] }), 'Mau_DanhSach_GiaoVien.xlsx');
  $('#csFile').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { const rows = await readTable(f, { name: /ten truong|^truong/, area: /phuong|xa|dia ban|dia chi/, stt: /^stt/ }, ['name']);
      if (!await cityReauth(`Cập nhật <b>${rows.length}</b> trường.`)) return;
      await CITY.commit(rows.map((r, i) => ({ path: 'schools/s_' + slugId(r.name), obj: { name: r.name, area: r.area, order: +r.stt || i + 1 } })));
      CITY.clear('schools'); toast(`✔ Đã cập nhật ${rows.length} trường`); cSch(box, ctx);
    } catch (er) { feedback($('#csFb'), 'bad', '✘ ' + esc(er.message)); }
  };
  $('#cdFile').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      const rows = await readTable(f, { name: /ho va ten|ho ten/, school: /truong/, email: /email|thu dien tu/, subject: /^mon/ }, ['name', 'school']);
      const byName = new Map(S.map(s => [norm(s.name), s._id])), bad = [], W = [], seen = {};
      rows.forEach(r => { const sid = byName.get(norm(r.school)) || byName.get(norm('THCS ' + r.school)); if (!sid) { bad.push(r.school); return; }
        let id = sid + '__' + slugId(r.name); seen[id] = (seen[id] || 0) + 1; if (seen[id] > 1) id += '_' + seen[id];
        W.push({ path: 'dir/' + id, obj: { school: sid, name: r.name.replace(/\s+/g, ' '), subject: r.subject } }, { path: 'dirmail/' + id, obj: { email: r.email.toLowerCase() } }); });
      if (!W.length) throw new Error('Không có dòng nào khớp tên trường trong danh sách trường. Hãy tải danh sách trường trước.');
      if (!await cityReauth(`Cập nhật <b>${W.length / 2}</b> giáo viên${bad.length ? ` (bỏ qua ${bad.length} dòng không khớp tên trường)` : ''}.`)) return;
      await CITY.commit(W); CITY.clear();
      feedback($('#cdFb'), bad.length ? 'info' : 'good', `✔ Đã cập nhật ${W.length / 2} giáo viên.` + (bad.length ? `<br>⚠️ ${bad.length} dòng có tên trường không khớp: ${esc([...new Set(bad)].slice(0, 10).join('; '))}` : ''));
    } catch (er) { feedback($('#cdFb'), 'bad', '✘ ' + esc(er.message)); }
  };
}
/* ---------- ⚙️ CÀI ĐẶT CHUNG (đề của phần mềm) ---------- */
function cSet(box) {
  box.innerHTML = `<p>Áp dụng cho <b>đề có sẵn của phần mềm</b> (Bài 5 – 15, Chương I – III) trên mọi máy. Đề của trường có cài đặt riêng khi đăng đề.</p><div class="form-grid">
    <label>⏳ Kiểm tra (phút)<input type="number" id="gsM" value="${SET.testMinutes}"></label><label>📝 Luyện tập (phút)<input type="number" id="gsP" value="${SET.practiceMinutes || 45}"></label>
    <label>Rời màn hình tối đa (giây)<input type="number" id="gsG" value="${SET.graceSec}"></label>
    <label>🇬🇧 Phần tiếng Anh<select id="gsEn"><option value="none">Không có</option><option value="points">Theo số điểm</option><option value="count">Theo số câu</option></select></label><label>Mức<select id="gsEv"></select></label></div>
    <label class="chk"><input type="checkbox" id="gsS" ${SET.showAnswers ? 'checked' : ''}> Cho xem đáp án sau khi nộp bài kiểm tra</label><label class="chk"><input type="checkbox" id="gsF" ${SET.fullscreen ? 'checked' : ''}> Bắt buộc toàn màn hình</label>
    <div class="row"><button class="btn main" id="gsSave">💾 Lưu cho toàn hệ thống</button></div>`;
  const en = SET.en || { mode: 'none', value: 1 }; $('#gsEn').value = en.mode;
  const sync = () => { const m = $('#gsEn').value; $('#gsEv').disabled = m === 'none'; $('#gsEv').innerHTML = m === 'count' ? Array.from({ length: 10 }, (_, i) => `<option value="${i + 1}">${i + 1} câu</option>`).join('') : EN_POINTS.map(v => `<option value="${v}">${vn1(v)} điểm</option>`).join(''); $('#gsEv').value = String(en.value); };
  $('#gsEn').onchange = sync; sync();
  $('#gsSave').onclick = async () => {
    const s = Object.assign({}, SET, { testMinutes: +$('#gsM').value || 45, practiceMinutes: +$('#gsP').value || 45, graceSec: +$('#gsG').value || 6, showAnswers: $('#gsS').checked, fullscreen: $('#gsF').checked, en: { mode: $('#gsEn').value, value: +$('#gsEv').value || 0 } });
    if (!await cityReauth('Lưu cài đặt chung cho toàn hệ thống.')) return;
    try { await CITY.set('config/settings', { json: JSON.stringify(s) }); SET = s; store.set(LS_SET, SET); toast('✔ Đã lưu'); } catch (e) { toast('✘ ' + e.message); }
  };
}
/* ---------- 🛠 KẾT NỐI & GITHUB ---------- */
function cSrv(box) { box.innerHTML = connectHTML(); connectBind(); }
/* ---------- 🔑 TÀI KHOẢN CỦA TÔI ---------- */
function cMe(box, { P, S }) {
  box.innerHTML = `<p>📧 <b>${esc(CITY.U.email)}</b><br>👤 ${esc(P.name || 'Quản trị tổng')} · ${esc(CITY.schoolName(P.school, S))} · ${CITY.isSuper() ? 'Quản trị tổng' : P.role === 'school_admin' ? 'Quản trị trường' : 'Giáo viên'}</p>
    <div class="row"><button class="btn" id="meP">🔑 Đổi mật khẩu</button><button class="btn ghost" id="meO">🚪 Đăng xuất</button></div>`;
  $('#meP').onclick = () => forceChangePw('🔑 Đổi mật khẩu');
  $('#meO').onclick = () => { CITY.logout(); closeModal('admin'); toast('Đã đăng xuất'); };
}

/* ================== KẾT NỐI FIREBASE, LUẬT BẢO MẬT, GÓI GITHUB (PWA) ================== */
function firestoreRules(superEmail) {
  const SE = String(superEmail || 'EMAIL_QUAN_TRI_TONG@gmail.com').toLowerCase().replace(/[^a-z0-9@._+\-]/g, '');
  return `rules_version = '2';
// Luật bảo mật – Phòng học đa năng KHTN 6 (chế độ thành phố). Quản trị tổng: ${SE}
service cloud.firestore {
  match /databases/{database}/documents {
    function signedIn() { return request.auth != null; }
    function isSuper() { return signedIn() && request.auth.token.email == '${SE}' && request.auth.token.email_verified == true; }
    function hasProf() { return signedIn() && exists(/databases/$(database)/documents/users/$(request.auth.uid)); }
    function prof() { return get(/databases/$(database)/documents/users/$(request.auth.uid)).data; }
    function isTeacher() { return hasProf() && prof().approved == true; }
    function mySchool() { return prof().school; }
    function teacherOf(s) { return isSuper() || (isTeacher() && mySchool() == s); }
    function adminOf(s) { return isSuper() || (isTeacher() && prof().role == 'school_admin' && mySchool() == s); }
    function changed() { return request.resource.data.diff(resource.data).affectedKeys(); }
    function dirMailOK(d) {
      return !exists(/databases/$(database)/documents/dirmail/$(d))
        || get(/databases/$(database)/documents/dirmail/$(d)).data.email == ''
        || get(/databases/$(database)/documents/dirmail/$(d)).data.email == request.auth.token.email.lower();
    }
    function autoOK(uid, d) {
      return request.auth.token.email_verified == true
        && exists(/databases/$(database)/documents/claims/$(d))
        && get(/databases/$(database)/documents/claims/$(d)).data.uid == uid
        && dirMailOK(d);
    }
    // Danh mục dùng chung
    match /schools/{id} { allow read: if true; allow write: if isSuper(); }
    match /dir/{id} { allow read: if true; allow write: if isSuper(); }
    match /dirmail/{id} { allow read, write: if isSuper(); }
    match /config/{id} { allow read: if true; allow write: if isSuper(); }
    match /stats/{id} { allow read: if true; allow write: if signedIn(); }
    // Mỗi họ tên trong danh sách giáo viên chỉ đăng ký được một tài khoản
    match /claims/{id} {
      allow read: if true;
      allow create: if signedIn() && request.resource.data.uid == request.auth.uid
        && exists(/databases/$(database)/documents/dir/$(id))
        && get(/databases/$(database)/documents/dir/$(id)).data.school == request.resource.data.school;
      allow update, delete: if isSuper();
    }
    // Hồ sơ giáo viên
    match /users/{uid} {
      allow read: if signedIn() && (request.auth.uid == uid || isSuper() || adminOf(resource.data.school));
      allow create: if isSuper() || (signedIn() && request.auth.uid == uid
        && request.resource.data.role == 'teacher' && request.resource.data.approved == false
        && request.resource.data.email == request.auth.token.email
        && get(/databases/$(database)/documents/claims/$(request.resource.data.dirId)).data.uid == uid
        && get(/databases/$(database)/documents/dir/$(request.resource.data.dirId)).data.school == request.resource.data.school);
      allow update: if isSuper()
        || (adminOf(resource.data.school) && request.auth.uid != uid && changed().hasOnly(['approved', 'approvedBy']))
        || (signedIn() && request.auth.uid == uid && changed().hasOnly(['mustChange', 'approved', 'approvedBy', 'lastLogin'])
            && (request.resource.data.approved == resource.data.approved
                || (request.resource.data.approved == true && autoOK(uid, resource.data.dirId))));
      allow delete: if isSuper();
    }
    // Danh sách học sinh của từng trường (đọc công khai để học sinh tìm tên mình)
    match /roster/{sid} { allow read: if true; allow write: if teacherOf(sid); }
    // Đề của trường
    match /exams/{id} {
      allow read: if true;
      allow create: if isSuper() || (isTeacher() && request.resource.data.school == mySchool() && request.resource.data.ownerUid == request.auth.uid);
      allow update, delete: if teacherOf(resource.data.school);
    }
    match /exambank/{id} {
      allow read: if true;
      allow create: if isSuper() || (isTeacher() && request.resource.data.school == mySchool());
      allow update, delete: if teacherOf(resource.data.school);
    }
    // Kết quả: học sinh chỉ được nộp; giáo viên chỉ xem kết quả liên quan đến trường mình
    match /results/{id} {
      allow create: if signedIn() && request.resource.data.json is string && request.resource.data.json.size() < 300000
        && request.resource.data.school is string && request.resource.data.examSchool is string;
      allow read: if isSuper() || (isTeacher() && (resource.data.school == mySchool() || resource.data.examSchool == mySchool()));
      allow delete: if adminOf(resource.data.examSchool) || adminOf(resource.data.school)
        || (isTeacher() && resource.data.examOwner == request.auth.uid);
      allow update: if false;
    }
    match /board/{id} { allow read: if true; allow create: if signedIn(); allow delete: if isSuper() || isTeacher(); allow update: if false; }
    // Phiên chấm thẻ trực tiếp (máy chiếu ↔ điện thoại giáo viên)
    match /live/{id} {
      allow read: if teacherOf(resource.data.school);
      allow create: if teacherOf(request.resource.data.school);
      allow update: if teacherOf(resource.data.school) && request.resource.data.school == resource.data.school;
      allow delete: if teacherOf(resource.data.school);
    }
  }
}`;
}
function connectHTML() {
  const bk = BK(), fb = bk.fb || {};
  return `<p><b>Kết nối cơ sở dữ liệu Firebase</b> và đưa phần mềm lên <b>GitHub Pages</b>. Làm một lần, sau đó gửi link cho giáo viên và học sinh toàn thành phố.</p>
  <div class="form-grid"><label>apiKey<input id="cxKey" value="${esc(fb.apiKey || '')}" placeholder="AIza…"></label><label>projectId<input id="cxPid" value="${esc(fb.projectId || '')}" placeholder="pdla-khtn6-hue"></label>
    <label>Email quản trị tổng (của thầy)<input id="cxSup" type="email" value="${esc(fb.super || '')}" placeholder="ten@gmail.com"></label><label>Địa chỉ web (sau khi đăng GitHub Pages)<input id="cxUrl" value="${esc(store.get(LS_PUB, ''))}" placeholder="https://ten.github.io/pdla/"></label></div>
  <div class="row"><button class="btn main" id="cxSave">💾 Lưu &amp; bật chế độ thành phố</button><button class="btn" id="cxTest">🔌 Kiểm tra kết nối</button><button class="btn" id="cxRules">📋 Sao chép luật bảo mật</button><button class="btn warm" id="cxZip">📦 Tải gói đưa lên GitHub (.zip)</button><button class="btn ghost" id="cxOff">Tắt (về chế độ máy đơn)</button></div>
  <div class="fb" id="cxFb"></div>
  <details class="howto" open><summary>📘 Các bước thầy làm trên Firebase (một lần)</summary><ol>
    <li>Vào <b>console.firebase.google.com</b> → mở dự án thầy đã tạo.</li>
    <li><b>Build → Authentication → Get started → Sign-in method</b>: bật <b>Email/Password</b> và <b>Anonymous</b>. Ở thẻ <b>Templates</b>, chọn ngôn ngữ mẫu email là <b>Tiếng Việt</b> (biểu tượng cây bút → Template language).</li>
    <li><b>Build → Firestore Database → Create database</b> → chọn vị trí <b>asia-southeast1 (Singapore)</b> → <b>Start in production mode</b>.</li>
    <li>Trong Firestore, mở thẻ <b>Rules</b> → xoá hết nội dung cũ → dán luật bảo mật (bấm nút 📋 ở trên sau khi nhập email quản trị) → <b>Publish</b>.</li>
    <li><b>⚙️ Project settings → General → Your apps → biểu tượng &lt;/&gt; (Web)</b> → đặt tên ứng dụng → Register. Sao chép 2 giá trị <b>apiKey</b> và <b>projectId</b> trong đoạn <code>firebaseConfig</code> dán vào các ô trên.</li>
    <li>Bấm <b>Lưu</b> → <b>Kiểm tra kết nối</b>. Sau đó vào 🔐 Quản trị → <b>Đăng ký tài khoản</b>, tích "Tôi là quản trị tổng", dùng đúng email ở trên → xác nhận email → đăng nhập, đổi mật khẩu.</li>
    <li>Thẻ <b>🏫 Trường &amp; danh sách GV</b>: tải danh sách trường và danh sách giáo viên toàn thành phố.</li></ol></details>
  <details class="howto"><summary>📘 Đưa lên GitHub Pages (miễn phí)</summary><ol>
    <li>Tải bộ mã nguồn (thư mục gồm <code>index.html</code>, <code>css/</code>, <code>js/</code>, <code>chuong1</code>…, <code>lib/</code>) lên kho GitHub. Bấm <b>📦 Tải gói đưa lên GitHub</b> để có thêm file cấu hình <code>js/cau-hinh.js</code>, <code>manifest.webmanifest</code>, <code>sw.js</code>, biểu tượng, <code>firestore.rules</code>.</li>
    <li>Vào <b>github.com</b> → New repository (ví dụ <i>pdla-khtn6</i>, Public) → <b>Add file → Upload files</b> → kéo thả tất cả các file → Commit.</li>
    <li><b>Settings → Pages</b> → Source: <b>Deploy from a branch</b>, Branch: <b>main / (root)</b> → Save. Sau 1–2 phút có địa chỉ <code>https://&lt;tên&gt;.github.io/pdla-khtn6/</code>.</li>
    <li>Firebase → Authentication → <b>Settings → Authorized domains</b> → Add domain: <code>&lt;tên&gt;.github.io</code>.</li>
    <li>Gửi link (hoặc mã QR) cho học sinh qua Facebook/Zalo. Giáo viên mở <code>…/index.html?app=gv</code> trên điện thoại → <b>Cài đặt / Thêm vào Màn hình chính</b> để có app <b>Chấm thẻ</b>.</li>
    <li>Sửa nội dung: mở file trên GitHub (ví dụ <code>chuong2/du-lieu.js</code>) → biểu tượng ✏️ → sửa → <b>Commit changes</b>. Sau 1–2 phút trang web tự cập nhật.</li></ol></details>
  <p class="note">apiKey của Firebase không phải mật khẩu; dữ liệu được bảo vệ bằng luật bảo mật trên máy chủ: giáo viên trường A không đọc được kết quả, danh sách tài khoản của trường B.</p>`;
}
function connectBind() {
  const read = () => ({ apiKey: $('#cxKey').value.trim(), projectId: $('#cxPid').value.trim(), super: $('#cxSup').value.trim().toLowerCase() });
  const fb = (k, m) => feedback($('#cxFb'), k, m);
  $('#cxSave').onclick = async () => {
    const f = read(); if (!f.apiKey || !f.projectId || !/@/.test(f.super)) return fb('bad', 'Nhập đủ apiKey, projectId và email quản trị tổng.');
    if (CITY.on() && CITY.U && !await cityReauth('Lưu cấu hình kết nối Firebase.')) return;
    if (!CITY.on() && !await requireSuper('Bật chế độ thành phố (kết nối Firebase).')) return;
    store.set(LS_BK, Object.assign({}, BK(), { backend: 'firebase', fb: f })); const u = $('#cxUrl').value.trim(); if (u) store.set(LS_PUB, u.split('#')[0]);
    fb('good', '✔ Đã lưu. Phần mềm chuyển sang <b>chế độ thành phố</b>. Hãy bấm Kiểm tra kết nối.');
  };
  $('#cxTest').onclick = async () => {
    try { const bk = BK(); if (bk.backend !== 'firebase') return fb('bad', 'Hãy Lưu cấu hình trước.');
      sessionStorage.removeItem('PDLA_fb_anon'); const tok = await NET.anonToken(); const S = await CITY.list('schools', tok);
      fb('good', `✔ Kết nối thành công. Đăng nhập ẩn danh OK, đọc được ${S.length} trường.`);
    } catch (e) { fb('bad', '✘ ' + esc(e.message) + '<br>Kiểm tra: đã bật Anonymous + Email/Password; đã tạo Firestore và Publish luật bảo mật; apiKey/projectId đúng.'); }
  };
  $('#cxRules').onclick = async () => { const t = firestoreRules(read().super); try { await navigator.clipboard.writeText(t); fb('good', '📋 Đã sao chép luật bảo mật. Dán vào Firestore → Rules → Publish.'); } catch (_) { download(new Blob([t], { type: 'text/plain' }), 'firestore.rules'); fb('info', 'Đã tải file firestore.rules – mở file, sao chép toàn bộ rồi dán vào Firestore → Rules.'); } };
  $('#cxZip').onclick = async () => { const f = read(); if (!f.apiKey) return fb('bad', 'Nhập cấu hình Firebase trước (hoặc gói sẽ chạy ở chế độ máy đơn).'); try { download(await githubZip(f), 'PhongDoLuongAo_KHTN6_GitHub.zip'); fb('good', '✔ Đã tạo gói. Giải nén rồi tải tất cả file lên kho GitHub.'); } catch (e) { fb('bad', '✘ ' + esc(e.message)); } };
  $('#cxOff').onclick = async () => { if (!await confirmBox('Tắt chế độ thành phố?', 'Phần mềm trên máy này quay về lưu dữ liệu tại máy. Dữ liệu trên Firebase không bị xoá.', 'Tắt')) return; store.set(LS_BK, Object.assign({}, BK(), { backend: 'local' })); CITY.logout(); fb('good', 'Đã tắt.'); };
}
/* ---- biểu tượng app (vẽ bằng canvas) ---- */
async function iconPNG(size) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'), s = size / 512;
  const g = x.createLinearGradient(0, 0, size, size); g.addColorStop(0, '#8e1f8f'); g.addColorStop(1, '#e0446c'); x.fillStyle = g; x.fillRect(0, 0, size, size);
  x.fillStyle = '#fff'; x.fillRect(136 * s, 96 * s, 240 * s, 240 * s); x.fillStyle = '#111'; x.fillRect(156 * s, 116 * s, 200 * s, 200 * s);
  x.fillStyle = '#fff'; [[184, 144, 40, 40], [264, 144, 64, 40], [224, 204, 40, 72], [184, 244, 40, 40], [288, 244, 40, 40]].forEach(([a, b, w, h]) => x.fillRect(a * s, b * s, w * s, h * s));
  x.fillStyle = '#fff'; x.font = `bold ${92 * s}px Arial`; x.textAlign = 'center'; x.fillText('KHTN', 256 * s, 440 * s);
  const b = await new Promise(r => c.toBlob(r, 'image/png')); return new Uint8Array(await b.arrayBuffer());
}
/* Nội dung file js/cau-hinh.js */
function cauHinhJS(cfg, gv, roster) {
  return `/* CẤU HÌNH PHẦN MỀM – tạo lúc ${new Date().toLocaleString('vi-VN')} bằng nút trong 🔐 Quản trị.
   Có thể sửa trực tiếp trên GitHub (✏️ Edit this file → Commit changes). */
window.APP_CFG = ${JSON.stringify(cfg, null, 2)};

/* Đề do giáo viên soạn (null = không có) và danh sách học sinh nhúng sẵn */
window.GV_BANK_EMB = ${JSON.stringify(gv || null)};
window.ROSTER_EMB = ${JSON.stringify(roster || [])};
`;
}
function swJS() {
  const ver = 'v' + Date.now().toString(36);
  return `// Service worker – cho phép cài đặt và mở app khi mạng yếu (ưu tiên mạng, dự phòng bộ nhớ đệm)
const C = 'pdla-${ver}';
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(C).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
`;
}
function manifestJSON() {
  return JSON.stringify({ name: 'Phòng học đa năng KHTN 6 – Giáo viên', short_name: 'Chấm thẻ KHTN', start_url: './index.html?app=gv', scope: './', display: 'standalone', orientation: 'any', background_color: '#ffffff', theme_color: '#8e1f8f', lang: 'vi',
    icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }] }, null, 2);
}
async function githubZip(fbcfg) {
  const cfg = Object.assign({}, EMBED, { backend: 'firebase', fb: fbcfg, settings: Object.assign({}, EMBED.settings || {}, SET), pubUrl: store.get(LS_PUB, '') || EMBED.pubUrl || '' });
  const readme = `# Gói cấu hình – Phòng học đa năng KHTN 6\n\nGói này chỉ chứa các file cấu hình. Mã nguồn (index.html, js/, css/, chuong1…chuong10, lib/) đã có sẵn trên kho GitHub.\n\n1. Mở kho GitHub → Add file → Upload files → kéo thả các file/thư mục trong gói này (giữ nguyên thư mục js/) → Commit changes.\n2. Firestore → Rules: dán nội dung firestore.rules → Publish.\n`;
  const files = [{ name: 'js/cau-hinh.js', data: cauHinhJS(cfg, null, []) }, { name: 'manifest.webmanifest', data: manifestJSON() }, { name: 'sw.js', data: swJS() },
    { name: 'icon-192.png', data: await iconPNG(192) }, { name: 'icon-512.png', data: await iconPNG(512) },
    { name: 'firestore.rules', data: firestoreRules(fbcfg.super) }, { name: 'GOI_CAU_HINH.md', data: readme }];
  return new Blob([zipStore(files)], { type: 'application/zip' });
}

/* =====================================================================
   LỚP HỌC TƯƠNG TÁC: phiên chấm thẻ dùng chung giữa máy chiếu và điện thoại
   giáo viên (qua Firebase) + thống kê từng câu + phân tích chất lượng câu hỏi
   ===================================================================== */
let CARD_R = null; // danh sách học sinh dùng cho thẻ (chế độ thành phố: theo trường)
async function cardRosterFor(s) { if (CITY.on() && s && s.school) { CARD_R = await CITY.roster(s.school).catch(() => []); } else CARD_R = null; return CARD_R; }
const LIVE = {
  toDoc(s) { return { school: s.school, owner: s.owner || '', title: s.title, key: s.key, lop: s.lop, topic: s.topic || '', qs: JSON.stringify(s.qs || null), cur: s.cur || 0, ans: JSON.stringify(s.ans), created: s.created, upd: Date.now() }; },
  fromDoc(d) { return { id: d._id, cloud: true, school: d.school, owner: d.owner, title: d.title, key: d.key, lop: d.lop, topic: d.topic, qs: JSON.parse(d.qs || 'null'), cur: d.cur || 0, ans: JSON.parse(d.ans || '[]'), created: d.created, upd: d.upd }; },
  async create(s) { s.cloud = true; s.school = CITY.isSuper() ? (CADM.sch && CADM.sch !== 'ALL' ? CADM.sch : '') : CITY.school(); s.owner = CITY.U.uid; s.cur = 0; if (!s.school) throw new Error('Quản trị tổng: hãy chọn một trường trước.'); await CITY.create('live', s.id, LIVE.toDoc(s)); return s; },
  async pull(id) { const d = await CITY.get('live/' + id, await CITY.token()); return d ? LIVE.fromDoc(d) : null; },
  async list() { const sid = CITY.isSuper() ? (CADM.sch && CADM.sch !== 'ALL' ? CADM.sch : null) : CITY.school(); if (!sid) return []; return (await CITY.query('live', [['school', '==', sid]], await CITY.token())).map(LIVE.fromDoc).sort((a, b) => String(b.created).localeCompare(a.created)); },
  _t: {}, push(s, what) { // gửi lên (gom nhiều lần trong 0,7 giây)
    if (!s.cloud) return; clearTimeout(LIVE._t[what]); LIVE._t[what] = setTimeout(async () => { const o = what === 'cur' ? { cur: s.cur, upd: Date.now() } : { ans: JSON.stringify(s.ans), upd: Date.now() }; try { await CITY.patch('live/' + s.id, o, await CITY.token()); } catch (e) { toast('⚠️ Chưa đồng bộ được: ' + e.message); } }, what === 'cur' ? 150 : 700);
  }
};
/* ---------- THỐNG KÊ ---------- */
function qStats(s, k) {
  const a = s.ans[k] || {}, vals = Object.values(a), n = vals.length, key = s.key[k];
  const cnt = { A: 0, B: 0, C: 0, D: 0 }; vals.forEach(v => cnt[v] = (cnt[v] || 0) + 1);
  const ok = cnt[key] || 0, pct = L => n ? Math.round(cnt[L] / n * 100) : 0;
  const flags = [];
  if (n >= 8) 'ABCD'.split('').forEach(L => { if (L === key) return; if (cnt[L] > ok) flags.push(`⚠️ Phương án ${L} được chọn nhiều hơn đáp án đúng – kiểm tra lại câu hỏi/đáp án.`); else if (pct(L) < 5) flags.push(`💤 Phương án ${L} gần như không ai chọn (${pct(L)}%) – phương án nhiễu chưa hiệu quả, nên thay.`); });
  return { n, ok, wrong: n - ok, key, cnt, pct, p: n ? ok / n : 0, flags };
}
function statsHTML(s, k, total, compact) {
  const st = qStats(s, k), bar = L => `<div class="sbar ${L === st.key ? 'key' : ''}"><b>${L}</b><span class="track"><i style="width:${st.pct(L)}%"></i></span><em>${st.pct(L)}% <small>(${st.cnt[L]})</small></em></div>`;
  return `<div class="stats ${compact ? 'compact' : ''}"><div class="snum"><span>👥 Đã trả lời <b>${st.n}</b>${total ? '/' + total : ''}</span><span class="rv-ok">✔ Đúng <b>${st.ok}</b></span><span class="rv-no">✘ Sai <b>${st.wrong}</b></span><span>Tỉ lệ đúng <b>${Math.round(st.p * 100)}%</b></span></div>
    ${'ABCD'.split('').map(bar).join('')}${compact ? '' : st.flags.map(f => `<p class="sflag">${f}</p>`).join('')}</div>`;
}
function itemAnalysis(s) {
  const ids = [...new Set(s.ans.flatMap(a => Object.keys(a)))];
  const tot = Object.fromEntries(ids.map(id => [id, s.ans.reduce((t, a, k) => t + (a[id] === s.key[k] ? 1 : 0), 0)]));
  const sorted = ids.slice().sort((a, b) => tot[b] - tot[a]), g = Math.max(1, Math.round(ids.length * 0.27)), top = sorted.slice(0, g), bot = sorted.slice(-g);
  return s.key.split('').map((key, k) => {
    const st = qStats(s, k), a = s.ans[k] || {}, pc = grp => grp.length ? grp.filter(id => a[id] === key).length / grp.length : 0;
    const D = ids.length >= 6 && st.n ? pc(top) - pc(bot) : null, p = st.p, notes = [];
    if (st.n) { if (p >= 0.9) notes.push('Câu rất dễ'); else if (p < 0.2) notes.push('Câu rất khó'); }
    if (D !== null && st.n >= 6) { if (D < 0) notes.push('Độ phân biệt ÂM – học sinh giỏi làm sai nhiều hơn: kiểm tra lại đáp án'); else if (D < 0.2) notes.push('Độ phân biệt thấp – nên chỉnh sửa'); else if (D >= 0.4) notes.push('Phân biệt tốt'); }
    st.flags.forEach(f => notes.push(f.replace(/^\S+\s/, '').replace(/\.$/, '')));
    return { k, key, n: st.n, p, D, pct: 'ABCD'.split('').map(st.pct), notes, keep: !(D !== null && D < 0.2) && !st.flags.some(f => f.startsWith('⚠️')) };
  });
}
function analysisModal(s) {
  const A = itemAnalysis(s), f2 = v => v === null ? '–' : vn2(r2(v));
  modal('ianal', '📈 Phân tích chất lượng câu hỏi – ' + esc(s.title), `<p class="note"><b>Độ khó p</b> = tỉ lệ học sinh làm đúng (0,3 – 0,8 là phù hợp). <b>Độ phân biệt D</b> = tỉ lệ đúng của nhóm 27% điểm cao trừ nhóm 27% điểm thấp (D ≥ 0,4 tốt; 0,2 – 0,4 chấp nhận; &lt; 0,2 nên sửa; âm: xem lại đáp án). Phương án nhiễu có &lt; 5% học sinh chọn là nhiễu chưa hiệu quả.</p>
    <div class="adm-wrap"><table class="adm-table"><thead><tr><th>Câu</th><th>Đáp án</th><th>Số HS</th><th>A</th><th>B</th><th>C</th><th>D</th><th>Độ khó p</th><th>Độ phân biệt D</th><th>Nhận xét</th><th>Đề nghị</th></tr></thead><tbody>${A.map(r => `<tr><td>${r.k + 1}</td><td><b>${r.key}</b></td><td>${r.n}</td>${r.pct.map((v, i) => `<td class="${'ABCD'[i] === r.key ? 'rv-ok' : v < 5 && r.n >= 8 ? 'dim' : ''}">${v}%</td>`).join('')}<td>${f2(r.n ? r.p : null)}</td><td>${f2(r.D)}</td><td class="l">${esc(r.notes.join('; '))}</td><td>${r.n ? (r.keep ? '✔ Giữ' : '✎ Sửa/loại') : ''}</td></tr>`).join('')}</tbody></table></div>`,
    `<button class="btn" id="iaX">⬇ Excel</button><button class="btn main" onclick="closeModal('ianal')">Đóng</button>`);
  $('#iaX').onclick = () => download(buildXlsx({ name: 'PhanTich', title: 'PHÂN TÍCH CÂU HỎI – ' + s.title, sub: ['Đáp án: ' + s.key], head: ['Câu', 'Đáp án', 'Số HS trả lời', '% A', '% B', '% C', '% D', 'Độ khó p', 'Độ phân biệt D', 'Nhận xét', 'Đề nghị'], widths: [6, 8, 10, 7, 7, 7, 7, 10, 12, 60, 12], rows: A.map(r => [r.k + 1, r.key, r.n, ...r.pct, r.n ? r2(r.p) : '', r.D === null ? '' : r2(r.D), r.notes.join('; '), r.n ? (r.keep ? 'Giữ' : 'Sửa/loại') : '']) }), 'PhanTichCauHoi_' + slugId(s.title) + '.xlsx');
}
/* ---------- THẺ "LỚP HỌC TƯƠNG TÁC" trong quản trị thành phố ---------- */
async function cLive(box, ctx) {
  const base = pubBase(), appUrl = base ? base.replace(/index\.html$/, '').replace(/\/?$/, '/') + 'index.html?app=gv' : '';
  box.innerHTML = `<div class="livehead"><div><p><b>App "Chấm thẻ" cho điện thoại giáo viên.</b> Mở link hoặc quét mã QR bằng điện thoại → <b>Cài đặt / Thêm vào Màn hình chính</b>. App đăng nhập bằng tài khoản giáo viên, quét thẻ A–B–C–D và gửi kết quả ngay lên máy chiếu (máy tính) này.</p>${appUrl ? `<input class="inp" readonly value="${esc(appUrl)}">` : '<p class="rv-no">Chưa có địa chỉ web – nhập ở thẻ 🔗 Phát đề hoặc 🛠 Kết nối.</p>'}</div>${appUrl ? `<div class="qrwrap sm">${QR.svg(appUrl, 150)}</div>` : ''}</div>
    <div id="lvCard"></div><fieldset class="fs"><legend>Các phiên chấm của trường</legend><div class="row"><button class="btn" id="lvR">↻ Tải lại</button></div><div id="lvList"><p class="note">⏳</p></div></fieldset>`;
  // dùng lại giao diện in thẻ + tạo phiên (cards.js)
  const R = await cardRosterFor({ school: CITY.isSuper() ? CADM.sch : CITY.school() });
  $('#lvCard').innerHTML = cardAdminHTML(); cardAdminBind();
  const E = await CITY.exams(CITY.isSuper() ? (CADM.sch === 'ALL' ? null : CADM.sch) : CITY.school()).catch(() => []);
  $('#kTopic').insertAdjacentHTML('afterbegin', E.map(e => `<option value="EX_${e._id}">📚 ${esc(e.title)}</option>`).join(''));
  $('#kCur').closest('fieldset').hidden = true;
  $('#kNew').onclick = async () => {
    try {
      const src = $('#kSrc').value, topic = $('#kTopic').value;
      if (src === 'bank' && /^EX_/.test(topic) && !BANKS[topic]) { const e = E.find(x => 'EX_' + x._id === topic); installExam(e, await CITY.examBank(e._id)); }
      const s = newSession({ title: $('#kTitle').value.trim(), src, topic, nq: clamp(+$('#kN').value || 10, 1, 40), key: $('#kKey').value, lop: $('#kSLop').value });
      await LIVE.create(s); toast('✔ Đã tạo phiên – điện thoại giáo viên sẽ thấy phiên này'); drawList();
    } catch (e) { toast('✘ ' + e.message); }
  };
  async function drawList() {
    let L = []; try { L = await LIVE.list(); } catch (e) { $('#lvList').innerHTML = `<p class="rv-no">✘ ${esc(e.message)}</p>`; return; }
    $('#lvList').innerHTML = L.length ? `<div class="adm-wrap"><table class="adm-table"><thead><tr><th>Phiên</th><th>Lớp</th><th>Số câu</th><th>Đã quét</th><th>Tạo lúc</th><th></th></tr></thead><tbody>${L.map(s => `<tr><td class="l"><b>${esc(s.title)}</b></td><td>${s.lop === 'ALL' ? 'Tất cả' : esc(s.lop)}</td><td>${s.key.length}</td><td>${s.ans.filter(a => Object.keys(a).length).length} câu</td><td>${fmtStamp(s.created)}</td>
      <td class="nowrap">${s.qs ? `<button class="btn main sm" data-p="${s.id}">🖥 Trình chiếu</button>` : `<button class="btn main sm" data-p="${s.id}">📊 Theo dõi</button>`}<button class="btn sm" data-a="${s.id}">📈 Phân tích</button><button class="btn sm" data-r="${s.id}">🏁 Điểm</button><button class="btn ghost sm" data-d="${s.id}">🗑</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="note">Chưa có phiên nào.</p>';
    const get = async id => { const s = await LIVE.pull(id); await cardRosterFor(s); if (s.topic && /^EX_/.test(s.topic) && !BANKS[s.topic]) { const e = E.find(x => 'EX_' + x._id === s.topic); if (e) installExam(e, await CITY.examBank(e._id)); } return s; };
    $$('#lvList [data-p]').forEach(b => b.onclick = async () => { const s = await get(b.dataset.p); closeModal('admin'); liveProjector(s); });
    $$('#lvList [data-a]').forEach(b => b.onclick = async () => analysisModal(await get(b.dataset.a)));
    $$('#lvList [data-r]').forEach(b => b.onclick = async () => cardResults(await get(b.dataset.r)));
    $$('#lvList [data-d]').forEach(b => b.onclick = async () => { if (!await confirmBox('Xoá phiên?', 'Dữ liệu quét của phiên sẽ mất (kết quả đã lưu vẫn còn).', 'Xoá')) return; try { await CITY.del('live/' + b.dataset.d); drawList(); } catch (e) { toast('✘ ' + e.message); } });
  }
  $('#lvR').onclick = drawList; drawList();
}
/* ---------- MÁY CHIẾU: hiện câu hỏi + thống kê cập nhật liên tục ---------- */
let PJ = null;
function liveProjector(s) {
  clearInterval(PJ && PJ.t); PJ = { s, show: false, key: false };
  const total = () => sesStudents(s).length;
  const draw = () => {
    const k = s.cur || 0, x = s.qs && s.qs[k], it = x && item(x);
    const q = it ? `<p class="pj-q">${texify(tr(it.q))}</p>${IMG(it.img)}<div class="pj-os">${x.perm.map((oi, j) => `<div class="pj-o ${PJ.key && 'ABCD'[j] === s.key[k] ? 'right' : ''}"><b>${'ABCD'[j]}</b><span>${texify(tr(it.o[oi]))}</span></div>`).join('')}</div>` : `<p class="pj-q">Câu ${k + 1} (đề giấy)</p>`;
    const ov = modal('proj', `🖥 ${esc(s.title)} – Câu ${k + 1}/${s.key.length}`, `<div class="pj ${PJ.show ? 'withstats' : ''}"><div>${q}<p class="pj-hint">🪪 Giơ thẻ: xoay chữ cái em chọn lên <b>phía trên</b>.</p>${PJ.key ? `<div class="pj-key">✔ Đáp án đúng: <b>${s.key[k]}</b></div>` : ''}</div>${PJ.show ? `<div class="pj-st">${statsHTML(s, k, total())}</div>` : `<div class="pj-live">👥 Đã nhận <b>${Object.keys(s.ans[k] || {}).length}</b>${total() ? '/' + total() : ''} thẻ</div>`}</div>`,
      `<button class="btn ghost" id="pjPrev" ${k ? '' : 'disabled'}>◀</button><button class="btn" id="pjSt">📊 ${PJ.show ? 'Ẩn' : 'Hiện'} thống kê</button><button class="btn" id="pjK">👁 ${PJ.key ? 'Ẩn' : 'Hiện'} đáp án</button><button class="btn" id="pjA">📈 Phân tích</button><button class="btn" id="pjR">🏁 Điểm</button><button class="btn main" id="pjNext" ${k < s.key.length - 1 ? '' : 'disabled'}>▶</button>`);
    ov.classList.add('projector');
    const go = d => { s.cur = clamp(k + d, 0, s.key.length - 1); PJ.key = false; LIVE.push(s, 'cur'); PJ.lastLocal = Date.now(); draw(); };
    $('#pjPrev').onclick = () => go(-1); $('#pjNext').onclick = () => go(1);
    $('#pjSt').onclick = () => { PJ.show = !PJ.show; draw(); }; $('#pjK').onclick = () => { PJ.key = !PJ.key; draw(); };
    $('#pjA').onclick = () => analysisModal(s); $('#pjR').onclick = () => cardResults(s);
    ov.querySelector('.x').onclick = () => { clearInterval(PJ.t); PJ = null; closeModal('proj'); };
  };
  draw();
  if (s.cloud) PJ.t = setInterval(async () => {
    if (!PJ || !$('#proj.show')) { clearInterval(PJ && PJ.t); return; }
    try { const r = await LIVE.pull(s.id); if (!r) return; const curChanged = r.cur !== s.cur && Date.now() - (PJ.lastLocal || 0) > 3000, ansChanged = JSON.stringify(r.ans) !== JSON.stringify(s.ans);
      if (curChanged) { s.cur = r.cur; PJ.key = false; } if (ansChanged) s.ans = r.ans; if ((curChanged || ansChanged) && !document.querySelector('#ianal.show,#cres.show')) draw(); } catch (_) {}
  }, 1500);
}
/* ---------- APP GIÁO VIÊN (PWA) – mở bằng ?app=gv ---------- */
let BIP = null; window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); BIP = e; const b = document.getElementById('gvInst'); if (b) b.hidden = false; });
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
async function teacherApp() {
  document.body.classList.add('gvapp'); const H = $('#home'); $('#labView').hidden = true; H.hidden = false;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const inst = isStandalone() ? '' : `<div class="card instbox"><b>📲 Cài app "Chấm thẻ KHTN" lên điện thoại</b><p>${ios ? 'Trên iPhone/iPad: mở trang này bằng <b>Safari</b> → bấm nút <b>Chia sẻ</b> (ô vuông có mũi tên) → <b>Thêm vào MH chính</b>.' : 'Trên Android: bấm nút bên dưới, hoặc menu <b>⋮</b> của Chrome → <b>Cài đặt ứng dụng</b> / <b>Thêm vào màn hình chính</b>.'}</p><button class="btn main" id="gvInst" ${BIP ? '' : 'hidden'}>📲 Cài đặt ngay</button></div>`;
  H.innerHTML = `<div class="gvhome">${inst}<div class="card"><h2>🪪 Chấm thẻ trên lớp</h2><div id="gvBody"><p class="note">⏳</p></div></div></div>`;
  if ($('#gvInst')) $('#gvInst').onclick = async () => { if (!BIP) return; BIP.prompt(); await BIP.userChoice.catch(() => {}); BIP = null; teacherApp(); };
  const body = $('#gvBody');
  if (!CITY.on()) {
    const s = store.get(LS_CSES, null);
    body.innerHTML = `<p class="note">Phần mềm đang ở chế độ máy đơn (chưa kết nối Firebase) nên điện thoại không nhận được phiên từ máy tính. Có thể tạo phiên và quét ngay trên điện thoại này.</p>${s ? `<p>Phiên hiện tại: <b>${esc(s.title)}</b> (${s.key.length} câu)</p><div class="row"><button class="btn warm" id="gvScanL">📷 Quét thẻ</button><button class="btn" id="gvResL">🏁 Điểm</button><button class="btn" id="gvAnL">📈 Phân tích</button></div>` : ''}<div class="row"><button class="btn main" id="gvAdm">⚙️ Tạo phiên (quản trị)</button></div>`;
    if (s) { $('#gvScanL').onclick = () => openScanner(s); $('#gvResL').onclick = () => cardResults(s); $('#gvAnL').onclick = () => analysisModal(s); }
    $('#gvAdm').onclick = () => openAdmin(); return;
  }
  CITY.load();
  if (!CITY.U || sessionStorage.getItem('PDLA_city_ok') !== CITY.U.uid) {
    try { if (CITY.U) { await CITY.token(); await CITY.profile(); if (CITY.isSuper() || (CITY.PROF && CITY.PROF.approved && !CITY.PROF.mustChange)) sessionStorage.setItem('PDLA_city_ok', CITY.U.uid); } } catch (_) {}
  }
  if (!CITY.U || sessionStorage.getItem('PDLA_city_ok') !== CITY.U.uid) { body.innerHTML = `<p>Đăng nhập bằng tài khoản giáo viên để nhận các phiên chấm của trường.</p><button class="btn main" id="gvIn">🔐 Đăng nhập</button>`; $('#gvIn').onclick = async () => { if (await cityLogin()) teacherApp(); }; return; }
  await CITY.schools().catch(() => []);
  body.innerHTML = `<p class="note">👤 ${esc((CITY.PROF && CITY.PROF.name) || CITY.U.email)} · ${esc(CITY.schoolName(CITY.school()))} <button class="btn ghost sm" id="gvOut">Đăng xuất</button></p><div class="row"><button class="btn" id="gvRf">↻ Làm mới</button><button class="btn main" id="gvNew">➕ Tạo phiên</button></div><div id="gvList"><p class="note">⏳</p></div>`;
  $('#gvOut').onclick = () => { CITY.logout(); teacherApp(); };
  $('#gvRf').onclick = () => teacherApp();
  $('#gvNew').onclick = () => openCityAdmin('live');
  let L = []; try { L = await LIVE.list(); } catch (e) { $('#gvList').innerHTML = `<p class="rv-no">✘ ${esc(e.message)}</p>`; return; }
  $('#gvList').innerHTML = L.length ? L.map(s => `<div class="gvses"><div><b>${esc(s.title)}</b><small>${s.key.length} câu · ${s.lop === 'ALL' ? 'tất cả lớp' : 'lớp ' + esc(s.lop)} · ${fmtStamp(s.created)}</small></div><div class="row"><button class="btn warm" data-s="${s.id}">📷 Quét</button><button class="btn sm" data-a="${s.id}">📈</button><button class="btn sm" data-r="${s.id}">🏁</button></div></div>`).join('') : '<p class="note">Chưa có phiên nào. Bấm "Tạo phiên" (hoặc tạo trên máy tính ở 🔐 Quản trị → 🪪 Lớp học tương tác).</p>';
  const get = async id => { const s = await LIVE.pull(id); await cardRosterFor(s); return s; };
  $$('#gvList [data-s]').forEach(b => b.onclick = async () => openScanner(await get(b.dataset.s)));
  $$('#gvList [data-a]').forEach(b => b.onclick = async () => analysisModal(await get(b.dataset.a)));
  $$('#gvList [data-r]').forEach(b => b.onclick = async () => cardResults(await get(b.dataset.r)));
}

