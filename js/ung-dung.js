/* Giao diện học sinh: trang chủ, làm bài, chống gian lận, quản trị, khởi động */
/* ================== HỌC SINH: CHỌN TRƯỜNG → TÌM TÊN → CHỌN ĐỀ (chế độ thành phố) ================== */
async function cityStart(mode, topic) {
  const prog = store.get(LS_PROG, null);
  if (prog && prog.mode === mode && prog.mode === 'test' && prog.awayAt) { EX = prog; resumeExam(); return; }
  if (prog && prog.mode === mode && await confirmBox('↻', ui('resume', { n: esc(prog.info.name) }), ui('ok'))) { EX = prog; resumeExam(); return; }
  if (prog && prog.mode === mode) localStorage.removeItem(LS_PROG);
  const st = store.get('PDLA_city_student', {}); // nhớ trường đã chọn trên máy này
  let preset = null;
  if (topic && /^EX_/.test(topic)) { preset = await CITY.get('exams/' + topic.slice(3)).catch(() => null); }
  const body = `<div class="form-grid"><label>🏫 Trường của em<select id="zSch"><option value="">⏳ Đang tải danh sách trường…</option></select></label><label>${ui('lang')}<select id="sLang" class="langsel"><option value="vi">Tiếng Việt</option><option value="en">English</option><option value="fr">Français</option></select></label></div>
    <div id="zWho" hidden><div class="ac"><label class="lblb">${ui('name')}<input id="sName" autocomplete="off" placeholder="Gõ họ và tên đệm, ví dụ: Nguyễn Văn"></label><div class="sugg" id="sSugg"></div></div>
      <div class="form-grid"><label>${ui('sbd')}<input id="sSbd" autocomplete="off"></label><label>${ui('lop')}<input id="sLop" autocomplete="off"></label></div><div class="form-grid one" id="zTrL" hidden><label>${ui('truong')}<input id="sTruong" autocomplete="off"></label></div><p class="note" id="sNote"></p></div>
    <div id="zExam" hidden><h3 class="zh">📚 Chọn đề</h3><input class="inp zq" type="search" id="zQ" autocomplete="off" placeholder="🔎 Tìm đề: gõ vài chữ của tên đề, môn, lớp, giáo viên…"><div class="row zf" id="zFil"></div><div id="zList" class="zlist"></div></div>
    ${mode === 'test' ? `<div class="rules"><h3>📜 ${ui('rulesTitle')}</h3><div id="zRules">${ui('rules', { g: SET.graceSec, m: SET.testMinutes })}</div><p class="dnd">${ui('dndHow')} <button class="btn ghost sm" id="zLock">📘 Cách khoá máy khi làm bài</button></p><label class="chk strong"><input type="checkbox" id="sAgree"> ${ui('dndCheck')}</label></div>` : ''}
    <div class="fb" id="sFb"></div>`;
  modal('startBox', (mode === 'test' ? '🧪 ' + ui('test') : '📝 ' + ui('practice')), body, `<button class="btn ghost" onclick="closeModal('startBox')">${ui('cancel')}</button><button class="btn main" id="sGo">${ui('start')} ▶</button>`, true);
  $('#sLang').value = LANG; $('#sLang').onchange = e => setLang(e.target.value);
  if ($('#zLock')) $('#zLock').onclick = () => lockGuide();
  let S = []; try { S = await CITY.schools(); } catch (e) { feedback($('#sFb'), 'bad', '✘ Không tải được danh sách trường: ' + esc(e.message)); }
  $('#zSch').innerHTML = `<option value="">– Chọn trường (${S.length}) –</option>` + S.map(s => `<option value="${esc(s._id)}">${esc(s.name)}</option>`).join('') + `<option value="${TSTD}">🙋 Thí sinh tự do</option>`;
  let roster = [], chosen = null, exams = [], pick = null;
  const fill = s => { chosen = s; $('#sName').value = s.name; $('#sSbd').value = s.sbd; $('#sLop').value = s.lop; $('#sSugg').innerHTML = ''; renderExams(); };
  const lock = on => ['#sSbd', '#sLop'].forEach(id => { $(id).readOnly = on; $(id).classList.toggle('ro', on); });
  async function onSchool() {
    const sid = $('#zSch').value; chosen = null; ['#sName', '#sSbd', '#sLop'].forEach(i => $(i).value = ''); $('#zWho').hidden = !sid; $('#zExam').hidden = !sid; if (!sid) return;
    store.set('PDLA_city_student', { sid });
    const free = sid === TSTD; $('#zTrL').hidden = !free; lock(!free);
    if (free) { roster = []; $('#sNote').textContent = 'Thí sinh tự do: nhập đầy đủ họ tên, số báo danh (nếu không có ghi 0), lớp, trường.'; }
    else { $('#sNote').textContent = '⏳ Đang tải danh sách học sinh…'; roster = await CITY.roster(sid).catch(() => []);
      if (!roster.length) { lock(false); $('#sNote').textContent = 'Trường chưa có danh sách học sinh – em nhập họ tên, số báo danh, lớp.'; } else $('#sNote').textContent = `Gõ họ và tên đệm rồi chọn đúng tên em trong danh sách (${roster.length} học sinh).`; }
    exams = await CITY.exams(free ? null : sid).catch(() => []); exams = exams.filter(e => e.open !== false);
    renderExams();
  }
  $('#zSch').onchange = onSchool;
  $('#zQ').oninput = () => locDanhSach($('#zQ'), $$('#zList .zex'));
  $('#sName').oninput = () => {
    chosen = null; if (!roster.length) return; ['#sSbd', '#sLop'].forEach(i => $(i).value = '');
    const q = norm($('#sName').value); if (q.length < 2) { $('#sSugg').innerHTML = ''; return; }
    const hits = roster.map(s => ({ s, k: diemKhop(s.name + ' ' + (s.lop || ''), $('#sName').value) })).filter(x => x.k >= 0).sort((a, b) => b.k - a.k).map(x => x.s).slice(0, 15);
    $('#sSugg').innerHTML = hits.length ? hits.map(s => `<div data-i="${roster.indexOf(s)}"><b>${esc(s.name)}</b><small>${ui('lop')} ${esc(s.lop)} · ${ui('sbd')} ${esc(s.sbd)}</small></div>`).join('') : `<p class="warn">${ui('notFound')}</p>`;
    $$('#sSugg div').forEach(d => d.onclick = () => fill(roster[+d.dataset.i]));
  };
  const F = { sch: 'ALL', grade: 'ALL', subj: 'ALL', date: 'ALL', gv: 'ALL', mine: true };
  function renderExams() {
    const sid = $('#zSch').value, free = sid === TSTD, lop = $('#sLop').value.trim(), grade = (lop.match(/\d/) || [''])[0];
    const uniq = (k, a) => [...new Set(a.map(e => e[k]).filter(Boolean))].sort((x, y) => String(x).localeCompare(y, 'vi', { numeric: true }));
    const sel = (k, label, vals, name = v => v) => `<select class="sel" data-f="${k}"><option value="ALL">${label}</option>${vals.map(v => `<option value="${esc(v)}" ${F[k] === v ? 'selected' : ''}>${esc(name(v))}</option>`).join('')}</select>`;
    $('#zFil').innerHTML = (free ? sel('sch', 'Mọi trường', uniq('school', exams), v => CITY.schoolName(v, S)) : '') + sel('grade', 'Mọi khối', uniq('grade', exams), v => 'Khối ' + v) + sel('subj', 'Mọi môn', uniq('subject', exams)) + sel('date', 'Mọi ngày', uniq('date', exams).reverse(), v => v.split('-').reverse().join('/')) + sel('gv', 'Mọi giáo viên', uniq('teacher', exams)) +
      (!free && lop ? `<label class="chk"><input type="checkbox" id="zMine" ${F.mine ? 'checked' : ''}> Chỉ đề của lớp ${esc(lop)}</label>` : '');
    $$('#zFil [data-f]').forEach(x => x.onchange = () => { F[x.dataset.f] = x.value; renderExams(); }); if ($('#zMine')) $('#zMine').onchange = e => { F.mine = e.target.checked; renderExams(); };
    const fit = exams.filter(e => (F.sch === 'ALL' || e.school === F.sch) && (F.grade === 'ALL' || e.grade === F.grade) && (F.subj === 'ALL' || e.subject === F.subj) && (F.date === 'ALL' || e.date === F.date) && (F.gv === 'ALL' || e.teacher === F.gv)
      && (free || !lop || !F.mine || ((!e.grade || !grade || e.grade === grade) && (!e.classes || e.classes.split(/[,;]\s*/).map(norm).includes(norm(lop))))));
    const app = SET.source !== 'gv' ? ALLT().map(t => ({ id: t.id, name: tr(t.name) })) : [];
    if (preset && !pick) pick = 'EX_' + preset._id;
    if (!pick) pick = fit[0] ? 'EX_' + fit[0]._id : app[0] && app[0].id;
    $('#zList').innerHTML = (fit.length ? `<p class="zg">Đề của ${free ? 'các trường' : esc(CITY.schoolName(sid, S))} (${fit.length})</p>` + fit.map(e => `<label class="zex ${pick === 'EX_' + e._id ? 'on' : ''}"><input type="radio" name="zP" value="EX_${e._id}" ${pick === 'EX_' + e._id ? 'checked' : ''}><span><b>${esc(e.title)}</b><small>${esc(e.subject || '')} · Khối ${esc(e.grade || '')}${e.classes ? ' (' + esc(e.classes) + ')' : ''} · ${esc((e.date || '').split('-').reverse().join('/'))} · GV ${esc(e.teacher || '')}${free ? ' · ' + esc(CITY.schoolName(e.school, S)) : ''} · ${e.minutes}′ · ${e.nq} câu ${enLabel(e.en)}</small></span></label>`).join('') : `<p class="note">Chưa có đề nào phù hợp bộ lọc.</p>`) +
      (app.length ? `<p class="zg">Đề có sẵn của phần mềm – KHTN 6, Chương I – III</p>` + app.map(t => `<label class="zex ${pick === t.id ? 'on' : ''}"><input type="radio" name="zP" value="${t.id}" ${pick === t.id ? 'checked' : ''}><span><b>${esc(t.name)}</b><small>${SET.en && SET.en.mode !== 'none' ? enLabel(SET.en) : ''}</small></span></label>`).join('') : '');
    $$('#zList input').forEach(r => r.onchange = () => { pick = r.value; renderExams(); });
    if ($('#zQ') && $('#zQ').value) locDanhSach($('#zQ'), $$('#zList .zex'));
    const e = /^EX_/.test(pick || '') && exams.find(x => 'EX_' + x._id === pick);
    if ($('#zRules')) $('#zRules').innerHTML = ui('rules', { g: SET.graceSec, m: e ? e.minutes : SET.testMinutes }) + (e && e.en && e.en.mode !== 'none' ? `<p>🇬🇧 Đề có phần <b>tiếng Anh</b> (${enLabel(e.en).replace('🇬🇧 ', '')}): những câu này em phải đọc và làm bằng tiếng Anh.</p>` : '');
  }
  if (mode === 'test') { const sync = () => { $('#sGo').disabled = !$('#sAgree').checked; }; $('#sAgree').onchange = sync; sync(); }
  // gợi ý trường: đề được chọn từ link → trường của đề; nếu không → trường đã chọn lần trước
  if (preset) { $('#zSch').value = st.sid && (st.sid === preset.school || st.sid === TSTD) ? st.sid : preset.school; } else if (st.sid) $('#zSch').value = st.sid;
  if ($('#zSch').value) await onSchool();
  $('#sGo').onclick = async () => {
    const sid = $('#zSch').value, free = sid === TSTD;
    if (!sid) return feedback($('#sFb'), 'bad', 'Em hãy chọn trường (hoặc Thí sinh tự do).');
    const info = { name: $('#sName').value.trim().replace(/\s+/g, ' '), sbd: $('#sSbd').value.trim(), lop: $('#sLop').value.trim(), truong: free ? $('#sTruong').value.trim() : CITY.schoolName(sid, S), schoolId: free ? TSTD : sid, free };
    if (!free && roster.length && !chosen) return feedback($('#sFb'), 'bad', ui('pickFromList'));
    if (!info.name || !info.sbd || !info.lop || !info.truong) return feedback($('#sFb'), 'bad', ui('fillAll'));
    if (mode === 'test' && !$('#sAgree').checked) return feedback($('#sFb'), 'bad', ui('mustAgree'));
    if (!pick) return feedback($('#sFb'), 'bad', 'Em hãy chọn một đề.');
    let cfg = null;
    if (/^EX_/.test(pick)) {
      const e = exams.find(x => 'EX_' + x._id === pick) || preset; feedback($('#sFb'), 'info', '⏳ Đang tải đề…');
      try { installExam(e, await CITY.examBank(e._id)); } catch (er) { return feedback($('#sFb'), 'bad', '✘ ' + esc(er.message)); }
      cfg = { minutes: e.minutes, show: !!e.show, en: e.en || null, need: e.need || [12, 5, 6], examId: e._id, examSchool: e.school, examOwner: e.ownerUid || '' };
    }
    closeModal('startBox'); startExam(mode, pick, info, cfg);
  };
}
/* ================== PHẦN TIẾNG ANH TRONG ĐỀ ================== */
const PTS = { mc: 0.25, tf: 0.5, sa: 0.25 };
/* đánh dấu các câu phải làm bằng tiếng Anh: tổng điểm (thang 10) ít nhất bằng mức khai báo, hoặc đủ số câu */
function markEnglish(items, en, custom) {
  items.forEach(x => delete x.en);
  if (!en || !en.mode || en.mode === 'none' || !en.value) return 0;
  const max = items.reduce((s, x) => s + PTS[x.p], 0) || 1, f = 10 / max;
  const ok = items.map((x, k) => ({ x, k })).filter(o => !custom || item(o.x).en);
  if (!ok.length) return 0;
  let chosen = [];
  if (en.mode === 'count') { chosen = ['mc', 'sa', 'tf'].flatMap(p => pick(ok.filter(o => o.x.p === p), ok.length)).slice(0, en.value); }
  else {
    const one = ok.filter(o => o.x.p !== 'tf'), two = ok.filter(o => o.x.p === 'tf'), u = 0.25 * f, need = en.value - 1e-9; let best = null;
    for (let b = 0; b <= two.length; b++) { const a = Math.max(0, Math.ceil((need - 2 * u * b) / u - 1e-9)); if (a > one.length) continue; const tot = (a + 2 * b) * u; if (tot + 1e-9 < need) continue; if (!best || tot < best.tot - 1e-9 || (Math.abs(tot - best.tot) < 1e-9 && b < best.b)) best = { a, b, tot }; }
    if (!best) chosen = ok; else { const mcFirst = one.filter(o => o.x.p === 'mc').concat(one.filter(o => o.x.p === 'sa')); chosen = pick(mcFirst.slice(0, Math.max(best.a, 0) + 3), best.a).concat(pick(two, best.b)); }
  }
  chosen.forEach(o => o.x.en = 1);
  return r2(chosen.reduce((s, o) => s + PTS[o.x.p], 0) * f);
}
/* ================== HƯỚNG DẪN KHOÁ MÁY KHI LÀM BÀI ================== */
function lockGuide() {
  const ua = navigator.userAgent, os = /iphone|ipad|ipod/i.test(ua) || (/Macintosh/.test(ua) && 'ontouchend' in document) ? 'ios' : /android/i.test(ua) ? 'android' : /windows/i.test(ua) ? 'win' : /mac/i.test(ua) ? 'mac' : 'other';
  const G = {
    ios: ['📱 iPhone / iPad – Truy cập được hướng dẫn (Guided Access)', '<ol><li><b>Cài đặt → Trợ năng → Truy cập được hướng dẫn</b> → bật; đặt mật mã (thầy cô giữ).</li><li>Mở bài thi, <b>bấm nhanh 3 lần nút sườn</b> (hoặc nút Home) → <b>Bắt đầu</b>.</li><li>Trong lúc khoá, máy không chuyển được sang ứng dụng khác và <b>không hiện thông báo</b> (Zalo, Messenger…).</li><li>Làm xong: bấm 3 lần nút sườn → nhập mật mã → Kết thúc.</li><li>Bật thêm <b>Trung tâm điều khiển → Tập trung → Không làm phiền</b>.</li></ol>'],
    android: ['📱 Android – Ghim ứng dụng (Ghim màn hình)', '<ol><li><b>Cài đặt → Bảo mật (hoặc Bảo mật & quyền riêng tư) → Cài đặt khác → Ghim ứng dụng/Ghim cửa sổ</b> → bật, chọn "Yêu cầu mã PIN khi bỏ ghim".</li><li>Mở bài thi trong Chrome → bấm nút <b>Đa nhiệm</b> (ô vuông/3 gạch) → bấm biểu tượng Chrome → <b>Ghim</b>.</li><li>Kéo thanh thông báo xuống → bật <b>Không làm phiền</b> để chặn tin nhắn Zalo, Messenger, YouTube…</li><li>Làm xong: giữ nút Quay lại + Đa nhiệm → nhập PIN để bỏ ghim.</li></ol>'],
    win: ['💻 Máy tính Windows', '<ol><li>Bấm <b>Windows + A</b> (hoặc biểu tượng chuông) → bật <b>Không làm phiền / Hỗ trợ tập trung</b>.</li><li>Tắt Zalo, Messenger, phần mềm diệt virus hiện cửa sổ quảng cáo… trước khi thi; thoát bộ gõ có cửa sổ thông báo (để chế độ gõ tiếng Việt bình thường vẫn được).</li><li>Làm bài ở chế độ <b>toàn màn hình</b> (phần mềm tự bật). Phòng máy của trường có thể cài chế độ thi (kiosk) để khoá hẳn máy.</li></ol>'],
    mac: ['💻 Máy Mac', '<ol><li>Trung tâm điều khiển → <b>Tập trung → Không làm phiền</b>.</li><li>Thoát các ứng dụng nhắn tin; làm bài ở chế độ toàn màn hình.</li></ol>'],
    other: ['Thiết bị khác', '<p>Bật chế độ Không làm phiền và tắt các ứng dụng nhắn tin trước khi làm bài.</p>']
  };
  const all = ['ios', 'android', 'win', 'mac'].filter(k => k !== os).map(k => `<details><summary>${G[k][0]}</summary>${G[k][1]}</details>`).join('');
  modal('lockG', '🔒 Khoá máy trong lúc làm bài', `<p class="note">Trang web không thể tự chặn thông báo của Zalo, Messenger, diệt virus… (do hệ điều hành quản lí). Em hãy khoá máy theo hướng dẫn dưới đây; phần mềm vẫn <b>tự thu bài</b> nếu em rời khỏi màn hình làm bài.</p><h3>${G[os][0]} <small>(máy em đang dùng)</small></h3>${G[os][1]}${all}`, `<button class="btn main" onclick="closeModal('lockG')">Đã hiểu</button>`, true);
}

/* =====================================================================
   PHÒNG HỌC ĐA NĂNG KHTN 6 – ỨNG DỤNG CHÍNH
   Trang chủ · Phòng thí nghiệm · Luyện tập · Kiểm tra (chống gian lận)
   Lưu trữ: chỉ máy này / Google Sheets / Firebase · Đếm lượt truy cập · Quản trị
   © 2026 Trương Khôi Nguyên & Hồ Đức Thắng – Phê duyệt chuyên môn: ThS. Nguyễn Văn Cần
   ===================================================================== */
const LS_RES = 'PDLA_KHTN6_results', LS_ROSTER = 'PDLA_KHTN6_roster', LS_PW = 'PDLA_KHTN6_pw', LS_PROG = 'PDLA_KHTN6_progress2',
  LS_SET = 'PDLA_KHTN6_settings', LS_BK = 'PDLA_KHTN6_backend', LS_VIS = 'PDLA_KHTN6_visits', LS_LANG = 'PDLA_KHTN6_lang', LS_MUTE = 'PDLA_KHTN6_mute';
const EMBED = (() => { try { return JSON.parse(JSON.stringify(window.APP_CFG || {})); } catch (_) { return {}; } })();
const DEF_SET = { testMinutes: 45, practiceMinutes: 45, showAnswers: false, graceSec: 6, fullscreen: true, source: 'both' };
const VISIT_BASE = 2143; // số lượt truy cập ban đầu
const LS_GV = 'PDLA_KHTN6_gvbank';
let SET = Object.assign({}, DEF_SET, EMBED.settings || {}, store.get(LS_SET, {}));
const BK = () => Object.assign({ backend: 'local', sheetUrl: '', fb: { apiKey: '', projectId: '' } }, EMBED, store.get(LS_BK, {}));
const LETTERS = ['A', 'B', 'C', 'D'];
const TF_POINTS = [0, 0.0625, 0.125, 0.25, 0.5];
const shuffledIdx = n => { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (arr, n) => shuffledIdx(arr.length).slice(0, n).map(i => arr[i]);
const fmtDurL = s => { s = Math.round(s); return ui('dur', { m: Math.floor(s / 60), s: pad2(s % 60) }); };
const fmtStampL = iso => { const d = new Date(iso); const t = `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`, day = `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`; return LANG === 'vi' ? `${t} ngày ${day}` : `${t}, ${day}`; };
const num2 = x => r2(x).toFixed(2).replace('.', LANG === 'en' ? '.' : ',');
const r1 = x => Math.round((x + 1e-9) * 10) / 10;
const num1 = x => r1(x).toFixed(1).replace('.', LANG === 'en' ? '.' : ',');
const vn1 = x => r1(x).toFixed(1).replace('.', ',');
function setLang(l) {
  LANG = l; TEX_DEC = l === 'en' ? '.' : ','; store.set(LS_LANG, l); document.documentElement.lang = l;
  $$('.langsel').forEach(s => s.value = l); renderChrome();
}

/* ================== ÂM THANH "PING – PONG" (tổng hợp bằng Web Audio, không cần mạng) ================== */
let AUD = null, MUTE = store.get(LS_MUTE, false);
function ping() {
  if (MUTE) return;
  try {
    AUD = AUD || new (window.AudioContext || window.webkitAudioContext)();
    if (AUD.state === 'suspended') AUD.resume();
    [[1175, 0], [880, 0.075]].forEach(([f, d]) => {
      const o = AUD.createOscillator(), g = AUD.createGain(), t = AUD.currentTime + d;
      o.type = 'sine'; o.frequency.value = f; o.connect(g); g.connect(AUD.destination);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      o.start(t); o.stop(t + 0.1);
    });
  } catch (_) {}
}
/* Còi báo vi phạm "tít tít tít tít" – luôn phát kể cả khi đã tắt âm thanh bấm nút */
function alarm() {
  try {
    AUD = AUD || new (window.AudioContext || window.webkitAudioContext)(); if (AUD.state === 'suspended') AUD.resume();
    for (let i = 0; i < 4; i++) {
      const o = AUD.createOscillator(), g = AUD.createGain(), t = AUD.currentTime + i * 0.16;
      o.type = 'square'; o.frequency.value = i % 2 ? 1760 : 2093; o.connect(g); g.connect(AUD.destination);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.01); g.gain.setValueAtTime(0.5, t + 0.1); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      o.start(t); o.stop(t + 0.13);
    }
    if (navigator.vibrate) navigator.vibrate([150, 60, 150, 60, 150, 60, 150]);
  } catch (_) {}
}
let ALARM_LOOP = null;
const alarmStart = () => { alarmStop(); alarm(); ALARM_LOOP = setInterval(alarm, 800); };
const alarmStop = () => { clearInterval(ALARM_LOOP); ALARM_LOOP = null; };
document.addEventListener('click', e => { if (e.target.closest('button, .opt, label.chk, .sugg div, a.card')) ping(); }, true);

/* ================== MÁY CHỦ: Google Sheets hoặc Firebase (REST, không cần thư viện ngoài) ================== */
const NET = {
  kind() { const b = BK(); if (b.backend === 'firebase' && b.fb && b.fb.apiKey && b.fb.projectId) return 'firebase'; if (b.backend === 'sheets' && b.sheetUrl) return 'sheets'; return 'local'; },
  /* ---- Firebase ---- */
  fsBase() { return `https://firestore.googleapis.com/v1/projects/${BK().fb.projectId}/databases/(default)/documents`; },
  _anonP: null,
  anonToken() {
    const c = JSON.parse(sessionStorage.getItem('PDLA_fb_anon') || 'null');
    if (c && c.exp > Date.now()) return Promise.resolve(c.tok);
    if (!NET._anonP) NET._anonP = NET._anonSignUp().finally(() => { NET._anonP = null; });
    return NET._anonP;
  },
  async _anonSignUp() {
    const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${BK().fb.apiKey}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ returnSecureToken: true }) });
    const j = await r.json(); if (!j.idToken) throw new Error((j.error && j.error.message) || 'Anonymous sign-in failed');
    sessionStorage.setItem('PDLA_fb_anon', JSON.stringify({ tok: j.idToken, exp: Date.now() + 50 * 60000 })); return j.idToken;
  },
  async adminLogin(email, password) {
    const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${BK().fb.apiKey}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password, returnSecureToken: true }) });
    const j = await r.json(); if (!j.idToken) throw new Error((j.error && j.error.message) || 'Login failed');
    sessionStorage.setItem('PDLA_fb_admin', JSON.stringify({ tok: j.idToken, email, exp: Date.now() + 50 * 60000 })); return j.idToken;
  },
  adminToken() { const c = JSON.parse(sessionStorage.getItem('PDLA_fb_admin') || 'null'); return c && c.exp > Date.now() ? c.tok : null; },
  async fs(path, opt = {}, tok) {
    const h = { 'Content-Type': 'application/json' }; if (tok) h.Authorization = 'Bearer ' + tok;
    const r = await fetch(path, Object.assign({ headers: h }, opt)); const j = r.status === 204 ? {} : await r.json().catch(() => ({}));
    if (!r.ok) throw new Error((j.error && j.error.message) || ('HTTP ' + r.status)); return j;
  },
  /* ---- Google Sheets (Apps Script) ---- */
  async sheetGet(params) { const u = BK().sheetUrl; const q = new URLSearchParams(params).toString(); const r = await fetch(u + (u.includes('?') ? '&' : '?') + q); return r.json(); },
  async sheetPost(obj) { await fetch(BK().sheetUrl, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(obj) }); },
  /* ---- Thao tác chung ---- */
  async addResult(rec) {
    const k = NET.kind(); if (k === 'local') return 'none';
    try {
      if (k === 'sheets') { await NET.sheetPost({ action: 'add', rec }); return 'sent'; }
      const tok = await NET.anonToken();
      await NET.fs(`${NET.fsBase()}/results?documentId=${rec.id}`, { method: 'POST', body: JSON.stringify({ fields: { json: { stringValue: JSON.stringify(rec) }, topic: { stringValue: rec.topic }, mode: { stringValue: rec.mode }, score: { doubleValue: rec.score }, submitAt: { timestampValue: rec.submitAt }, school: { stringValue: rec.schoolId || 'TSTD' }, examSchool: { stringValue: rec.examSchool || 'APP' }, examOwner: { stringValue: rec.examOwner || '' } } }) }, tok);
      await NET.fs(`${NET.fsBase()}/board?documentId=${rec.id}`, { method: 'POST', body: JSON.stringify({ fields: { topic: { stringValue: rec.topic }, mode: { stringValue: rec.mode }, key: { stringValue: rec.key || '' }, score: { doubleValue: rec.score }, dur: { integerValue: String(rec.dur) }, lop: { stringValue: rec.lop }, truong: { stringValue: rec.truong } } }) }, tok).catch(() => {});
      return 'sent';
    } catch (e) { const q = store.get('PDLA_KHTN6_outbox', []); q.push(rec); store.set('PDLA_KHTN6_outbox', q); return 'fail'; }
  },
  async board(topic, mode) { // danh sách điểm (không có họ tên) để tính vị thứ
    const k = NET.kind();
    if (k === 'sheets') { const j = await NET.sheetGet({ action: 'board', topic, mode }); return j.ok ? j.rows : null; }
    if (k === 'firebase') {
      const tok = await NET.anonToken(), out = []; let page = '';
      do { const j = await NET.fs(`${NET.fsBase()}/board?pageSize=1000${page ? '&pageToken=' + page : ''}`, {}, tok); (j.documents || []).forEach(d => { const f = d.fields || {}; const v = n => f[n] ? (f[n].stringValue ?? +(f[n].doubleValue ?? f[n].integerValue)) : ''; if (v('topic') === topic && v('mode') === mode) out.push({ id: d.name.split('/').pop(), key: v('key'), score: +v('score'), dur: +v('dur'), lop: v('lop'), truong: v('truong') }); }); page = j.nextPageToken || ''; } while (page);
      return out;
    }
    return null;
  },
  async flushOutbox() { const q = store.get('PDLA_KHTN6_outbox', []); if (!q.length || NET.kind() === 'local') return; store.set('PDLA_KHTN6_outbox', []); for (const r of q) await NET.addResult(r); },
  async listResults() {
    const k = NET.kind();
    if (k === 'sheets') { const j = await NET.sheetGet({ action: 'list', key: store.get('PDLA_KHTN6_sheetKey', '') }); if (!j.ok) throw new Error(j.error); return j.rows; }
    if (k === 'firebase') {
      const tok = NET.adminToken(); if (!tok) throw new Error('Cần đăng nhập Firebase (thẻ Lưu trữ & máy chủ)');
      const out = []; let page = '';
      do { const j = await NET.fs(`${NET.fsBase()}/results?pageSize=300${page ? '&pageToken=' + page : ''}`, {}, tok); (j.documents || []).forEach(d => { try { const r = JSON.parse(d.fields.json.stringValue); r._doc = d.name; out.push(r); } catch (_) {} }); page = j.nextPageToken || ''; } while (page);
      return out;
    }
    return [];
  },
  async deleteResults(ids) {
    const k = NET.kind(); if (k === 'local') return;
    if (k === 'sheets') return NET.sheetPost({ action: 'delete', key: store.get('PDLA_KHTN6_sheetKey', ''), ids });
    const tok = NET.adminToken(); if (!tok) throw new Error('Cần đăng nhập Firebase');
    for (const id of ids) { await NET.fs(`${NET.fsBase()}/results/${id}`, { method: 'DELETE' }, tok).catch(() => {}); await NET.fs(`${NET.fsBase()}/board/${id}`, { method: 'DELETE' }, tok).catch(() => {}); }
  },
  async getShared(name) { // name: 'settings' | 'roster'
    const k = NET.kind();
    if (k === 'sheets') { const j = await NET.sheetGet({ action: name }); return j.ok ? j.data : null; }
    if (k === 'firebase') { if (name !== 'settings') return null; const tok = await NET.anonToken(); const j = await NET.fs(`${NET.fsBase()}/config/settings`, {}, tok).catch(() => null); return j && j.fields ? JSON.parse(j.fields.json.stringValue) : null; }
    return null;
  },
  async setShared(name, data) {
    const k = NET.kind();
    if (k === 'sheets') return NET.sheetPost({ action: 'set_' + name, key: store.get('PDLA_KHTN6_sheetKey', ''), data });
    if (k === 'firebase') { const tok = NET.adminToken(); if (!tok) throw new Error('Cần đăng nhập Firebase'); return NET.fs(`${NET.fsBase()}/shared/${name}`, { method: 'PATCH', body: JSON.stringify({ fields: { json: { stringValue: JSON.stringify(data) } } }) }, tok); }
  },
  async hit(count) { // tăng (nếu count) và đọc bộ đếm truy cập
    const k = NET.kind(), d = new Date(), day = `d${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}`;
    if (k === 'sheets') { const j = await NET.sheetGet({ action: count ? 'hit' : 'visits' }); return j.ok ? { total: j.total, today: j.today, server: true } : null; }
    if (k === 'firebase') {
      const tok = await NET.anonToken(), doc = `projects/${BK().fb.projectId}/databases/(default)/documents/stats/visits`;
      if (count) await NET.fs(`${NET.fsBase()}:commit`, { method: 'POST', body: JSON.stringify({ writes: [{ transform: { document: doc, fieldTransforms: [{ fieldPath: 'total', increment: { integerValue: '1' } }, { fieldPath: day, increment: { integerValue: '1' } }] } }] }) }, tok);
      const j = await NET.fs(`${NET.fsBase()}/stats/visits`, {}, tok); const f = j.fields || {};
      return { total: +((f.total || {}).integerValue || 0), today: +((f[day] || {}).integerValue || 0), server: true };
    }
    return null;
  }
};

/* ================== ĐẾM LƯỢT TRUY CẬP ================== */
let VISITS = null;
async function countVisit() {
  const first = !sessionStorage.getItem('PDLA_counted'); sessionStorage.setItem('PDLA_counted', '1');
  const d = new Date(), day = `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}`;
  const loc = store.get(LS_VIS, { total: 0, days: {} });
  if (first) { loc.total++; loc.days[day] = (loc.days[day] || 0) + 1; store.set(LS_VIS, loc); }
  VISITS = { total: loc.total, today: loc.days[day] || 0, server: false };
  updVisits();
  try { const s = await NET.hit(first); if (s) { VISITS = s; updVisits(); } } catch (_) {}
}
const visTotal = () => VISITS ? VISIT_BASE + VISITS.total : VISIT_BASE;
function updVisits() { const b = $('#hdVisits'); if (b) b.innerHTML = `👁 <b>${visTotal().toLocaleString('vi-VN')}</b> <span class="hide-sm">${ui('visits')}</span>`; }
function showVisits() {
  modal('visBox', '👁 ' + ui('visitsTitle'), `<div class="scorebox"><div>${ui('allTime')}<b>${visTotal().toLocaleString('vi-VN')}</b></div><div>${ui('today')}<b>${VISITS ? VISITS.today.toLocaleString('vi-VN') : '…'}</b></div></div>${VISITS && !VISITS.server ? `<p class="note">${ui('localCount')}</p>` : ''}`, `<button class="btn main" onclick="closeModal('visBox')">${ui('close')}</button>`, true);
}

/* ================== DANH SÁCH HỌC SINH (máy này + máy chủ) ================== */
async function loadRoster() {
  try { const r = await NET.getShared('roster'); if (Array.isArray(r) && r.length) store.set(LS_ROSTER, r); } catch (_) {}
  return store.get(LS_ROSTER, []);
}
async function loadSettings() {
  try { const s = await NET.getShared('settings'); if (s && typeof s === 'object') { SET = Object.assign({}, DEF_SET, s); store.set(LS_SET, SET); } } catch (_) {}
}

/* ================== GIAO DIỆN CHÍNH ================== */
let CUR_TOPIC = null;
function renderChrome() {
  $('#hdTitle').textContent = ui('title'); $('#hdSub').textContent = ui('subtitle');
  $('#btnHome').innerHTML = '🏠 <span class="hide-sm">' + ui('home') + '</span>';
  $('#btnPractice').innerHTML = '📝 ' + ui('practice'); $('#btnTest').innerHTML = '🧪 ' + ui('test');
  $('#btnHelp').innerHTML = '❓ <span class="hide-sm">' + ui('help') + '</span>'; $('#btnAdmin').innerHTML = '🔐 <span class="hide-sm">' + ui('admin') + '</span>';
  $('#btnMute').textContent = MUTE ? '🔇' : '🔊'; $('#btnMute').title = ui('sound');
  updVisits();
  if (CUR_TOPIC) $('#labTitle').textContent = topicName(CUR_TOPIC); else renderHome();
}
const APP_GV = new URLSearchParams(location.search).get('app') === 'gv';
function renderHome() {
  if (APP_GV) { if (!document.querySelector('#home .gvhome')) teacherApp(); return; }
  const appOK = SET.source !== 'gv', gvOK = SET.source !== 'app' && BANKS.GV;
  const gvCard = gvOK ? [{ id: 'GV', icon: '📄', name: L(gvTitle(), gvTitle(), gvTitle()), desc: L('Đề do giáo viên soạn và tải lên (một ngôn ngữ).', 'Test written and uploaded by the teacher (one language).', 'Sujet rédigé et déposé par le professeur (une langue).') }] : [];
  const card = t => [t].map(t => `<div class="tcard" data-t="${t.id}"><div class="ti">${t.icon}</div><h3>${tr(t.name)}</h3><p>${tr(t.desc)}</p>
    <div class="row">${TOPICS.some(x => x.id === t.id) ? `<button class="btn main" data-open="${t.id}">🔬 ${ui('openLab')}</button>` : ''}${(t.id === 'GV' || appOK) ? `<button class="btn" data-p="${t.id}">📝 ${ui('practice')}</button><button class="btn warm" data-x="${t.id}">🧪 ${ui('test')}</button>` : ''}</div></div>`)[0];
  const cards = CHAPS.map(c => `<h2 class="chhead" id="ch${c.n}">${tr(CH_TITLE[c.n])}</h2><div class="tgrid">${[...TOPICS.filter(t => t.ch === c.n), c].map(card).join('')}${oChuCard(c.n)}</div>`).join('') + (gvCard.length ? `<div class="tgrid" style="margin-top:14px">${gvCard.map(card).join('')}</div>` : '');
  const city = CITY.on() ? `<div class="tcard citycard"><div class="ti">🏫</div><h3>Đề kiểm tra của các trường THCS – Thành phố Huế</h3><p>Chọn trường của em, tìm tên mình, rồi chọn đề theo lớp, môn, ngày, giáo viên. Thí sinh tự do làm được đề của mọi trường.</p><div class="row"><button class="btn" data-p="">📝 ${ui('practice')}</button><button class="btn warm" data-x="">🧪 ${ui('test')}</button></div></div>` : '';
  $('#home').innerHTML = `<p class="note center">${ui('labNote')}</p><nav class="chnav">${CHAPS.map(c => `<a href="#ch${c.n}">${tr(CH_TITLE[c.n]).split('.')[0]}</a>`).join('')}</nav>${city ? `<div class="tgrid">${city}</div>` : ''}${cards}`;
  $$('#home [data-open]').forEach(b => b.onclick = () => openLab(b.dataset.open));
  $$('#home [data-oc]').forEach(b => b.onclick = () => moOChu(+b.dataset.oc));
  $$('#home [data-p]').forEach(b => b.onclick = () => openStart('practice', b.dataset.p));
  $$('#home [data-x]').forEach(b => b.onclick = () => openStart('test', b.dataset.x));
}
function openLab(id) {
  CUR_TOPIC = id; $('#home').hidden = true; $('#labView').hidden = false; $('#labTitle').textContent = topicName(id);
  const fr = $('#labFrame');
  if (fr.dataset.t !== id) {
    const t = TOPICS.find(x => x.id === id);
    fr.src = t && t.lab ? t.lab : 'about:blank'; fr.dataset.t = id;
  }
  window.scrollTo(0, 0);
}
function goHome() { CUR_TOPIC = null; $('#labView').hidden = true; $('#home').hidden = false; renderHome(); }

/* ================== CHỌN CÂU HỎI CHO MỘT LẦN LÀM BÀI ================== */
function buildPaper(topic, cfg) {
  const items = buildPaper0(topic, cfg), custom = topic === 'GV' || /^EX_/.test(topic);
  EN_PTS = markEnglish(items, cfg ? cfg.en : SET.en, custom);
  return items;
}
let EN_PTS = 0;
function buildPaper0(topic, cfg) {
  const parts = { mc: [], tf: [], sa: [] };
  if (topic === 'GV' || /^EX_/.test(topic)) {
    const nd = cfg && cfg.need || [12, 5, 6], need = { mc: nd[0], tf: nd[1], sa: nd[2] }, enCfg = cfg ? cfg.en : SET.en, wantEn = enCfg && enCfg.mode && enCfg.mode !== 'none';
    ['mc', 'tf', 'sa'].forEach(p => { let ord = shuffledIdx(BANKS[topic][p].length); if (wantEn) ord = ord.filter(i => BANKS[topic][p][i].en).concat(ord.filter(i => !BANKS[topic][p][i].en)).slice(0, need[p]); ord.slice(0, need[p]).forEach(i => parts[p].push({ t: topic, p, i })); });
    ['mc', 'tf', 'sa'].forEach(p => parts[p] = shuffledIdx(parts[p].length).map(i => parts[p][i]));
  } else if (!isCH(topic)) {
    ['mc', 'tf', 'sa'].forEach(p => shuffledIdx(BANKS[topic][p].length).forEach(i => parts[p].push({ t: topic, p, i })));
  } else {
    for (let tries = 0; tries < 300; tries++) {
      parts.mc = []; parts.tf = []; parts.sa = [];
      const TT = chTopics(topic), per = Math.floor(12 / TT.length);
      TT.forEach(T => pick(BANKS[T.id].mc.map((_, i) => i), per).forEach(i => parts.mc.push({ t: T.id, p: 'mc', i })));
      const mcAll = TT.flatMap(T => BANKS[T.id].mc.map((_, i) => ({ t: T.id, p: 'mc', i })));
      while (parts.mc.length < 12) parts.mc.push(pick(mcAll.filter(x => !parts.mc.some(y => y.t === x.t && y.i === x.i)), 1)[0]);
      const tfAll = TT.flatMap(T => BANKS[T.id].tf.map((_, i) => ({ t: T.id, p: 'tf', i })));
      parts.tf = [...TT.map(T => pick(tfAll.filter(x => x.t === T.id), 1)[0])];
      while (parts.tf.length < 5) parts.tf.push(pick(tfAll.filter(x => !parts.tf.some(y => y.t === x.t && y.i === x.i)), 1)[0]);
      const saAll = TT.flatMap(T => BANKS[T.id].sa.map((_, i) => ({ t: T.id, p: 'sa', i })));
      parts.sa = pick(saAll, 6);
      const all = [...parts.mc, ...parts.tf, ...parts.sa];
      const imgs = all.filter(x => item(x).img && !item(x).img.video).length, vids = all.filter(x => item(x).img && item(x).img.video).length;
      if (imgs >= 4 && vids >= 1) break; // bảo đảm ≥ 4 câu có hình (≥ 20% cùng câu video) và ≥ 1 câu video mô phỏng
    }
    ['mc', 'tf', 'sa'].forEach(p => parts[p] = shuffledIdx(parts[p].length).map(i => parts[p][i]));
  }
  return [...parts.mc, ...parts.tf, ...parts.sa];
}
const item = x => BANKS[x.t][x.p][x.i];
/* Trong ngân hàng câu hỏi, phương án đúng luôn được viết ở vị trí đầu tiên; thứ tự hiển thị được trộn ngẫu nhiên khi làm bài */
Object.values(BANKS).forEach(b => b.mc.forEach(q => { if (q.a === undefined) q.a = 0; }));

/* ================== MÀN HÌNH NHẬP THÔNG TIN ================== */
async function openStart(mode, topic) {
  if (CITY.on()) return cityStart(mode, topic);
  const prog = store.get(LS_PROG, null);
  if (prog && prog.mode === mode && await confirmBox('↻', ui('resume', { n: esc(prog.info.name) }), ui('ok'))) { EX = prog; resumeExam(); return; }
  if (prog && prog.mode === mode && prog.mode === 'test' && prog.awayAt) { EX = prog; resumeExam(); return; }
  if (prog && prog.mode === mode) localStorage.removeItem(LS_PROG);
  const tlist = (SET.source !== 'gv' ? ALLT().map(t => ({ id: t.id, name: tr(t.name) })) : []).concat(SET.source !== 'app' && BANKS.GV ? [{ id: 'GV', name: '📄 ' + gvTitle() }] : []);
  if (!tlist.length) tlist.push(...ALLT().map(t => ({ id: t.id, name: tr(t.name) })));
  const want = tlist.some(t => t.id === topic) ? topic : tlist.some(t => t.id === CUR_TOPIC) ? CUR_TOPIC : tlist[0].id;
  const topics = tlist.map(t => `<option value="${t.id}" ${t.id === want ? 'selected' : ''}>${esc(t.name)}</option>`).join('');
  const langs = `<option value="vi">Tiếng Việt</option><option value="en">English</option><option value="fr">Français</option>`;
  const body = `<div class="form-grid">
    <label>${ui('topic')}<select id="sTopic">${topics}</select></label>
    <label>${ui('lang')}<select id="sLang" class="langsel">${langs}</select></label></div>
    <p class="note">${ui('examInfo')}</p>
    <div class="ac"><label class="lblb">${ui('name')}<input id="sName" autocomplete="off" placeholder="${ui('searchHint')}"></label><div class="sugg" id="sSugg"></div></div>
    <label class="chk"><input type="checkbox" id="sFree"> ${ui('free')}</label>
    <div class="form-grid"><label>${ui('sbd')}<input id="sSbd" autocomplete="off"></label><label>${ui('lop')}<input id="sLop" autocomplete="off"></label></div>
    <div class="form-grid one"><label>${ui('truong')}<input id="sTruong" autocomplete="off"></label></div>
    <p class="note" id="sNote"></p>
    ${mode === 'test' ? `<div class="rules"><h3>📜 ${ui('rulesTitle')}</h3>${ui('rules', { g: SET.graceSec, m: SET.testMinutes })}<p class="dnd">${ui('dndHow')}</p><label class="chk strong"><input type="checkbox" id="sAgree"> ${ui('dndCheck')}</label></div>` : ''}
    <div class="fb" id="sFb"></div>`;
  modal('startBox', (mode === 'test' ? '🧪 ' + ui('test') : '📝 ' + ui('practice')), body, `<button class="btn ghost" onclick="closeModal('startBox')">${ui('cancel')}</button><button class="btn main" id="sGo">${ui('start')} ▶</button>`, true);
  $('#sLang').value = LANG; $('#sLang').onchange = e => { setLang(e.target.value); const keep = { t: $('#sTopic').value, n: $('#sName').value, f: $('#sFree').checked }; openStart(mode, keep.t).then(() => { $('#sName').value = keep.n; $('#sFree').checked = keep.f; applyFree(); }); };
  const roster = await loadRoster();
  let chosen = null;
  const lock = on => ['#sSbd', '#sLop', '#sTruong'].forEach(id => { $(id).readOnly = on; $(id).classList.toggle('ro', on); });
  function applyFree() {
    const free = $('#sFree').checked || !roster.length;
    if (!roster.length) { $('#sFree').checked = true; $('#sFree').disabled = true; $('#sNote').textContent = ui('noRoster'); }
    lock(!free); if (free) { chosen = null; $('#sSugg').innerHTML = ''; } else { $('#sNote').textContent = ui('searchHint'); }
  }
  applyFree(); $('#sFree').onchange = () => { chosen = null; ['#sSbd', '#sLop', '#sTruong'].forEach(id => $(id).value = ''); applyFree(); };
  $('#sName').oninput = () => {
    chosen = null; if ($('#sFree').checked) return;
    ['#sSbd', '#sLop', '#sTruong'].forEach(id => $(id).value = '');
    const q = norm($('#sName').value); if (q.length < 2) { $('#sSugg').innerHTML = ''; return; }
    const hits = roster.filter(s => norm(s.name).includes(q)).slice(0, 12);
    $('#sSugg').innerHTML = hits.length ? hits.map((s, i) => `<div data-i="${roster.indexOf(s)}"><b>${esc(s.name)}</b><small>${ui('lop')} ${esc(s.lop)} · ${ui('sbd')} ${esc(s.sbd)} · ${esc(s.truong)}</small></div>`).join('') : `<p class="warn">${ui('notFound')}</p>`;
    $$('#sSugg div').forEach(d => d.onclick = () => { const s = roster[+d.dataset.i]; chosen = s; $('#sName').value = s.name; $('#sSbd').value = s.sbd; $('#sLop').value = s.lop; $('#sTruong').value = s.truong; $('#sSugg').innerHTML = ''; });
  };
  if (mode === 'test') { const sync = () => { $('#sGo').disabled = !$('#sAgree').checked; $('#sGo').title = $('#sAgree').checked ? '' : ui('mustAgree'); }; $('#sAgree').onchange = sync; sync(); }
  $('#sGo').onclick = async () => {
    const info = { name: $('#sName').value.trim().replace(/\s+/g, ' '), sbd: $('#sSbd').value.trim(), lop: $('#sLop').value.trim(), truong: $('#sTruong').value.trim(), free: $('#sFree').checked };
    if (!info.free && !chosen) return feedback($('#sFb'), 'bad', ui('pickFromList'));
    if (!info.name || !info.sbd || !info.lop || !info.truong) return feedback($('#sFb'), 'bad', ui('fillAll'));
    if (mode === 'test' && !$('#sAgree').checked) return feedback($('#sFb'), 'bad', ui('mustAgree'));
    closeModal('startBox'); startExam(mode, $('#sTopic').value, info);
  };
}

/* ================== LÀM BÀI ================== */
let EX = null, exTick = null;
function startExam(mode, topic, info, cfg) {
  EX = { mode, topic, info, cfg: cfg || null, bank: /^EX_/.test(topic) ? BANKS[topic] : null, lang: LANG, items: buildPaper(topic, cfg).concat(mode === 'practice' ? baiTapThem(topic) : []), enPts: 0, ord: {}, ans: {}, checked: {}, pos: 0, t0: Date.now(), startAt: new Date().toISOString(), warns: 0, awayAt: null, auto: '' };
  EX.enPts = EN_PTS;
  EX.items.forEach((x, k) => { const it = item(x); if (x.p === 'mc') EX.ord[k] = shuffledIdx(4); if (BT_DANG.includes(x.p)) EX.ord[k] = btThuTu(x.p, it);
    EX.ans[k] = x.p === 'tf' ? [null, null, null, null] : x.p === 'mc' ? null : BT_DANG.includes(x.p) ? btTraLoiRong(x.p, it) : ''; });
  saveProg();
  if (mode === 'test' && SET.fullscreen) goFull();
  renderExam();
}
function resumeExam() {
  setLang(EX.lang);
  if (/^EX_/.test(EX.topic) && !BANKS[EX.topic] && EX.bank) BANKS[EX.topic] = EX.bank;
  if (EX.mode === 'test' && EX.awayAt && Date.now() - EX.awayAt > SET.graceSec * 1000) { autoSubmit('away'); return; }
  EX.awayAt = null; renderExam();
}
const saveProg = () => { if (EX) store.set(LS_PROG, EX); };
function goFull() { const d = document.documentElement; try { (d.requestFullscreen || d.webkitRequestFullscreen || (() => {})).call(d); } catch (_) {} }
const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
const canFull = () => !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
function watermarkURL(info) {
  const t = `${info.name} · ${info.sbd} · ${new Date().toLocaleDateString('vi-VN')}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="170"><text x="10" y="95" transform="rotate(-22 180 85)" font-family="Arial" font-size="17" font-weight="700" fill="rgba(106,16,112,0.15)">${xesc(t)}</text></svg>`;
  return `url('data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}')`;
}
function renderExam() {
  const test = EX.mode === 'test';
  const ov = modal('exam', (test ? '🧪 ' : '📝 ') + esc(topicName(EX.topic)), '', '');
  ov.classList.toggle('testmode', test);
  ov.querySelector('.pb').outerHTML = `<div class="exam-bar"><span class="grow">👤 <b>${esc(EX.info.name)}</b> · ${esc(EX.info.sbd)} · ${esc(EX.info.lop)}<br><span id="exCnt"></span></span><span class="t" id="exT"></span></div>
    <div class="exprog"><div id="exBar"></div></div><div class="pb exam-body" id="exBody" ${test ? `style="--wm:${watermarkURL(EX.info)}"` : ''}></div>
    <div class="pf" id="exFoot"></div>`;
  ov.querySelector('.x').onclick = async () => {
    if (test) { if (await confirmBox(ui('submit'), ui('confirmSubmit'), ui('submit'))) submitExam(''); return; }
    saveProg(); closeModal('exam'); clearInterval(exTick);
  };
  if (test) AC.start();
  clearInterval(exTick);
  exTick = setInterval(() => {
    if (!EX) return; const el = $('#exT'); if (!el) return;
    const used = Math.floor((Date.now() - EX.t0) / 1000);
    if (test) { const left = ((EX.cfg && EX.cfg.minutes) || SET.testMinutes) * 60 - used; el.textContent = '⏳ ' + pad2(Math.max(0, Math.floor(left / 60))) + ':' + pad2(Math.max(0, left % 60)); el.classList.toggle('low', left < 120); if (left <= 0) autoSubmit('time'); }
    else { const left = ((EX.cfg && EX.cfg.minutes) || SET.practiceMinutes || 45) * 60 - used; el.textContent = '⏳ ' + pad2(Math.max(0, Math.floor(left / 60))) + ':' + pad2(Math.max(0, left % 60)); el.classList.toggle('low', left < 120); if (left <= 0) autoSubmit('time'); }
  }, 500);
  showQ();
}
function qDone(k) {
  const x = EX.items[k], a = EX.ans[k];
  if (BT_DANG.includes(x.p)) return btXong(x.p, item(x), a);
  return x.p === 'mc' ? a !== null : x.p === 'tf' ? a.every(v => v !== null) : /^-?\d+(,\d+)?$/.test(a);
}
function partIndex(k) { const p = EX.items[k].p; let n = 0; for (let j = 0; j < k; j++) if (EX.items[j].p === p) n++; return { n, of: EX.items.filter(x => x.p === p).length }; }
function showQ() {
  const oldL = LANG, oldD = TEX_DEC; if (EX.items[EX.pos].en) { LANG = 'en'; TEX_DEC = '.'; }
  try { showQ0(); } finally { LANG = oldL; TEX_DEC = oldD; }
}
function showQ0() {
  const k = EX.pos, x = EX.items[k], it = item(x), test = EX.mode === 'test', a = EX.ans[k], pi = partIndex(k);
  const head = { mc: [ui('part1'), ui('p1note')], tf: [ui('part2'), ui('p2note')], sa: [ui('part3'), ui('p3note')], mt: [ui('part4'), ui('p4note')], fl: [ui('part5'), ui('p5note')], ms: [ui('part6'), ui('p6note')], od: [ui('part7'), ui('p7note')], cl: [ui('part8'), ui('p8note')], hs: [ui('part9'), ui('p9note')], ds: [ui('part10'), ui('p10note')] }[x.p];
  $('#exCnt').textContent = ui('progress', { a: k + 1, b: EX.items.length });
  $('#exBar').style.width = (k / EX.items.length * 100) + '%';
  let h = `<div class="part-h">${head[0]}<small>${ui('q')} ${pi.n + 1}/${pi.of} · ${head[1]}</small></div>${x.en ? '<div class="enbadge">🇬🇧 ENGLISH SECTION – read and answer this question in English</div>' : ''}<div class="qq one ${x.en ? 'enq' : ''}"><p class="qt"><b class="n">${ui('q')} ${pi.n + 1}.</b> ${x.p === 'fl' ? ui('p5ask') : texify(tr(x.p === 'tf' ? it.ctx : it.q))}</p>${x.p === 'hs' ? '' : IMG(it.img)}`;
  const chk = EX.checked[k];
  if (BT_DANG.includes(x.p)) h += baiTapThemHTML(x, it, a, k, chk);
  if (x.p === 'mc') h += `<div class="mcopts">` + EX.ord[k].map((oi, pos) => { let c = a === oi ? 'sel' : ''; if (chk) { if (oi === it.a) c += ' key'; if (a === oi && oi !== it.a) c += ' wrongsel'; } return `<button class="opt ${c}" data-o="${oi}"><span class="L">${LETTERS[pos]}.</span><span>${texify(tr(it.o[oi]))}</span></button>`; }).join('') + `</div>`;
  if (x.p === 'tf') h += `<table class="tf">` + it.s.map((s, j) => { const v = a[j]; const mark = chk ? (v === s[1] ? ' <span class="rv-ok">✔</span>' : ' <span class="rv-no">✘ ' + (s[1] ? ui('T') : ui('F')) + '</span>') : ''; return `<tr><td class="s">${'abcd'[j]}) ${texify(tr(s[0]))}${mark}${chk && s[3] ? `<div class="explain">💡 ${texify(tr(s[3]))}</div>` : ''}</td><td><div class="yn"><button data-j="${j}" data-v="1" class="${v === true ? 'selT' : ''}">${ui('T')}</button><button data-j="${j}" data-v="0" class="${v === false ? 'selF' : ''}">${ui('F')}</button></div></td></tr>`; }).join('') + `</table>`;
  if (x.p === 'sa') h += `<div class="sa"><label class="lbl">${ui('answer')}:</label><input id="saIn" maxlength="4" inputmode="none" autocomplete="off" value="${esc(a)}"><span class="boxes" id="saBx"></span></div>${chk && !test ? '' : banPhimAo()}`;
  h += `</div>`;
  if (chk) {
    let verdict = '';
    if (x.p === 'mc') verdict = a === it.a ? ui('correct') : ui('wrong') + ' ' + ui('keyAns') + ': <b>' + LETTERS[EX.ord[k].indexOf(it.a)] + '</b>';
    if (x.p === 'sa') verdict = saCorrect(it, a) ? ui('correct') : ui('wrong') + ' ' + ui('keyAns') + ': <b>' + dispAns(it.a) + '</b>';
    if (x.p === 'tf') { const n = it.s.filter((s, j) => a[j] === s[1]).length; verdict = ui('right4', { k: n }); }
    if (BT_DANG.includes(x.p)) { const [o, n] = chamThem(x, it, a); verdict = o === n ? ui('correct') : ui('rightOf', { k: o, n }); }
    h += `<div class="explain big"><b>${verdict}</b>${it.e ? `<br>💡 <b>${ui('explain')}:</b> ${texify(tr(it.e))}` : ''}<span class="lv">${tr(UI.levels[it.lv || (it.s && it.s[0][2])] || '')}</span></div>`;
  }
  const body = $('#exBody'); body.innerHTML = h; $('#exam').scrollTop = 0;
  const lockAns = test ? false : !!chk;
  if (!lockAns) {
    if (x.p === 'mc') $$('#exBody .mcopts button').forEach(b => b.onclick = () => { EX.ans[k] = +b.dataset.o; $$('#exBody .mcopts button').forEach(y => y.classList.toggle('sel', y === b)); saveProg(); foot(); });
    if (x.p === 'tf') $$('#exBody .yn button').forEach(b => b.onclick = () => { const j = +b.dataset.j, v = b.dataset.v === '1'; EX.ans[k][j] = v; const [t, f] = b.parentElement.querySelectorAll('button'); t.className = v ? 'selT' : ''; f.className = v ? '' : 'selF'; saveProg(); foot(); });
  }
  if (BT_DANG.includes(x.p) && !lockAns) ganBaiTapThem(x, k);
  if (x.p === 'sa') {
    const inp = $('#saIn'); inp.readOnly = lockAns;
    const fix = () => { const v = inp.value.replace(/\./g, ',').replace(/[−–]/g, '-').replace(/[^0-9,\-]/g, '').slice(0, 4); inp.value = v; if (!lockAns) EX.ans[k] = v; $('#saBx').innerHTML = [0, 1, 2, 3].map(n => `<span>${esc((v[n] || '').replace(',', TEX_DEC))}</span>`).join(''); saveProg(); foot(); };
    inp.addEventListener('input', fix); fix();
    if (laCamUng()) { inp.readOnly = true; inp.setAttribute('readonly', ''); } else if (!lockAns) setTimeout(() => inp.focus({ preventScroll: true }), 80);
    if (!lockAns) ganBanPhimAo(inp, fix);
  }
  foot();
}
const dispAns = a => String(a).replace(',', TEX_DEC);
/* ===== LUYỆN TẬP BỔ SUNG: Ghép đôi (mt) và Điền từ (fl) – không tính vào thang điểm 7 ===== */
Object.assign(UI, {
  part4: L('PHẦN IV. Ghép đôi (luyện tập)', 'PART IV. Matching (practice)', 'PARTIE IV. Associer (entraînement)'),
  p4note: L('Chọn vế phải phù hợp cho mỗi ý bên trái', 'Choose the matching item for each line', 'Choisis l\'élément qui correspond à chaque ligne'),
  part5: L('PHẦN V. Điền từ (luyện tập)', 'PART V. Fill in the blanks (practice)', 'PARTIE V. Texte à trous (entraînement)'),
  p5note: L('Gõ từ hoặc cụm từ vào chỗ trống (có dấu hoặc không dấu đều được)', 'Type a word or phrase in each blank', 'Écris un mot ou une expression dans chaque trou'),
  p5ask: L('Điền từ hoặc cụm từ thích hợp vào chỗ trống:', 'Fill in each blank with a suitable word:', 'Complète chaque trou avec le mot qui convient :'),
  needMT: L('Hãy ghép đủ tất cả các ý.', 'Match every line.', 'Associe toutes les lignes.'),
  needFL: L('Hãy điền đủ các chỗ trống.', 'Fill in every blank.', 'Remplis tous les trous.'),
  rightOf: L('Đúng {k}/{n} ý.', '{k}/{n} correct.', '{k}/{n} justes.'),
  extraRes: L('Bài luyện thêm (các dạng trắc nghiệm khác – không tính vào điểm): đúng <b>{k}/{n}</b> ý.', 'Extra exercises (other question types – not scored): <b>{k}/{n}</b> correct.', 'Exercices en plus (autres types – non notés) : <b>{k}/{n}</b> justes.')
});
const BT_DANG = ['mt', 'fl', 'ms', 'od', 'cl', 'hs', 'ds'];
Object.assign(UI, {
  part6: L('PHẦN VI. Nhiều đáp án đúng', 'PART VI. Multiple correct answers', 'PARTIE VI. Plusieurs bonnes réponses'), p6note: L('Chọn TẤT CẢ các phương án đúng', 'Choose ALL correct options', 'Choisis TOUTES les bonnes réponses'),
  part7: L('PHẦN VII. Sắp xếp thứ tự', 'PART VII. Ordering', 'PARTIE VII. Remettre dans l\'ordre'), p7note: L('Chạm lần lượt các mục theo đúng thứ tự; chạm lại để bỏ', 'Tap the items in the right order; tap again to undo', 'Touche les éléments dans l\'ordre ; touche à nouveau pour annuler'),
  part8: L('PHẦN VIII. Phân loại, xếp nhóm', 'PART VIII. Sorting into groups', 'PARTIE VIII. Classer par groupes'), p8note: L('Chọn nhóm đúng cho từng mục', 'Choose the right group for each item', 'Choisis le bon groupe pour chaque élément'),
  part9: L('PHẦN IX. Chỉ ra trên hình', 'PART IX. Point it out on the picture', 'PARTIE IX. Montrer sur l\'image'), p9note: L('Chạm vào đúng vị trí trên hình', 'Tap the right place on the picture', 'Touche le bon endroit sur l\'image'),
  part10: L('PHẦN X. Tình huống – dữ liệu', 'PART X. Situations and data', 'PARTIE X. Situations et données'), p10note: L('Đọc thông tin, bảng số liệu, đồ thị rồi trả lời', 'Read the information, table or graph, then answer', 'Lis l\'information, le tableau ou le graphique puis réponds'),
  needMS: L('Hãy chọn ít nhất một phương án.', 'Choose at least one option.', 'Choisis au moins une réponse.'), needOD: L('Hãy sắp xếp đủ tất cả các mục.', 'Order every item.', 'Range tous les éléments.'),
  needCL: L('Hãy xếp nhóm cho tất cả các mục.', 'Sort every item.', 'Classe tous les éléments.'), needHS: L('Hãy chạm vào một vị trí trên hình.', 'Tap a place on the picture.', 'Touche un endroit sur l\'image.'),
  needDS: L('Hãy trả lời đủ các câu hỏi.', 'Answer every question.', 'Réponds à toutes les questions.'), yourOrder: L('Thứ tự của em', 'Your order', 'Ton ordre'), rightOrder: L('Thứ tự đúng', 'Correct order', 'Bon ordre')
});
function baiTapThem(topic) {
  const T = isCH(topic) ? chTopics(topic) : TOPICS.filter(t => t.id === topic), one = isCH(topic), out = {};
  BT_DANG.forEach(p => {
    const all = []; T.forEach(t => { const b = BANKS[t.id]; if (b) (b[p] || []).forEach((_, i) => all.push({ t: t.id, p, i })); });
    out[p] = one ? pick(all, p === 'mt' || p === 'fl' ? 2 : 1) : all;
  });
  return BT_DANG.flatMap(p => out[p]);
}
const flTu = it => it.a.map(x => tr(x).split('|')[0]).concat((it.bank || []).map(x => tr(x)));
function btThuTu(p, it) {
  if (p === 'mt') return shuffledIdx(it.pairs.length);
  if (p === 'fl') return it.bank ? shuffledIdx(it.a.length + it.bank.length) : null;
  if (p === 'ms' || p === 'od' || p === 'cl') return shuffledIdx(it.o.length);
  if (p === 'ds') return it.sub.map(s => shuffledIdx(s.o.length));
  return null;
}
function btTraLoiRong(p, it) {
  if (p === 'mt') return it.pairs.map(() => null);
  if (p === 'fl') return it.a.map(() => '');
  if (p === 'ms') return it.o.map(() => false);
  if (p === 'od') return [];
  if (p === 'cl') return it.o.map(() => null);
  if (p === 'ds') return it.sub.map(() => null);
  return null;
}
function btXong(p, it, a) {
  if (p === 'fl') return a.every(v => String(v || '').trim());
  if (p === 'ms') return a.some(Boolean);
  if (p === 'od') return a.length === it.o.length;
  if (p === 'hs') return a !== null && a !== undefined;
  return a.every(v => v !== null);
}
const dungTu = (key, v) => { const s = chuanHoa(v); return !!s && [key.vi, key.en, key.fr, tr(key)].filter(Boolean).join('|').split('|').some(x => chuanHoa(x) === s); };
function chamThem(x, it, a) {
  a = a == null ? btTraLoiRong(x.p, it) : a; const p = x.p;
  if (p === 'mt') return [it.pairs.filter((_, j) => a[j] === j).length, it.pairs.length];
  if (p === 'fl') return [it.a.filter((k, j) => dungTu(k, a[j])).length, it.a.length];
  if (p === 'ms') return [it.o.filter((_, j) => !!a[j] === it.a.includes(j)).length, it.o.length];
  if (p === 'od') return [it.o.filter((_, j) => a[j] === j).length, it.o.length];
  if (p === 'cl') return [it.o.filter((o, j) => a[j] === o[1]).length, it.o.length];
  if (p === 'hs') return [a === it.a ? 1 : 0, 1];
  if (p === 'ds') return [it.sub.filter((_, j) => a[j] === 0).length, it.sub.length];
  return [0, 0];
}
const plainTxt = h => String(h).replace(/<[^>]+>/g, '');
function baiTapThemHTML(x, it, a, k, chk, ords) {
  const p = x.p; a = a == null ? btTraLoiRong(p, it) : a; const ord = (ords || EX.ord)[k];
  const ok = ' <span class="rv-ok">✔</span>', no = s => ` <span class="rv-no">✘${s ? ' ' + s : ''}</span>`;
  if (p === 'mt') {
    const o2 = ord || it.pairs.map((_, i) => i);
    return `<table class="tf mt">` + it.pairs.map((pr, j) => { const v = a[j];
      return `<tr><td class="s"><b>${j + 1}.</b> ${texify(tr(pr[0]))}</td><td class="mtc"><select class="sel mtsel" data-j="${j}" ${chk ? 'disabled' : ''}><option value="">– chọn –</option>${o2.map((ri, pos) => `<option value="${ri}" ${v === ri ? 'selected' : ''}>${LETTERS[pos] || pos + 1}. ${esc(plainTxt(tr(it.pairs[ri][1])))}</option>`).join('')}</select>${chk ? (v === j ? ok : no(esc(plainTxt(tr(pr[1]))))) : ''}</td></tr>`; }).join('') + `</table>`;
  }
  if (p === 'fl') {
    const words = it.bank ? flTu(it) : null, o2 = ord || (words && words.map((_, i) => i)); let n = -1;
    const q = texify(tr(it.q)).replace(/_{3,}/g, () => { n++; const v = a[n] || '', st = chk ? (dungTu(it.a[n], v) ? 'ok' : 'no') : '';
      if (words) return `<select class="sel flsel ${st}" data-j="${n}" ${chk ? 'disabled' : ''}><option value="">……</option>${o2.map(i => `<option ${v === words[i] ? 'selected' : ''}>${esc(words[i])}</option>`).join('')}</select>`;
      return `<input class="flin ${st}" data-j="${n}" value="${esc(v)}" autocomplete="off" autocapitalize="off" spellcheck="false" ${chk ? 'readonly' : ''}>`; });
    return (words ? `<div class="wbank">${o2.map(i => `<span>${esc(words[i])}</span>`).join('')}</div>` : '') + `<p class="flq">${q}</p>` + (chk ? `<p class="flkey">${ui('keyAns')}: ${it.a.map((x, j) => `<b>${esc(tr(x).split('|')[0])}</b>${dungTu(x, a[j]) ? ok : no('')}`).join(' · ')}</p>` : '');
  }
  if (p === 'ms') {
    const o2 = ord || it.o.map((_, i) => i);
    return `<div class="mcopts ms">` + o2.map((oi, pos) => { let c = a[oi] ? 'sel' : ''; if (chk) { if (it.a.includes(oi)) c += ' key'; if (a[oi] && !it.a.includes(oi)) c += ' wrongsel'; }
      return `<button class="opt ${c}" data-o="${oi}" ${chk ? 'tabindex="-1"' : ''}><span class="L">${a[oi] ? '☑' : '☐'} ${'ABCDEFG'[pos]}.</span><span>${texify(tr(it.o[oi]))}</span></button>`; }).join('') + `</div>`;
  }
  if (p === 'od') {
    const o2 = ord || it.o.map((_, i) => i);
    const seq = `<ol class="odseq">${a.map(i => `<li><button class="odb on" data-i="${i}" ${chk ? 'disabled' : ''}>${texify(tr(it.o[i]))}</button>${chk ? (a.indexOf(i) === i ? ok : no('')) : ''}</li>`).join('')}</ol>`;
    const left = o2.filter(i => !a.includes(i));
    return `<p class="note"><b>${ui('yourOrder')}:</b></p>${seq}${left.length ? `<div class="odleft">${left.map(i => `<button class="odb" data-i="${i}">${texify(tr(it.o[i]))}</button>`).join('')}</div>` : ''}`
      + (chk ? `<p class="flkey"><b>${ui('rightOrder')}:</b> ${it.o.map((o, j) => `${j + 1}) ${texify(tr(o))}`).join(' → ')}</p>` : '');
  }
  if (p === 'cl') {
    const o2 = ord || it.o.map((_, i) => i);
    return `<table class="tf mt">` + o2.map(j => { const v = a[j], o = it.o[j];
      return `<tr><td class="s">${texify(tr(o[0]))}</td><td class="mtc"><select class="sel clsel" data-j="${j}" ${chk ? 'disabled' : ''}><option value="">– nhóm –</option>${it.g.map((g, gi) => `<option value="${gi}" ${v === gi ? 'selected' : ''}>${esc(plainTxt(tr(g)))}</option>`).join('')}</select>${chk ? (v === o[1] ? ok : no(esc(plainTxt(tr(it.g[o[1]]))))) : ''}</td></tr>`; }).join('') + `</table>`;
  }
  if (p === 'hs') {
    const svg = IMGK[it.hinh.k] ? IMGK[it.hinh.k](it.hinh) : ''; const vb = (svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/) || [0, 600, 300]).slice(1).map(Number);
    return `<div class="hsbox" style="max-width:${Math.min(vb[0], 620)}px">${svg}${it.pts.map((pt, j) => { let c = a === j ? 'on' : ''; if (chk) { if (j === it.a) c += ' key'; else if (a === j) c += ' bad'; }
      return `<button class="hsp ${c}" data-j="${j}" style="left:${pt[0] / vb[0] * 100}%;top:${pt[1] / vb[1] * 100}%" ${chk ? 'tabindex="-1"' : ''}>${j + 1}</button>`; }).join('')}</div>`;
  }
  if (p === 'ds') {
    return `<div class="dsctx">${texify(tr(it.ctx))}</div>` + it.sub.map((s, j) => { const o2 = (ord && ord[j]) || s.o.map((_, i) => i);
      return `<div class="dssub"><p><b>${'abcdef'[j]})</b> ${texify(tr(s.q))}${chk ? (a[j] === 0 ? ok : no('')) : ''}</p><div class="mcopts">${o2.map((oi, pos) => { let c = a[j] === oi ? 'sel' : ''; if (chk) { if (oi === 0) c += ' key'; else if (a[j] === oi) c += ' wrongsel'; }
        return `<button class="opt ${c}" data-s="${j}" data-o="${oi}" ${chk ? 'tabindex="-1"' : ''}><span class="L">${LETTERS[pos]}.</span><span>${texify(tr(s.o[oi]))}</span></button>`; }).join('')}</div></div>`; }).join('');
  }
  return '';
}
function ganBaiTapThem(x, k) {
  const it = item(x), redraw = () => { saveProg(); showQ(); }, a = EX.ans[k];
  if (x.p === 'mt') $$('#exBody .mtsel').forEach(s => s.onchange = () => { a[+s.dataset.j] = s.value === '' ? null : +s.value; saveProg(); foot(); });
  if (x.p === 'fl') { $$('#exBody .flin').forEach(i => i.oninput = () => { a[+i.dataset.j] = i.value; saveProg(); foot(); }); $$('#exBody .flsel').forEach(s => s.onchange = () => { a[+s.dataset.j] = s.value; saveProg(); foot(); }); }
  if (x.p === 'ms') $$('#exBody .ms .opt').forEach(b => b.onclick = () => { a[+b.dataset.o] = !a[+b.dataset.o]; redraw(); });
  if (x.p === 'od') $$('#exBody .odb').forEach(b => b.onclick = () => { const i = +b.dataset.i, at = a.indexOf(i); if (at >= 0) a.splice(at, 1); else a.push(i); redraw(); });
  if (x.p === 'cl') $$('#exBody .clsel').forEach(s => s.onchange = () => { a[+s.dataset.j] = s.value === '' ? null : +s.value; saveProg(); foot(); });
  if (x.p === 'hs') $$('#exBody .hsp').forEach(b => b.onclick = () => { EX.ans[k] = +b.dataset.j; redraw(); });
  if (x.p === 'ds') $$('#exBody .dssub .opt').forEach(b => b.onclick = () => { a[+b.dataset.s] = +b.dataset.o; redraw(); });
}
/* ===== Bàn phím ảo cho câu trả lời ngắn: không bật bàn phím của điện thoại (tránh báo nhầm "rời màn hình") ===== */
const laCamUng = () => (window.matchMedia && matchMedia('(pointer: coarse)').matches) || 'ontouchstart' in window;
function banPhimAo() {
  const k = ['7', '8', '9', '4', '5', '6', '1', '2', '3', '-', '0', ','];
  return `<div class="vkp" id="vkp" aria-label="Bàn phím số">${k.map(c => `<button type="button" data-k="${c}">${c === '-' ? '−' : c === ',' ? ',' : c}</button>`).join('')}<button type="button" data-k="bs" class="fn">⌫</button><button type="button" data-k="clr" class="fn">Xoá</button></div>`;
}
function ganBanPhimAo(inp, fix) {
  $$('#vkp button').forEach(b => {
    const press = e => { e.preventDefault(); const c = b.dataset.k; let v = inp.value;
      if (c === 'bs') v = v.slice(0, -1); else if (c === 'clr') v = ''; else if (v.length < 4) v += c;
      inp.value = v; fix(); b.classList.add('down'); setTimeout(() => b.classList.remove('down'), 120); };
    b.addEventListener('pointerdown', press);
  });
}
function foot() {
  const k = EX.pos, last = k === EX.items.length - 1, done = qDone(k), x = EX.items[k];
  const need = { mc: ui('needMC'), tf: ui('needTF'), sa: ui('needSA'), mt: ui('needMT'), fl: ui('needFL'), ms: ui('needMS'), od: ui('needOD'), cl: ui('needCL'), hs: ui('needHS'), ds: ui('needDS') }[x.p];
  if (EX.mode === 'test') {
    $('#exFoot').innerHTML = `<span class="note grow">${done ? '' : need}</span><button class="btn main bigbtn" id="fNext" ${done ? '' : 'disabled'}>${last ? ui('submit') : ui('next')}</button>`;
    $('#fNext').onclick = async () => {
      if (!qDone(k)) return;
      if (last) { if (await confirmBox(ui('submit'), ui('confirmSubmit'), ui('submit'))) submitExam(''); return; }
      EX.pos++; saveProg(); const b = $('#exBody'); b.classList.add('swap'); setTimeout(() => { showQ(); b.classList.remove('swap'); }, 150);
    };
  } else {
    const chk = EX.checked[k];
    $('#exFoot').innerHTML = `<button class="btn ghost" id="fPrev" ${k ? '' : 'disabled'}>${ui('prev')}</button>
      <button class="btn warm" id="fCheck" ${done && !chk ? '' : 'disabled'}>${ui('check')}</button>
      <button class="btn main" id="fNextP" ${last ? 'disabled' : ''}>${ui('nextP')}</button>
      <button class="btn ok" id="fEnd">${ui('finishPractice')}</button>`;
    $('#fPrev').onclick = () => { EX.pos--; saveProg(); showQ(); };
    $('#fNextP').onclick = () => { EX.pos++; saveProg(); showQ(); };
    $('#fCheck').onclick = () => { EX.checked[k] = true; saveProg(); showQ(); };
    $('#fEnd').onclick = async () => {
      const left = EX.items.filter((_, j) => !qDone(j)).length;
      if (await confirmBox(ui('finishPractice'), left ? ui('unanswered', { n: left }) : ui('confirmSubmit'), ui('ok'))) submitExam('');
    };
  }
}
function saCorrect(it, ans) {
  const a = String(ans || '').replace(/\./g, ',').trim(); if (!a) return false;
  if (it.type === 'set') return a === it.a;
  return /^-?\d+(,\d+)?$/.test(a) && Math.abs(parseFloat(a.replace(',', '.')) - parseFloat(it.a.replace(',', '.'))) < 1e-9;
}
function grade(ex) {
  let p1 = 0, p2 = 0, p3 = 0; const per = [];
  ex.items.forEach((x, k) => {
    const it = item(x), a = ex.ans[k];
    if (x.p === 'mc') { const ok = a === it.a; p1 += ok ? 0.25 : 0; per.push(ok ? 0.25 : 0); }
    if (x.p === 'tf') { const n = it.s.filter((s, j) => a[j] === s[1]).length; p2 += TF_POINTS[n]; per.push(TF_POINTS[n]); }
    if (x.p === 'sa') { const ok = saCorrect(it, a); p3 += ok ? 0.25 : 0; per.push(ok ? 0.25 : 0); }
  });
  p2 = r2(p2); const score = r2(p1 + p2 + p3);
  let bo = 0, bn = 0; ex.items.forEach((x, k) => { if (BT_DANG.includes(x.p)) { const [o, n] = chamThem(x, item(x), ex.ans[k]); bo += o; bn += n; } });
  const cnt = p => ex.items.filter(x => x.p === p).length, m1 = cnt('mc') * 0.25, m2 = cnt('tf') * 0.5, m3 = cnt('sa') * 0.25, max = r2(m1 + m2 + m3) || 7;
  return { p1: r2(p1), p2, p3: r2(p3), score, score10: r1(score / max * 10), per, max, m1, m2, m3, bo, bn };
}
let SUBMITTING = false;
async function autoSubmit(why) { if (!EX || SUBMITTING) return; EX.auto = why; await submitExam(why); }
async function submitExam(why) {
  if (!EX || SUBMITTING) return; SUBMITTING = true;
  clearInterval(exTick); AC.stop(); hideGuard();
  const g = grade(EX), now = new Date();
  const rec = {
    id: 'R' + now.getTime().toString(36) + Math.random().toString(36).slice(2, 7), mode: EX.mode, topic: EX.topic, topicName: topicName(EX.topic, 'vi'), lang: EX.lang,
    name: EX.info.name, sbd: EX.info.sbd, lop: EX.info.lop, truong: EX.info.truong, free: !!EX.info.free,
    score: g.score, score10: g.score10, p1: g.p1, p2: g.p2, p3: g.p3, dur: Math.round((now.getTime() - EX.t0) / 1000),
    startAt: EX.startAt, submitAt: now.toISOString(), warns: EX.warns || 0, auto: why || '',
    schoolId: EX.info.schoolId || '', examSchool: (EX.cfg && EX.cfg.examSchool) || (/^EX_/.test(EX.topic) ? '' : 'APP'), examOwner: (EX.cfg && EX.cfg.examOwner) || '', examId: (EX.cfg && EX.cfg.examId) || '', enPts: EX.enPts || 0, show: EX.cfg ? !!EX.cfg.show : undefined,
    paper: EX.items.map(x => [x.t, x.p, x.i, x.en ? 1 : 0]), ord: EX.ord, ans: EX.ans, key: sha256hex(norm(EX.info.name) + '|' + norm(EX.info.sbd) + '|' + norm(EX.info.truong)).slice(0, 16)
  };
  const all = store.get(LS_RES, []); all.push(rec); store.set(LS_RES, all);
  localStorage.removeItem(LS_PROG);
  if (isFull()) try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (_) {}
  const sent = await NET.addResult(rec);
  showResult(rec, g, sent);
  EX = null; SUBMITTING = false;
}
function reviewHTML(rec, lang) {
  const old = LANG; if (lang) { LANG = lang; TEX_DEC = lang === 'en' ? '.' : ','; }
  let h = '';
  rec.paper.forEach(([t, p, i, en], k) => {
    const L0 = LANG, D0 = TEX_DEC; if (en) { LANG = 'en'; TEX_DEC = '.'; }
    const it = BANKS[t][p][i], a = rec.ans[k];
    if (k === 0 || rec.paper[k - 1][1] !== p) h += `<div class="part-h">${ui({ mc: 'part1', tf: 'part2', sa: 'part3', mt: 'part4', fl: 'part5', ms: 'part6', od: 'part7', cl: 'part8', hs: 'part9', ds: 'part10' }[p])}</div>`;
    if (BT_DANG.includes(p)) { h += `<div class="qq rv"><p class="qt"><b class="n">${ui('q')} ${k + 1}.</b> ${p === 'fl' ? ui('p5ask') : texify(tr(it.q))}</p>${p === 'ds' ? IMG(it.img) : ''}${baiTapThemHTML({ t, p, i }, it, a, k, true, rec.ord)}</div>`; LANG = L0; TEX_DEC = D0; return; }
    h += `<div class="qq rv ${en ? 'enq' : ''}">${en ? '<div class="enbadge">🇬🇧 English</div>' : ''}<p class="qt"><b class="n">${ui('q')} ${k + 1}.</b> ${texify(tr(p === 'tf' ? it.ctx : it.q))}</p>${IMG(it.img)}`;
    if (p === 'mc') h += `<div class="mcopts">` + rec.ord[k].map((oi, pos) => `<button class="opt ${oi === it.a ? 'key' : ''} ${a === oi ? (oi === it.a ? 'sel' : 'wrongsel') : ''}" tabindex="-1"><span class="L">${LETTERS[pos]}.</span><span>${texify(tr(it.o[oi]))}</span></button>`).join('') + `</div>`;
    if (p === 'tf') h += `<table class="tf">` + it.s.map((s, j) => `<tr><td class="s">${'abcd'[j]}) ${texify(tr(s[0]))}${s[3] ? `<div class="explain">💡 ${texify(tr(s[3]))}</div>` : ''}</td><td class="nowrap">${ui('yourAns')}: <b>${a[j] === null ? '—' : a[j] ? ui('T') : ui('F')}</b><br>${ui('keyAns')}: <b class="${a[j] === s[1] ? 'rv-ok' : 'rv-no'}">${s[1] ? ui('T') : ui('F')}</b></td></tr>`).join('') + `</table>`;
    if (p === 'sa') h += `<p>${ui('yourAns')}: <b>${esc(dispAns(a || '—'))}</b> · ${ui('keyAns')}: <b class="${saCorrect(it, a) ? 'rv-ok' : 'rv-no'}">${dispAns(it.a)}</b></p>`;
    if (it.e) h += `<div class="explain">💡 ${texify(tr(it.e))}</div>`;
    h += `</div>`; LANG = L0; TEX_DEC = D0;
  });
  LANG = old; TEX_DEC = old === 'en' ? '.' : ',';
  return h;
}
/* ================== LỜI CHÚC MỪNG / ĐỘNG VIÊN ================== */
function cheer(rec) {
  const s = rec.score10, who = `${esc(rec.name)} (${ui('sbd')} ${esc(rec.sbd)})`;
  let lv = 'c5', msg;
  if (s >= 9) { lv = 'c1'; msg = ui('cheer1', { n: who }); }
  else if (s >= 8) { lv = 'c2'; msg = ui('cheer2', { n: who }); }
  else if (s >= 6.5) { lv = 'c3'; msg = ui('cheer3', { n: who }); }
  else if (s >= 5) { lv = 'c4'; msg = ui('cheer4', { n: who }); }
  else msg = ui('cheer5', { n: who });
  return { lv, html: `<div class="cheer ${lv}"><div class="ce">${{ c1: '🏆🎉🌟', c2: '🎉👏', c3: '💪🙂', c4: '✅🙂', c5: '📖💪' }[lv]}</div><div class="ct">${msg}</div></div>` };
}
function confetti(big) {
  const cv = document.createElement('canvas'); cv.className = 'confetti'; document.body.appendChild(cv);
  const ctx = cv.getContext('2d'), W = cv.width = innerWidth, H = cv.height = innerHeight, cols = ['#ff1744', '#ffd600', '#00e676', '#2979ff', '#d500f9', '#ff9100'];
  const P = Array.from({ length: big ? 220 : 110 }, () => ({ x: Math.random() * W, y: -20 - Math.random() * H * .5, vx: (Math.random() - .5) * 4, vy: 2 + Math.random() * 4, r: 4 + Math.random() * 6, a: Math.random() * 6, c: cols[Math.floor(Math.random() * cols.length)] }));
  const t0 = performance.now();
  (function f(t) { ctx.clearRect(0, 0, W, H); P.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += .05; p.a += .15; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); ctx.restore(); });
    if (t - t0 < 4500) requestAnimationFrame(f); else cv.remove(); })(t0);
}
/* ================== VỊ THỨ (theo điểm, rồi theo thời gian làm bài) ================== */
async function boardRows(topic, mode) {
  let rows = store.get(LS_RES, []).filter(r => r.topic === topic && r.mode === mode).map(r => ({ key: r.key || norm(r.name) + '|' + norm(r.sbd), score: r.score, dur: r.dur, lop: r.lop, truong: r.truong, id: r.id }));
  let server = false;
  try { const s = await NET.board(topic, mode); if (s) { server = true; const ids = new Set(s.map(x => x.id)); rows = s.concat(rows.filter(r => !ids.has(r.id))); } } catch (_) {}
  return { rows, server };
}
async function computeRank(rec) {
  const { rows, server } = await boardRows(rec.topic, rec.mode);
  const best = {}; // mỗi học sinh tính bài tốt nhất
  rows.forEach(r => { const b = best[r.key]; if (!b || r.score > b.score || (r.score === b.score && r.dur < b.dur)) best[r.key] = r; });
  best[rec.key] = { key: rec.key, score: rec.score, dur: rec.dur, lop: rec.lop, truong: rec.truong };
  const list = Object.values(best), better = r => r.score > rec.score || (r.score === rec.score && r.dur < rec.dur);
  const rank = arr => ({ pos: 1 + arr.filter(r => r.key !== rec.key && better(r)).length, of: arr.length });
  const sch = list.filter(r => norm(r.truong) === norm(rec.truong)), cls = sch.filter(r => norm(r.lop) === norm(rec.lop));
  return { all: rank(list), sch: rank(sch), cls: rank(cls), server };
}
function showResult(rec, g, sent) {
  const canReview = rec.mode === 'practice' || (rec.show !== undefined ? rec.show : SET.showAnswers), ch = cheer(rec);
  let h = `<div class="pb">${rec.auto === 'away' ? `<div class="fb show bad">⛔ ${ui('autoSubmitted', { g: SET.graceSec })}</div>` : rec.auto === 'time' ? `<div class="fb show info">⏰ ${ui('timeUp')}</div>` : ''}
    ${ch.html}
    <div class="scorebox"><div>${ui('scale10')}<b class="big10">${num1(g.score10)}</b>/ 10</div><div>${ui('total')}<b>${num2(g.score)}</b>/ ${num2(g.max).replace(/([,.]\d*?)0+$/, '$1').replace(/[,.]$/, '')}</div><div>I<b>${num2(g.p1)}</b>/ ${num2(g.m1).replace(/([,.]\d*?)0+$/, '$1').replace(/[,.]$/, '')}</div><div>II<b>${num2(g.p2)}</b>/ ${num2(g.m2).replace(/([,.]\d*?)0+$/, '$1').replace(/[,.]$/, '')}</div><div>III<b>${num2(g.p3)}</b>/ ${num2(g.m3).replace(/([,.]\d*?)0+$/, '$1').replace(/[,.]$/, '')}</div></div>
    ${g.bn ? `<div class="fb show info">🧩 ${ui('extraRes', { k: g.bo, n: g.bn })}</div>` : ''}
    <div class="rankbox" id="rankBox"><b>🏅 ${ui('rankTitle')}</b><div class="rk"><span>⏳ ${ui('rankLoading')}</span></div></div>
    <p>👤 <b>${esc(rec.name)}</b> · ${esc(rec.sbd)} · ${esc(rec.lop)} · ${esc(rec.truong)}<br>⏱ ${ui('duration')}: <b>${fmtDurL(rec.dur)}</b> · 📤 ${ui('submittedAt')}: <b>${fmtStampL(rec.submitAt)}</b>${rec.warns ? ` · ⚠️ ${ui('warnings')}: <b>${rec.warns}</b>` : ''}
    ${sent === 'sent' ? '<br>' + ui('sent') : sent === 'fail' ? '<br>' + ui('sendFail') : ''}</p>
    ${canReview ? reviewHTML(rec) : `<div class="fb show info">🔒 ${ui('reviewHidden')}</div>`}</div>`;
  const ov = modal('exam', '📊 ' + ui('result') + ' – ' + esc(topicName(rec.topic)), '', `<button class="btn ghost" onclick="closeModal('exam')">${ui('close')}</button><button class="btn main" id="rvAgain">${ui('again')}</button>`);
  ov.classList.remove('testmode');
  ov.querySelector('.pb').outerHTML = h;
  $('#rvAgain').onclick = () => { closeModal('exam'); openStart(rec.mode, rec.topic); };
  if (rec.score10 >= 8) confetti(rec.score10 >= 9);
  computeRank(rec).then(r => {
    const box = $('#rankBox'); if (!box) return;
    box.querySelector('.rk').innerHTML = `<span>🌐 ${ui('rankAll')}: <b>${r.all.pos}/${r.all.of}</b></span><span>🏫 ${ui('rankSch')}: <b>${r.sch.pos}/${r.sch.of}</b></span><span>👥 ${ui('rankCls')}: <b>${r.cls.pos}/${r.cls.of}</b></span>`
      + `<small>${ui('rankNote', { m: rec.mode === 'test' ? ui('test') : ui('practice') })}${r.server ? '' : ' ' + ui('rankLocal')}</small>`;
  });
}

/* ================== CHỐNG GIAN LẬN (chỉ ở chế độ Kiểm tra) ================== */
const AC = {
  on: false, w0: 0, h0: 0, timer: null,
  block(e) { if (AC.on && !(e.target && e.target.id === 'saIn' && e.type !== 'copy' && e.type !== 'cut')) e.preventDefault(); },
  away(reason) {
    if (!AC.on || !EX || EX.awayAt) return;
    EX.awayAt = Date.now(); EX.warns = (EX.warns || 0) + 1; saveProg(); alarmStart(); showGuard();
    clearInterval(AC.timer);
    AC.timer = setInterval(() => {
      if (!EX || !EX.awayAt) return clearInterval(AC.timer);
      const left = SET.graceSec - Math.floor((Date.now() - EX.awayAt) / 1000);
      const el = $('#gCount'); if (el) el.textContent = Math.max(0, left);
      if (left <= 0) { clearInterval(AC.timer); autoSubmit('away'); }
    }, 250);
  },
  check() { // gọi khi có thể đã quay lại
    if (!AC.on || !EX) return;
    if (EX.awayAt && Date.now() - EX.awayAt > SET.graceSec * 1000) { autoSubmit('away'); return; }
  },
  vis() { if (document.hidden) AC.away('hidden'); else AC.check(); },
  blur() { AC.away('blur'); },
  focus() { AC.check(); },
  fs() { if (AC.on && SET.fullscreen && canFull() && !isFull()) AC.away('fullscreen'); },
  resize() { if (!AC.on) return; const a = innerWidth * innerHeight, a0 = AC.w0 * AC.h0; const rot = (innerWidth > innerHeight) !== (AC.w0 > AC.h0); if (rot) { AC.w0 = innerWidth; AC.h0 = innerHeight; return; } if (a < a0 * 0.6) AC.away('split'); },
  /* Cửa sổ quá nhỏ so với màn hình: cửa sổ nổi / chia đôi màn hình (Android, iPad) hoặc cửa sổ không phóng to (Windows, macOS) */
  small() {
    const sw = screen.width || innerWidth, sh = screen.height || innerHeight;
    if (laCamUng()) {
      const land = innerWidth > innerHeight, W = land ? Math.max(sw, sh) : Math.min(sw, sh), H = land ? Math.min(sw, sh) : Math.max(sw, sh);
      return innerWidth < W * 0.85 || innerHeight < H * 0.55;
    }
    const aw = screen.availWidth || sw, ah = screen.availHeight || sh;
    return (outerWidth || innerWidth) < aw * 0.9 || (outerHeight || innerHeight) < ah * 0.85;
  },
  poll() {
    if (!AC.on || !EX || EX.mode !== 'test') return;
    if (Date.now() - AC.t0 < 4000) return; // chờ trình duyệt vào toàn màn hình
    if (!document.hasFocus()) { AC.nf = (AC.nf || 0) + 1; if (AC.nf >= 2) AC.away('nofocus'); } else AC.nf = 0;
    if (AC.small()) AC.away('small');
  },
  key(e) { if (!AC.on) return; const k = (e.key || '').toLowerCase(); if (k === 'printscreen' || ((e.ctrlKey || e.metaKey) && ['c', 'p', 's', 'u', 'a', 'x'].includes(k))) { e.preventDefault(); if (k === 'printscreen') AC.away('print'); } },
  start() {
    if (AC.on) return; AC.on = true; AC.w0 = innerWidth; AC.h0 = innerHeight; AC.t0 = Date.now(); AC.nf = 0;
    clearInterval(AC.pt); AC.pt = setInterval(AC.poll, 700);
    ['copy', 'cut', 'contextmenu', 'dragstart'].forEach(ev => document.addEventListener(ev, AC.block, true));
    document.addEventListener('visibilitychange', AC.vis); window.addEventListener('blur', AC.blur); window.addEventListener('focus', AC.focus);
    document.addEventListener('fullscreenchange', AC.fs); document.addEventListener('webkitfullscreenchange', AC.fs); window.addEventListener('resize', AC.resize);
    document.addEventListener('keydown', AC.key, true); document.addEventListener('keyup', AC.key, true); window.addEventListener('pagehide', () => saveProg());
    document.body.classList.add('exam-on');
  },
  stop() {
    AC.on = false; clearInterval(AC.timer); clearInterval(AC.pt);
    ['copy', 'cut', 'contextmenu', 'dragstart'].forEach(ev => document.removeEventListener(ev, AC.block, true));
    document.removeEventListener('visibilitychange', AC.vis); window.removeEventListener('blur', AC.blur); window.removeEventListener('focus', AC.focus);
    document.removeEventListener('fullscreenchange', AC.fs); document.removeEventListener('webkitfullscreenchange', AC.fs); window.removeEventListener('resize', AC.resize);
    document.removeEventListener('keydown', AC.key, true); document.removeEventListener('keyup', AC.key, true);
    document.body.classList.remove('exam-on');
  }
};
function showGuard() {
  let g = $('#guard');
  if (!g) { g = document.createElement('div'); g.id = 'guard'; document.body.appendChild(g); }
  g.innerHTML = `<div><h2>${ui('warnTitle')}</h2><div class="gcount" id="gCount">${SET.graceSec}</div><p>${ui('warnBody', { s: SET.graceSec })}</p><button class="btn warm bigbtn" id="gBack">${ui('backToTest')}</button></div>`;
  g.classList.add('show');
  $('#gBack').onclick = () => {
    if (!EX) return hideGuard();
    if (Date.now() - EX.awayAt > SET.graceSec * 1000) return autoSubmit('away');
    if (SET.fullscreen && canFull() && !isFull()) goFull();
    if (AC.small()) { toast(laCamUng() ? '⚠️ Hãy tắt cửa sổ nổi / chia đôi màn hình và mở trình duyệt toàn màn hình.' : '⚠️ Hãy phóng to cửa sổ trình duyệt (nút ☐ hoặc phím F11) rồi bấm lại.'); return; }
    EX.awayAt = null; AC.nf = 0; saveProg(); clearInterval(AC.timer); hideGuard();
  };
}
function hideGuard() { alarmStop(); const g = $('#guard'); if (g) g.classList.remove('show'); }

/* ================== HƯỚNG DẪN ================== */
function openHelp() {
  const H = {
    vi: `<h3>1. Phòng thí nghiệm ảo</h3><ul><li>Ở <b>Trang chủ</b> chọn một bài → <b>Vào phòng thí nghiệm</b>. Dùng các thẻ trong phòng thí nghiệm để làm thí nghiệm (kéo thả bằng chuột hoặc ngón tay).</li></ul>
<h3>2. Luyện tập (tự học)</h3><ul><li>Bấm <b>📝 Luyện tập</b>, chọn chủ đề và ngôn ngữ, tìm tên của em (gõ vài chữ trong họ tên rồi chọn) hoặc chọn <b>Thí sinh tự do</b>.</li><li>Trả lời từng câu, bấm <b>✔ Kiểm tra đáp án</b> để xem đúng/sai và <b>lời giải chi tiết</b>. Được quay lại câu trước. Không có chống gian lận.</li></ul>
<h3>3. Kiểm tra</h3><ul><li>Bấm <b>🧪 Kiểm tra</b>, nhập thông tin, đọc quy chế, <b>bật chế độ Không làm phiền</b> rồi xác nhận.</li><li>Mỗi lần một câu, phải trả lời mới sang câu tiếp, không quay lại. Phần III nhập tối đa 4 kí tự; câu chọn nhận định ghi số thứ tự tăng dần, viết liền (ví dụ 135).</li><li>Rời màn hình → cảnh báo đếm ngược; quá thời gian cho phép sẽ <b>tự thu bài</b>. Hết giờ cũng tự thu bài.</li><li>Đáp án, lời giải chỉ hiện nếu giáo viên cho phép.</li></ul>
<h3>4. Ngôn ngữ · Âm thanh · Lượt truy cập</h3><ul><li>Chọn Tiếng Việt / English / Français ở góc trên. Nút 🔊 bật/tắt tiếng "ping – pong". Nút 👁 xem số lượt truy cập.</li></ul>
<h3>5. Giáo viên – 🔐 Quản trị</h3><ul><li>Xem, lọc, sắp xếp, kết xuất Excel kết quả; tải danh sách học sinh; cài đặt thời gian, thời gian cho phép rời màn hình, cho xem đáp án; chọn nơi lưu trữ (máy này / Google Sheets / Firebase); xoá kết quả (cần mật khẩu cấp cao).</li></ul>`,
    en: `<h3>1. Virtual labs</h3><ul><li>On the <b>Home</b> page choose a lesson → <b>Open the lab</b>. Use the tabs to run experiments (drag with mouse or finger). The labs are in Vietnamese.</li></ul>
<h3>2. Practice (self-study)</h3><ul><li>Click <b>📝 Practice</b>, choose topic and language, search your name (type part of it and pick it) or tick <b>Independent candidate</b>.</li><li>Answer each question and press <b>✔ Check answer</b> to see whether it is right and a <b>detailed explanation</b>. You may go back. No anti-cheating.</li></ul>
<h3>3. Test</h3><ul><li>Click <b>🧪 Test</b>, fill in your details, read the rules, <b>turn on Do Not Disturb</b> and confirm.</li><li>One question at a time; answer to continue; no going back. Part III: at most 4 characters; for statement questions write the numbers in increasing order (e.g. 135).</li><li>Leaving the screen starts a countdown; if you do not return in time the test is <b>submitted automatically</b>. It is also submitted when time is up.</li><li>Answers and explanations are shown only if the teacher allows it.</li></ul>
<h3>4. Language · Sound · Visits</h3><ul><li>Choose Tiếng Việt / English / Français at the top. 🔊 toggles the "ping-pong" sound. 👁 shows the number of visits.</li></ul>`,
    fr: `<h3>1. Laboratoires virtuels</h3><ul><li>Sur la page <b>Accueil</b>, choisis une leçon → <b>Ouvrir le labo</b>. Utilise les onglets pour faire les expériences (glisser à la souris ou au doigt). Les labos sont en vietnamien.</li></ul>
<h3>2. Entraînement</h3><ul><li>Clique <b>📝 Entraînement</b>, choisis le thème et la langue, cherche ton nom (tape une partie puis choisis-le) ou coche <b>Candidat libre</b>.</li><li>Réponds puis appuie sur <b>✔ Vérifier</b> pour voir la correction et une <b>explication détaillée</b>. Retour possible. Pas d'anti-triche.</li></ul>
<h3>3. Contrôle</h3><ul><li>Clique <b>🧪 Contrôle</b>, remplis tes informations, lis le règlement, <b>active Ne pas déranger</b> et confirme.</li><li>Une question à la fois, réponse obligatoire, pas de retour. Partie III : 4 caractères au plus ; pour les affirmations, écris les numéros dans l'ordre croissant (ex. 135).</li><li>Quitter l'écran déclenche un compte à rebours ; sans retour à temps, la copie est <b>ramassée automatiquement</b>. Idem à la fin du temps.</li><li>Les corrigés ne s'affichent que si le professeur l'autorise.</li></ul>
<h3>4. Langue · Son · Visites</h3><ul><li>Choisis Tiếng Việt / English / Français en haut. 🔊 active le son « ping-pong ». 👁 affiche le nombre de visites.</li></ul>`
  };
  modal('help', '❓ ' + ui('help'), `<div class="help">${H[LANG]}</div>`, `<button class="btn main" onclick="closeModal('help')">${ui('ok')}</button>`);
}

/* ================== QUẢN TRỊ (giao diện tiếng Việt dành cho giáo viên) ================== */
let ADM = { sort: 'timeDesc', topic: 'ALL', mode: 'ALL', lop: 'ALL', truong: 'ALL', sel: new Set(), f: { q: '', d1: '', d2: '', s1: null, s2: null } };
async function openAdmin() {
  if (CITY.on()) return openCityAdmin();
  if (sessionStorage.getItem('PDLA_admin') !== pwHash('admin')) {
    const pw = await askPassword('🔐 Đăng nhập quản trị', 'Nhập <b>mật khẩu quản trị</b> (dành cho giáo viên).');
    if (pw === null) return;
    const h = hashPw(pw); if (h !== pwHash('admin')) { toast('✘ Sai mật khẩu quản trị'); return; }
    sessionStorage.setItem('PDLA_admin', h);
  }
  renderAdmin('res');
}
async function requireSuper(what) {
  if (CITY.on() && CITY.U) return cityReauth(what);
  const pw = await askPassword('🛡 Bảo mật cấp cao', `${what}<br>Thao tác này làm thay đổi cấu hình của phần mềm – nhập <b>mật khẩu cấp cao</b>:`);
  if (pw === null) return false;
  if (hashPw(pw) !== pwHash('super')) { toast('✘ Sai mật khẩu cấp cao – chưa thay đổi gì'); return false; }
  return true;
}
const MODE_VI = { test: 'Kiểm tra', practice: 'Luyện tập', card: 'Chấm thẻ ABCD' }, LANG_VI = { vi: 'Tiếng Việt', en: 'English', fr: 'Français' };
function filtered() {
  let a = store.get(LS_RES, []);
  a = a.filter(r => (ADM.topic === 'ALL' || r.topic === ADM.topic) && (ADM.mode === 'ALL' || r.mode === ADM.mode) && (ADM.lop === 'ALL' || r.lop === ADM.lop) && (ADM.truong === 'ALL' || r.truong === ADM.truong) && khopBoLoc(r, ADM.f));
  const cmp = (x, y) => String(x).localeCompare(String(y), 'vi', { numeric: true });
  const ln = n => { const p = String(n).trim().split(' '); return p[p.length - 1] + ' ' + n; };
  const by = {
    timeAsc: (x, y) => x.submitAt.localeCompare(y.submitAt), timeDesc: (x, y) => y.submitAt.localeCompare(x.submitAt),
    scoreDesc: (x, y) => y.score - x.score || x.dur - y.dur, scoreAsc: (x, y) => x.score - y.score || y.dur - x.dur,
    lop: (x, y) => cmp(x.lop, y.lop) || cmp(ln(x.name), ln(y.name)), truong: (x, y) => cmp(x.truong, y.truong) || cmp(x.lop, y.lop) || cmp(ln(x.name), ln(y.name)),
    topic: (x, y) => cmp(x.topic, y.topic) || y.score - x.score, name: (x, y) => cmp(ln(x.name), ln(y.name))
  };
  return a.slice().sort(by[ADM.sort]);
}
function renderAdmin(tab) {
  const all = store.get(LS_RES, []), roster = store.get(LS_ROSTER, []), bk = BK();
  const opt = (v, t, cur) => `<option value="${esc(v)}" ${cur === v ? 'selected' : ''}>${esc(t)}</option>`;
  const uniq = k => [...new Set(all.map(r => r[k]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi', { numeric: true }));
  const body = `<div class="adm-tabs"><button data-t="res">📊 Kết quả (${all.length})</button><button data-t="ros">👥 Danh sách HS (${roster.length})</button><button data-t="set">⚙️ Cài đặt thời gian &amp; đề</button><button data-t="gv">📄 Đề của giáo viên (Word/PDF)</button><button data-t="pub">🔗 Phát đề (link, QR)</button><button data-t="card">🪪 Thẻ trả lời ABCD</button><button data-t="srv">☁️ Lưu trữ &amp; máy chủ</button><button data-t="sec">🔑 Bảo mật</button></div>
  <div class="adm-sec" id="adm-res">
    <div class="row"><select class="sel" id="aTopic">${opt('ALL', 'Tất cả chủ đề', ADM.topic)}${ALLT().map(t => opt(t.id, t.name.vi, ADM.topic)).join('')}${opt('GV', 'Đề của giáo viên', ADM.topic)}${opt('CARD', 'Chấm bằng thẻ ABCD', ADM.topic)}</select>
      <select class="sel" id="aMode">${opt('ALL', 'Mọi chế độ', ADM.mode)}${opt('test', 'Kiểm tra', ADM.mode)}${opt('practice', 'Luyện tập', ADM.mode)}${opt('card', 'Chấm thẻ ABCD', ADM.mode)}</select>
      <select class="sel" id="aLop">${opt('ALL', 'Mọi lớp', ADM.lop)}${uniq('lop').map(v => opt(v, 'Lớp ' + v, ADM.lop)).join('')}</select>
      <select class="sel" id="aTruong">${opt('ALL', 'Mọi trường', ADM.truong)}${uniq('truong').map(v => opt(v, v, ADM.truong)).join('')}</select>
      <select class="sel" id="aSort">${[['timeAsc', 'Thời gian nộp: tăng dần'], ['timeDesc', 'Thời gian nộp: giảm dần'], ['scoreDesc', 'Điểm: cao → thấp'], ['scoreAsc', 'Điểm: thấp → cao'], ['lop', 'Theo lớp'], ['truong', 'Theo trường'], ['topic', 'Theo chủ đề'], ['name', 'Theo tên A → Z']].map(([v, t]) => opt(v, t, ADM.sort)).join('')}</select></div>
    ${boLocHTML('aF', ADM.f)}
    <div class="row"><button class="btn main" id="aXlsx">⬇ Kết xuất Excel</button><button class="btn" id="aPull">☁️ Lấy kết quả từ máy chủ</button><button class="btn ghost" id="aDelSel">🗑 Xoá đã chọn</button><button class="btn ghost" id="aDelAll">🗑 Xoá tất cả (theo bộ lọc)</button></div>
    <div id="aStat" class="note"></div><div class="adm-wrap"><table class="adm-table" id="aTbl"></table></div></div>
  <div class="adm-sec" id="adm-ros"><p>Cột: <b>STT, Họ và tên, Số báo danh, Lớp, Trường</b>. Tải file mẫu → điền → tải lên (.xlsx hoặc .csv). Danh sách được dùng để học sinh gõ vài chữ của họ tên và chọn tên mình.</p>
    <div class="row"><button class="btn" id="rTpl">⬇ Tải file mẫu (Excel)</button><label class="btn main">⬆ Tải danh sách lên<input type="file" id="rFile" accept=".xlsx,.csv" hidden></label><button class="btn" id="rExp">⬇ Tình trạng làm bài</button><button class="btn ghost" id="rClr">Xoá danh sách</button></div>
    <div class="fb" id="rFb"></div><div class="adm-wrap"><table class="adm-table" id="rTbl"></table></div></div>
  <div class="adm-sec" id="adm-set">
    <datalist id="mins"><option value="15"><option value="20"><option value="30"><option value="40"><option value="45"><option value="60"><option value="90"></datalist>
    <div class="form-grid">
    <label>⏳ Thời gian làm bài <b>KIỂM TRA</b> (phút)<input type="number" id="cMin" min="5" max="180" list="mins" value="${SET.testMinutes}"><span class="presets" data-for="cMin">${[20, 40, 45, 60].map(v => `<button class="btn ghost sm" data-v="${v}">${v} phút</button>`).join('')}</span></label>
    <label>📝 Thời gian <b>LUYỆN TẬP</b> (phút)<input type="number" id="cPMin" min="5" max="180" list="mins" value="${SET.practiceMinutes || 45}"><span class="presets" data-for="cPMin">${[20, 40, 45, 60].map(v => `<button class="btn ghost sm" data-v="${v}">${v} phút</button>`).join('')}</span></label>
    <label>Thời gian cho phép rời màn hình trước khi tự thu bài (giây)<input type="number" id="cGrace" min="3" max="60" value="${SET.graceSec}"></label>
    <label>Nguồn đề cho học sinh<select id="cSrc"><option value="both" ${SET.source === 'both' ? 'selected' : ''}>Cả đề của phần mềm và đề của giáo viên</option><option value="app" ${SET.source === 'app' ? 'selected' : ''}>Chỉ đề của phần mềm</option><option value="gv" ${SET.source === 'gv' ? 'selected' : ''}>Chỉ đề của giáo viên (đề Word đã tải lên)</option></select></label></div>
    <label class="chk"><input type="checkbox" id="cShow" ${SET.showAnswers ? 'checked' : ''}> Cho học sinh xem <b>đáp án và lời giải</b> sau khi nộp bài kiểm tra</label>
    <label class="chk"><input type="checkbox" id="cFull" ${SET.fullscreen ? 'checked' : ''}> Yêu cầu làm bài ở <b>chế độ toàn màn hình</b> (máy tính, Android); thoát toàn màn hình bị tính là rời màn hình</label>
    <div class="row"><button class="btn main" id="cSave">💾 Lưu cài đặt</button></div><p class="note">Nếu đã kết nối máy chủ, cài đặt được gửi lên để <b>mọi máy học sinh</b> dùng chung. Có thể gắn sẵn vào file HTML ở thẻ ☁️.</p><div class="fb" id="cFb"></div></div>
  <div class="adm-sec" id="adm-gv">
    <p><b>Đề của giáo viên</b>: tải đề <b>Word (.docx)</b> hoặc <b>PDF</b> lên – phần mềm tự <b>định dạng lại theo mẫu</b> (tách phương án, nhận đáp án từ dòng "Đáp án", từ phương án gạch chân/tô đỏ hoặc từ bảng đáp án cuối đề, xếp câu vào đúng Phần I – II – III, bỏ phần tự luận). Thầy cô xem lại, tải bản Word đã chuẩn hoá nếu cần sửa, rồi bấm <b>Dùng đề này</b> (cần mật khẩu cấp cao). Học sinh thấy thêm mục <b>"${esc(gvTitle())}"</b>; mỗi lần làm bài phần mềm tự trộn câu và trộn phương án A, B, C, D.</p>
    <div class="row"><button class="btn" id="wTpl">⬇ Tải mẫu đề (.docx)</button><label class="btn main">🛠 Định dạng đề theo mẫu – tải đề Word / PDF lên<input type="file" id="wFile" accept=".docx,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" hidden></label><button class="btn" id="wCur">⬇ Tải đề đang dùng (Word chuẩn)</button><button class="btn ghost" id="wDel">🗑 Xoá đề của giáo viên</button></div>
    <div class="fb" id="wFb"></div><div id="wNorm"></div><div id="wPrev"></div></div>
  <div class="adm-sec" id="adm-pub">${pubAdminHTML()}</div>
  <div class="adm-sec" id="adm-card">${cardAdminHTML()}</div>
  <div class="adm-sec" id="adm-srv">
    <p><b>Nơi lưu kết quả</b>. Nếu chỉ lưu "trên máy này", kết quả của học sinh nằm trên chính thiết bị học sinh làm bài. Muốn gom kết quả từ nhiều thiết bị, hãy dùng Google Sheets hoặc Firebase.</p>
    <div class="row"><label class="chk"><input type="radio" name="bk" value="local" ${bk.backend === 'local' ? 'checked' : ''}> Chỉ máy này</label><label class="chk"><input type="radio" name="bk" value="sheets" ${bk.backend === 'sheets' ? 'checked' : ''}> Google Sheets</label><label class="chk"><input type="radio" name="bk" value="firebase" ${bk.backend === 'firebase' ? 'checked' : ''}> Firebase – chế độ thành phố</label></div>
    <fieldset class="fs" id="fsSheets"><legend>Google Sheets</legend><div class="form-grid"><label>URL ứng dụng web (…/exec)<input id="gUrl" value="${esc(bk.sheetUrl || '')}"></label><label>Mã bí mật SECRET (chỉ lưu trên máy giáo viên)<input id="gKey" type="password" value="${esc(store.get('PDLA_KHTN6_sheetKey', ''))}"></label></div><div class="row"><button class="btn" id="gCode">⬇ Tải mã máy chủ Apps Script</button></div></fieldset>
    <fieldset class="fs" id="fsFb"><legend>Firebase – chế độ thành phố (tài khoản giáo viên, phân quyền theo trường)</legend>${connectHTML()}</fieldset>
    <div class="row"><button class="btn main" id="sSave">💾 Lưu cấu hình trên máy này</button><button class="btn" id="sTest">🔌 Kiểm tra kết nối</button><button class="btn warm" id="sExport">⬇ Tải bản HTML đã gắn cấu hình (gửi cho học sinh)</button></div>
    <div class="fb" id="sFb"></div>
    <details class="howto"><summary>📘 Hướng dẫn cài đặt Firebase (miễn phí)</summary><ol>
      <li>Vào <b>console.firebase.google.com</b> → Thêm dự án → đặt tên (ví dụ <i>pdla-khtn6-thanhthuy</i>).</li>
      <li><b>Build → Authentication → Get started</b>: bật <b>Anonymous</b> và <b>Email/Password</b>. Ở thẻ Users, thêm tài khoản email + mật khẩu của giáo viên.</li>
      <li><b>Build → Firestore Database → Create database</b> (chọn vị trí asia-southeast1). Vào thẻ <b>Rules</b>, dán nội dung file quy tắc tải ở nút trên, <b>thay email giáo viên</b> rồi Publish.</li>
      <li><b>Project settings → General → Your apps → Web (&lt;/&gt;)</b>: tạo ứng dụng web, sao chép <b>apiKey</b> và <b>projectId</b> vào ô trên.</li>
      <li>Chọn Firebase → Lưu → Kiểm tra kết nối → Đăng nhập Firebase → bấm <b>Tải bản HTML đã gắn cấu hình</b> và gửi file đó (hoặc đưa lên web) cho học sinh.</li></ol>
      <p class="note">apiKey của Firebase không phải mật khẩu; dữ liệu được bảo vệ bằng quy tắc bảo mật: học sinh chỉ được <b>nộp</b> bài, chỉ tài khoản giáo viên mới được <b>xem, xoá</b> kết quả.</p></details>
    <details class="howto"><summary>📘 Hướng dẫn cài đặt Google Sheets</summary><ol><li>Tạo Google Sheets mới → Tiện ích mở rộng → Apps Script → dán mã tải ở nút trên → đổi <code>SECRET</code> → Lưu.</li><li>Triển khai → Tùy chọn triển khai mới → Ứng dụng web → Thực thi: Tôi; Quyền truy cập: Bất kỳ ai → sao chép URL <code>/exec</code>.</li><li>Dán URL và SECRET vào ô trên → Lưu → Kiểm tra kết nối → Tải bản HTML đã gắn cấu hình.</li></ol></details></div>
  <div class="adm-sec" id="adm-sec"><p>Mật khẩu chỉ lưu dạng <b>mã băm SHA-256</b> (có muối, lặp 20 000 vòng). Đổi mật khẩu cần <b>mật khẩu cấp cao</b>.</p>
    <div class="form-grid"><label>Mật khẩu quản trị mới<input type="password" id="pA1" autocomplete="new-password"></label><label>Nhập lại<input type="password" id="pA2" autocomplete="new-password"></label></div><div class="row"><button class="btn main" id="pA">Đổi mật khẩu quản trị</button></div>
    <div class="form-grid"><label>Mật khẩu cấp cao mới<input type="password" id="pS1" autocomplete="new-password"></label><label>Nhập lại<input type="password" id="pS2" autocomplete="new-password"></label></div><div class="row"><button class="btn warm" id="pS">Đổi mật khẩu cấp cao</button><button class="btn ghost" id="pOut">Đăng xuất</button></div><div class="fb" id="pFb"></div></div>`;
  modal('admin', '🔐 Quản trị – Phòng học đa năng KHTN 6', body, `<button class="btn ghost" onclick="closeModal('admin')">Đóng</button>`);
  const show = t => { $$('#admin .adm-tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t)); $$('#admin .adm-sec').forEach(s => s.classList.toggle('on', s.id === 'adm-' + t)); };
  $$('#admin .adm-tabs button').forEach(b => b.onclick = () => show(b.dataset.t)); show(tab || 'res');
  $$('#admin .adm-sec').forEach(s => s.insertAdjacentHTML('afterbegin', huongDan(s.id.slice(4))));
  boLocGan('aF', ADM.f, () => { ADM.sel.clear(); draw(); });
  /* --- kết quả --- */
  const draw = () => {
    const a = filtered();
    $('#aStat').textContent = a.length ? `${a.length} bài · Trung bình ${vn2(a.reduce((s, r) => s + r.score, 0) / a.length)}/7 · Cao nhất ${vn2(Math.max(...a.map(r => r.score)))} · Thấp nhất ${vn2(Math.min(...a.map(r => r.score)))} · Bị thu tự động: ${a.filter(r => r.auto === 'away').length}` : 'Chưa có kết quả.';
    $('#aTbl').innerHTML = `<thead><tr><th><input type="checkbox" id="aAll"></th><th>STT</th><th>Họ và tên</th><th>SBD</th><th>Lớp</th><th>Trường</th><th>Chủ đề</th><th>Chế độ</th><th>Ngôn ngữ</th><th>Điểm /7</th><th>Thang 10</th><th>Thời gian làm</th><th>Thời điểm nộp</th><th>Cảnh báo</th><th>Ghi chú</th><th>Xem</th></tr></thead><tbody>` +
      a.map((r, i) => `<tr><td><input type="checkbox" data-id="${r.id}" ${ADM.sel.has(r.id) ? 'checked' : ''}></td><td>${i + 1}</td><td class="l">${esc(r.name)}</td><td>${esc(r.sbd)}</td><td>${esc(r.lop)}</td><td>${esc(r.truong)}</td><td>${esc(r.topicName)}</td><td>${MODE_VI[r.mode] || ''}</td><td>${LANG_VI[r.lang] || ''}</td><td><b>${r.mode === 'card' ? r.score + '/' + r.max + ' câu' : vn2(r.score)}</b></td><td><b>${vn1(r.score10)}</b></td><td>${fmtDur(r.dur)}</td><td>${fmtStamp(r.submitAt)}</td><td>${r.warns || 0}</td><td>${r.auto === 'away' ? '<b class="rv-no">Tự thu bài (rời màn hình)</b>' : r.auto === 'time' ? 'Hết giờ' : ''}</td><td><button class="btn ghost sm" data-v="${r.id}">👁</button></td></tr>`).join('') + '</tbody>';
    $$('#aTbl tbody input').forEach(c => c.onchange = () => c.checked ? ADM.sel.add(c.dataset.id) : ADM.sel.delete(c.dataset.id));
    $('#aAll').onchange = e => { a.forEach(r => e.target.checked ? ADM.sel.add(r.id) : ADM.sel.delete(r.id)); draw(); };
    $$('#aTbl [data-v]').forEach(b => b.onclick = () => { const r = all.find(x => x.id === b.dataset.v) || store.get(LS_RES, []).find(x => x.id === b.dataset.v); if (r.mode === 'card') return modal('rvBox', '🪪 ' + esc(r.name) + ' – ' + r.score + '/' + r.max + ' câu đúng', `<p>Phiên: <b>${esc(r.topicName)}</b> · Thẻ số ${r.card}</p><p class="mono">Bài làm: ${String(r.answers).split('').map((c, i) => `<span class="${c === r.keyStr[i] ? 'rv-ok' : 'rv-no'}">${c}</span>`).join(' ')}</p><p class="mono">Đáp án: ${r.keyStr.split('').join(' ')}</p><p>Điểm thang 10: <b>${vn1(r.score10)}</b></p>`, `<button class="btn main" onclick="closeModal('rvBox')">Đóng</button>`);
      modal('rvBox', '👁 ' + esc(r.name) + ' – ' + vn2(r.score) + '/7', reviewHTML(r, 'vi'), `<button class="btn main" onclick="closeModal('rvBox')">Đóng</button>`); });
  };
  draw();
  [['#aTopic', 'topic'], ['#aMode', 'mode'], ['#aLop', 'lop'], ['#aTruong', 'truong'], ['#aSort', 'sort']].forEach(([id, k]) => $(id).onchange = e => { ADM[k] = e.target.value; ADM.sel.clear(); draw(); });
  $('#aXlsx').onclick = () => {
    const a = filtered(); if (!a.length) return toast('Chưa có kết quả để xuất'); const now = new Date();
    download(buildXlsx({ name: 'KetQua', title: 'BẢNG KẾT QUẢ – PHÒNG HỌC ĐA NĂNG KHTN 6',
      sub: [`Sắp xếp: ${$('#aSort').selectedOptions[0].textContent} · Kết xuất lúc ${fmtStamp(now.toISOString())}`],
      head: ['STT', 'Họ và tên', 'Số báo danh', 'Lớp', 'Trường', 'Chủ đề', 'Chế độ', 'Ngôn ngữ', 'Phần I (/3)', 'Phần II (/2,5)', 'Phần III (/1,5)', 'Điểm (/7)', 'Quy đổi thang 10', 'Thời gian làm bài', 'Thời điểm bắt đầu', 'Thời điểm nộp bài', 'Số lần cảnh báo', 'Ghi chú'],
      widths: [6, 26, 13, 8, 22, 26, 11, 11, 10, 11, 11, 10, 11, 18, 26, 26, 10, 26],
      rows: a.map((r, i) => [i + 1, r.name, r.sbd, r.lop, r.truong, r.topicName, MODE_VI[r.mode] || '', LANG_VI[r.lang] || '', r2(r.p1), r2(r.p2), r2(r.p3), r2(r.score), r1(r.score10), fmtDur(r.dur), fmtStamp(r.startAt), fmtStamp(r.submitAt), r.warns || 0, r.auto === 'away' ? 'Tự động thu bài do rời màn hình' : r.auto === 'time' ? 'Hết giờ' : ''])
    }), `KetQua_KHTN6_${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}_${pad2(now.getHours())}${pad2(now.getMinutes())}.xlsx`);
  };
  $('#aPull').onclick = async () => {
    if (NET.kind() === 'local') return toast('Chưa kết nối máy chủ (thẻ ☁️ Lưu trữ & máy chủ)');
    try { toast('Đang tải từ máy chủ…'); const rows = await NET.listResults(); const cur = store.get(LS_RES, []), ids = new Set(cur.map(r => r.id)); let n = 0; rows.forEach(r => { if (r && r.id && !ids.has(r.id)) { cur.push(r); n++; } }); store.set(LS_RES, cur); toast(`✔ Đã thêm ${n} bài mới`); renderAdmin('res'); }
    catch (e) { toast('✘ ' + e.message); }
  };
  const doDelete = async ids => {
    if (!ids.length) return toast('Chưa chọn kết quả nào');
    const pw = await askPassword('🛡 Bảo mật cấp cao', `Xoá <b>${ids.length}</b> kết quả (trên máy này${NET.kind() !== 'local' ? ' và trên máy chủ' : ''}). Không thể hoàn tác. Nhập <b>mật khẩu cấp cao</b>:`);
    if (pw === null) return; if (hashPw(pw) !== pwHash('super')) return toast('✘ Sai mật khẩu cấp cao – không xoá');
    try { await NET.deleteResults(ids); } catch (e) { toast('⚠️ Máy chủ: ' + e.message); }
    const s = new Set(ids); store.set(LS_RES, store.get(LS_RES, []).filter(r => !s.has(r.id))); ADM.sel.clear(); toast(`✔ Đã xoá ${ids.length} kết quả`); renderAdmin('res');
  };
  $('#aDelSel').onclick = () => doDelete([...ADM.sel]); $('#aDelAll').onclick = () => doDelete(filtered().map(r => r.id));
  /* --- danh sách --- */
  const drawRos = () => {
    const r = store.get(LS_ROSTER, []), res = store.get(LS_RES, []);
    $('#rTbl').innerHTML = `<thead><tr><th>STT</th><th>Họ và tên</th><th>SBD</th><th>Lớp</th><th>Trường</th><th>Số bài đã nộp</th></tr></thead><tbody>` + r.map((s, i) => { const n = res.filter(x => norm(x.sbd) === norm(s.sbd) && norm(x.name) === norm(s.name)).length; return `<tr><td>${esc(s.stt || i + 1)}</td><td class="l">${esc(s.name)}</td><td>${esc(s.sbd)}</td><td>${esc(s.lop)}</td><td>${esc(s.truong)}</td><td>${n ? '✔ ' + n : '<span class="rv-no">chưa</span>'}</td></tr>`; }).join('') + '</tbody>';
  };
  drawRos();
  $('#rTpl').onclick = () => download(buildXlsx({ name: 'DanhSach', head: ['STT', 'Họ và tên', 'Số báo danh', 'Lớp', 'Trường'], widths: [6, 28, 14, 8, 26], rows: [[1, 'Nguyễn Văn An', '6A01', '6/1', 'THCS Thanh Thủy'], [2, 'Trần Thị Bình', '6A02', '6/1', 'THCS Thanh Thủy']] }), 'Mau_DanhSach_HocSinh.xlsx');
  $('#rFile').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const rows = /\.csv$/i.test(f.name) ? parseCSV(await f.text()) : await readXlsx(await f.arrayBuffer());
      const hi = rows.findIndex(r => r.some(c => /ho va ten|ho ten/.test(norm(c)))); if (hi < 0) throw new Error('Không thấy dòng tiêu đề có cột "Họ và tên"');
      const H = rows[hi].map(norm), col = re => H.findIndex(h => re.test(h));
      const ci = { stt: col(/^stt|so thu tu/), name: col(/ho va ten|ho ten/), sbd: col(/bao danh|sbd/), lop: col(/^lop/), truong: col(/truong/) };
      if (ci.sbd < 0) throw new Error('Thiếu cột "Số báo danh"');
      const list = rows.slice(hi + 1).filter(r => (r[ci.name] || '').trim()).map((r, i) => ({ stt: ci.stt >= 0 ? r[ci.stt] : i + 1, name: r[ci.name].trim(), sbd: (r[ci.sbd] || '').trim(), lop: ci.lop >= 0 ? (r[ci.lop] || '').trim() : '', truong: ci.truong >= 0 ? (r[ci.truong] || '').trim() : '' }));
      if (!await requireSuper(`Thay danh sách học sinh bằng <b>${list.length}</b> học sinh trong file "${esc(f.name)}".`)) { e.target.value = ''; return; }
      store.set(LS_ROSTER, list); let msg = `✔ Đã tải lên ${list.length} học sinh trên máy này.`;
      if (NET.kind() !== 'local') { try { await NET.setShared('roster', list); msg += ' Đã gửi lên máy chủ cho mọi máy dùng chung.'; } catch (er) { msg += ' ⚠️ Chưa gửi lên máy chủ: ' + esc(er.message); } }
      feedback($('#rFb'), 'good', msg); drawRos();
    } catch (er) { feedback($('#rFb'), 'bad', '✘ ' + esc(er.message)); }
    e.target.value = '';
  };
  $('#rExp').onclick = () => { const r = store.get(LS_ROSTER, []), res = store.get(LS_RES, []).filter(x => x.mode === 'test'); if (!r.length) return toast('Chưa có danh sách');
    download(buildXlsx({ name: 'TinhTrang', title: 'TÌNH TRẠNG LÀM BÀI KIỂM TRA', head: ['STT', 'Họ và tên', 'SBD', 'Lớp', 'Trường', ...ALLT().map(t => t.name.vi + ' (cao nhất /7)')], widths: [6, 26, 12, 8, 22, ...ALLT().map(() => 16)],
      rows: r.map((s, i) => [s.stt || i + 1, s.name, s.sbd, s.lop, s.truong, ...ALLT().map(t => { const m = res.filter(x => x.topic === t.id && norm(x.sbd) === norm(s.sbd)); return m.length ? r2(Math.max(...m.map(x => x.score))) : 'Chưa làm'; })]) }), 'TinhTrang_KHTN6.xlsx'); };
  $('#rClr').onclick = async () => { if (await requireSuper('Xoá danh sách học sinh trên máy này (không xoá kết quả).')) { store.set(LS_ROSTER, []); drawRos(); toast('✔ Đã xoá danh sách'); } };
  /* --- cài đặt --- */
  $('#cSave').onclick = async () => {
    if (!await requireSuper(`Lưu cài đặt: kiểm tra <b>${+$('#cMin').value} phút</b>, luyện tập <b>${+$('#cPMin').value} phút</b>, rời màn hình ${+$('#cGrace').value} giây…`)) return;
    SET = { testMinutes: clamp(+$('#cMin').value || 45, 5, 180), practiceMinutes: clamp(+$('#cPMin').value || 45, 5, 180), graceSec: clamp(+$('#cGrace').value || 6, 3, 60), showAnswers: $('#cShow').checked, fullscreen: $('#cFull').checked, source: $('#cSrc').value };
    store.set(LS_SET, SET); let msg = '✔ Đã lưu cài đặt trên máy này.';
    if (NET.kind() !== 'local') { try { await NET.setShared('settings', SET); msg += ' Đã gửi lên máy chủ.'; } catch (e) { msg += ' ⚠️ Chưa gửi lên máy chủ: ' + esc(e.message); } }
    feedback($('#cFb'), 'good', msg);
  };
  $$('#adm-set .presets button').forEach(b => b.onclick = e => { e.preventDefault(); $('#' + b.parentElement.dataset.for).value = b.dataset.v; });
  /* --- đề Word của giáo viên --- */
  const drawGV = () => {
    const bank = BANKS.GV;
    if (!bank) { $('#wPrev').innerHTML = '<p class="note">Chưa có đề của giáo viên.</p>'; return; }
    const nImg = ['mc', 'tf', 'sa'].reduce((s, p) => s + bank[p].filter(q => q.img).length, 0);
    $('#wPrev').innerHTML = `<div class="fb show info">📄 <b>${esc(bank.title)}</b> – Phần I: ${bank.mc.length} câu · Phần II: ${bank.tf.length} câu · Phần III: ${bank.sa.length} câu · Có hình: ${nImg} câu</div>` + previewGV(bank);
  };
  drawGV();
  $('#wTpl').onclick = () => download(makeDocxTemplate(), 'Mau_de_dinh_dang_Word_PhongDoLuongAo_KHTN6.docx');
  $('#wFile').onchange = async e => {
    const f = e.target.files[0]; if (!f) return; e.target.value = '';
    feedback($('#wFb'), 'info', '⏳ Đang đọc và định dạng lại đề "' + esc(f.name) + '"…'); $('#wNorm').innerHTML = '';
    try {
      const res = await parseExamFile(f), ok = res.bank, nOk = ok.mc.length + ok.tf.length + ok.sa.length, nAll = res.all.mc.length + res.all.tf.length + res.all.sa.length;
      const li = a => a.map(x => `<li>${esc(x)}</li>`).join('');
      let h = `<div class="normbox"><h3>🛠 Kết quả định dạng lại: "${esc(ok.title)}"</h3><p>Đọc được <b>${nAll}</b> câu trắc nghiệm · dùng được ngay <b>${nOk}</b> câu (Phần I: ${ok.mc.length} · Phần II: ${ok.tf.length} · Phần III: ${ok.sa.length}).</p>`;
      if (res.fixes.length) h += `<p><b>✔ Phần mềm đã tự chuẩn hoá:</b></p><ul class="tight">${li(res.fixes)}</ul>`;
      if (res.problems.length) h += `<p class="rv-no"><b>✘ ${res.problems.length} câu cần thầy cô bổ sung</b> (chưa đưa vào đề; trong file Word chuẩn hoá được đánh dấu "⚠ CẦN SỬA"):</p><ul class="tight">${li(res.problems)}</ul>`;
      if (res.warnings.length) h += `<p><b>⚠️ Lưu ý:</b></p><ul class="tight">${li(res.warnings)}</ul>`;
      if (res.errors.length) h += `<p class="rv-no"><b>${res.errors.map(esc).join('<br>')}</b></p>`;
      if (res.fromPdf) h += `<p class="note">📌 Đề từ PDF: nếu đề có hình, hãy tải bản Word đã chuẩn hoá, chèn hình ngay dưới câu dẫn tương ứng, rồi tải lên lại.</p>`;
      h += `<div id="wSua"></div><div class="row"><button class="btn" id="wNDoc">⬇ Tải đề đã chuẩn hoá (.docx)</button><button class="btn main" id="wUse">✔ Dùng đề này (<span id="wN">${nOk}</span> câu)</button></div><details><summary>👁 Xem trước đề đã chuẩn hoá (đáp án đánh dấu ✔)</summary>${previewGV(ok)}</details></div>`;
      $('#wFb').className = 'fb'; $('#wNorm').innerHTML = h;
      $('#wNDoc').onclick = async () => download(await bankToDocx(res.all), 'De_da_chuan_hoa_' + f.name.replace(/\.(docx|pdf)$/i, '') + '.docx');
      bangSuaDapAn(res, $('#wSua'), () => { $('#wN').textContent = ok.mc.length + ok.tf.length + ok.sa.length; });
      $('#wUse').onclick = async () => { if (!(ok.mc.length + ok.tf.length + ok.sa.length)) return toast('Đề chưa có câu nào dùng được');
        if (!await requireSuper(`Dùng đề <b>"${esc(ok.title)}"</b> (${nOk} câu) làm đề của giáo viên.`)) return;
        installGV(ok); store.set(LS_GV, ok);
        let msg = `✔ Đã nhận đề "${esc(ok.title)}": ${ok.mc.length} câu nhiều lựa chọn, ${ok.tf.length} câu đúng sai, ${ok.sa.length} câu trả lời ngắn.`;
        if (NET.kind() === 'firebase') { try { await NET.setShared('gvbank', ok); msg += '<br>☁️ Đã gửi đề lên máy chủ.'; } catch (er) { msg += '<br>⚠️ Chưa gửi lên máy chủ (' + esc(er.message) + '). Hãy dùng "Tải bản HTML đã gắn cấu hình".'; } }
        else msg += '<br>👉 Để máy học sinh có đề này, vào thẻ ☁️ và bấm <b>Tải bản HTML đã gắn cấu hình</b>.';
        feedback($('#wFb'), 'good', msg); $('#wNorm').innerHTML = ''; drawGV();
      };
    } catch (er) { feedback($('#wFb'), 'bad', '✘ ' + esc(er.message)); }
  };
  $('#wCur').onclick = async () => { if (!BANKS.GV) return toast('Chưa có đề của giáo viên'); download(await bankToDocx(BANKS.GV), 'De_giao_vien_chuan.docx'); };
  $('#wDel').onclick = async () => { if (!BANKS.GV) return toast('Chưa có đề của giáo viên'); if (await requireSuper('Xoá đề của giáo viên khỏi máy này.')) { localStorage.removeItem(LS_GV); delete BANKS.GV; drawGV(); toast('✔ Đã xoá đề của giáo viên'); } };
  pubAdminBind(); cardAdminBind();
  /* --- máy chủ --- */
  const readBK = () => ({ backend: ($('input[name=bk]:checked') || {}).value || 'local', sheetUrl: $('#gUrl').value.trim(), fb: { apiKey: $('#cxKey').value.trim(), projectId: $('#cxPid').value.trim(), super: $('#cxSup').value.trim().toLowerCase() } });
  const showFs = () => { const v = readBK().backend; $('#fsSheets').hidden = v !== 'sheets'; $('#fsFb').hidden = v !== 'firebase'; };
  $$('input[name=bk]').forEach(r => r.onchange = showFs); showFs();
  $('#sSave').onclick = async () => { if (!await requireSuper('Lưu cấu hình lưu trữ / máy chủ.')) return; store.set(LS_BK, readBK()); store.set('PDLA_KHTN6_sheetKey', $('#gKey').value); sessionStorage.removeItem('PDLA_fb_anon'); feedback($('#sFb'), 'good', '✔ Đã lưu cấu hình trên máy này. Để máy học sinh cũng dùng, hãy bấm "Tải bản HTML đã gắn cấu hình".'); };
  $('#sTest').onclick = async () => {
    if (JSON.stringify(readBK()) !== JSON.stringify(BK()) && !await requireSuper('Đổi cấu hình máy chủ để kiểm tra kết nối.')) return;
    store.set(LS_BK, readBK()); store.set('PDLA_KHTN6_sheetKey', $('#gKey').value); sessionStorage.removeItem('PDLA_fb_anon');
    try { const v = await NET.hit(false); if (!v) return feedback($('#sFb'), 'info', 'Đang ở chế độ "Chỉ máy này".'); feedback($('#sFb'), 'good', `✔ Kết nối thành công. Máy chủ ghi nhận ${(VISIT_BASE + v.total).toLocaleString('vi-VN')} lượt truy cập (đã gồm ${VISIT_BASE.toLocaleString('vi-VN')} lượt ban đầu).`); }
    catch (e) { feedback($('#sFb'), 'bad', '✘ Không kết nối được: ' + esc(e.message)); }
  };
  $('#gCode').onclick = () => download(new Blob([APPS_SCRIPT], { type: 'text/plain;charset=utf-8' }), 'MayChu_PhongDoLuongAo_AppsScript.gs.txt');
  connectBind();
  $('#sExport').onclick = () => {
    const cfg = Object.assign({}, EMBED, readBK(), { settings: SET, pubUrl: store.get(LS_PUB, '') || EMBED.pubUrl || '' });
    download(new Blob([cauHinhJS(cfg, BANKS.GV || null, store.get(LS_ROSTER, []))], { type: 'text/javascript;charset=utf-8' }), 'cau-hinh.js');
    feedback($('#sFb'), 'good', '✔ Đã tạo file <b>cau-hinh.js</b> (cấu hình máy chủ, cài đặt, đề của giáo viên, danh sách học sinh). Trên GitHub: mở thư mục <code>js</code> → <b>Add file → Upload files</b> → kéo file này vào để thay file cũ → <b>Commit changes</b>.');
  };
  /* --- bảo mật --- */
  const change = async (lvl, a, b) => {
    const p1 = $(a).value, p2 = $(b).value; if (p1.length < 8) return feedback($('#pFb'), 'bad', 'Mật khẩu mới phải có ít nhất 8 kí tự.'); if (p1 !== p2) return feedback($('#pFb'), 'bad', 'Hai lần nhập không khớp.');
    const pw = await askPassword('🛡 Bảo mật cấp cao', 'Nhập <b>mật khẩu cấp cao hiện tại</b>.'); if (pw === null) return;
    if (hashPw(pw) !== pwHash('super')) return feedback($('#pFb'), 'bad', '✘ Sai mật khẩu cấp cao.');
    const cur = store.get(LS_PW, {}); cur[lvl] = hashPw(p1); store.set(LS_PW, cur); if (lvl === 'admin') sessionStorage.setItem('PDLA_admin', cur.admin);
    $(a).value = $(b).value = ''; feedback($('#pFb'), 'good', '✔ Đã đổi mật khẩu trên máy này.');
  };
  $('#pA').onclick = () => change('admin', '#pA1', '#pA2'); $('#pS').onclick = () => change('super', '#pS1', '#pS2');
  $('#pOut').onclick = () => { sessionStorage.removeItem('PDLA_admin'); sessionStorage.removeItem('PDLA_fb_admin'); closeModal('admin'); toast('Đã đăng xuất'); };
}

/* ================== MÃ MÁY CHỦ ================== */
const APPS_SCRIPT = `/**
 * MÁY CHỦ – PHÒNG HỌC ĐA NĂNG KHTN 6 (Google Apps Script)
 * Google Sheets > Tiện ích mở rộng > Apps Script > dán mã > đổi SECRET > Lưu
 * Triển khai > Tùy chọn triển khai mới > Ứng dụng web: Thực thi với tư cách: Tôi; Ai có quyền truy cập: Bất kỳ ai
 */
const SECRET = 'DOI-MA-BI-MAT-NAY';
const HEAD = ['Mã bài','Chế độ','Chủ đề','Ngôn ngữ','Họ và tên','Số báo danh','Lớp','Trường','Phần I','Phần II','Phần III','Điểm (/7)','Thang 10','Thời gian làm (giây)','Bắt đầu','Nộp bài','Số lần cảnh báo','Ghi chú','Dữ liệu'];
function ss_(){ return SpreadsheetApp.getActiveSpreadsheet(); }
function sheet_(){ let sh=ss_().getSheetByName('KetQua'); if(!sh){ sh=ss_().insertSheet('KetQua'); sh.appendRow(HEAD); sh.setFrozenRows(1);} return sh; }
function out_(o){ return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
const P = PropertiesService.getScriptProperties();
function doPost(e){
  const lock=LockService.getScriptLock(); lock.waitLock(20000);
  try{
    const d=JSON.parse(e.postData.contents);
    if(d.action==='add'){ const r=d.rec, sh=sheet_(); const ids=sh.getRange(1,1,Math.max(1,sh.getLastRow()),1).getValues().flat();
      if(ids.indexOf(r.id)<0) sh.appendRow([r.id,r.mode,r.topicName,r.lang,r.name,r.sbd,r.lop,r.truong,r.p1,r.p2,r.p3,r.score,r.score10,r.dur,new Date(r.startAt),new Date(r.submitAt),r.warns||0,r.auto==='away'?'Tự thu bài (rời màn hình)':(r.auto==='time'?'Hết giờ':''),JSON.stringify(r)]); }
    if(d.key!==SECRET) return out_({ok:false});
    if(d.action==='set_settings') P.setProperty('settings', JSON.stringify(d.data));
    if(d.action==='set_roster') P.setProperty('roster', JSON.stringify(d.data));
    if(d.action==='delete'){ const sh=sheet_(), v=sh.getDataRange().getValues(); for(let i=v.length-1;i>=1;i--) if(d.ids.indexOf(v[i][0])>=0) sh.deleteRow(i+1); }
    return out_({ok:true});
  } finally { lock.releaseLock(); }
}
function doGet(e){
  const a=e.parameter.action||'';
  if(a==='hit'||a==='visits'){ const day='d'+Utilities.formatDate(new Date(),'Asia/Ho_Chi_Minh','yyyyMMdd');
    const lock=LockService.getScriptLock(); lock.waitLock(10000); let t=+(P.getProperty('total')||0), td=+(P.getProperty(day)||0);
    if(a==='hit'){ t++; td++; P.setProperty('total',String(t)); P.setProperty(day,String(td)); } lock.releaseLock(); return out_({ok:true,total:t,today:td}); }
  if(a==='settings'||a==='roster'){ const v=P.getProperty(a); return out_({ok:true,data:v?JSON.parse(v):null}); }
  if(a==='board'){ const v=sheet_().getDataRange().getValues(); v.shift(); const rows=[];
    v.forEach(r=>{ try{ const x=JSON.parse(r[18]); if(x.topic===e.parameter.topic&&x.mode===e.parameter.mode) rows.push({id:x.id,key:x.key||'',score:x.score,dur:x.dur,lop:x.lop,truong:x.truong}); }catch(_){} });
    return out_({ok:true,rows:rows}); }
  if(a==='list'){ if((e.parameter.key||'')!==SECRET) return out_({ok:false,error:'Sai mã bí mật'});
    const v=sheet_().getDataRange().getValues(); v.shift(); return out_({ok:true,rows:v.map(r=>{try{return JSON.parse(r[18]);}catch(_){return null;}}).filter(Boolean)}); }
  return out_({ok:true});
}`;
const FIRESTORE_RULES = `rules_version = '2';
// QUY TẮC BẢO MẬT – PHÒNG HỌC ĐA NĂNG KHTN 6
// Thay EMAIL_GIAO_VIEN@gmail.com bằng email tài khoản giáo viên đã tạo trong Authentication.
service cloud.firestore {
  match /databases/{database}/documents {
    function isTeacher() { return request.auth != null && request.auth.token.email in ['EMAIL_GIAO_VIEN@gmail.com']; }
    // Kết quả: học sinh (đăng nhập ẩn danh) chỉ được NỘP; chỉ giáo viên được XEM và XOÁ
    match /results/{id} {
      allow create: if request.auth != null && request.resource.data.json is string && request.resource.data.json.size() < 200000;
      allow read, delete: if isTeacher();
      allow update: if false;
    }
    // Bảng điểm để tính vị thứ (không chứa họ tên): mọi máy đã đăng nhập ẩn danh được đọc và nộp
    match /board/{id} {
      allow read: if request.auth != null;
      allow create: if request.auth != null && request.resource.data.keys().hasOnly(['topic','mode','key','score','dur','lop','truong']);
      allow delete: if isTeacher();
      allow update: if false;
    }
    // Cài đặt, danh sách học sinh, đề của giáo viên: mọi máy đọc được, chỉ giáo viên được ghi
    match /shared/{name} {
      allow read: if request.auth != null;
      allow write: if isTeacher();
    }
    // Bộ đếm truy cập: chỉ được tăng đúng 1 mỗi lần
    match /stats/visits {
      allow read: if true;
      allow create: if request.auth != null && request.resource.data.total == 1;
      allow update: if request.auth != null && request.resource.data.total == resource.data.total + 1;
    }
  }
}`;

/* ================== KHỞI ĐỘNG ================== */
window.khoiDong = async () => {
  LANG = store.get(LS_LANG, 'vi'); setLang(LANG);
  $('#btnHome').onclick = goHome; $('#btnPractice').onclick = () => openStart('practice', CUR_TOPIC);
  $('#btnTest').onclick = () => openStart('test', CUR_TOPIC); $('#btnHelp').onclick = openHelp; $('#btnAdmin').onclick = openAdmin;
  $('#hdVisits').onclick = showVisits; $('#btnMute').onclick = () => { MUTE = !MUTE; store.set(LS_MUTE, MUTE); renderChrome(); if (!MUTE) ping(); };
  $('#hdLang').onchange = e => setLang(e.target.value);
  $('#labBack').onclick = goHome;
  try { installGV(store.get(LS_GV, null) || window.GV_BANK_EMB || null); } catch (_) { installGV(store.get(LS_GV, null)); }
  try { const er = window.ROSTER_EMB || []; if (Array.isArray(er) && er.length && !store.get(LS_ROSTER, []).length) store.set(LS_ROSTER, er); } catch (_) {}
  renderChrome();
  countVisit(); loadSettings().then(renderChrome); loadRoster(); NET.flushOutbox();
  if (window.isSecureContext && location.protocol !== 'file:' && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  if (CITY.on()) { CITY.load(); CITY.schools().catch(() => {}); }
  const prog = store.get(LS_PROG, null);
  if (prog && prog.mode === 'test') { EX = prog; resumeExam(); return; }
  deepLink();
};
async function deepLink() {
  const h = location.hash.slice(1); if (!h) return;
  const go = h.match(/^go=(test|practice):(\w+)/);
  if (go) { history.replaceState(null, '', location.pathname + location.search); const t = go[2] === 'GV' && !BANKS.GV ? null : go[2]; setTimeout(() => openStart(go[1], t), 300); return; }
  const sc = h.match(/^scan=(.+)$/);
  if (sc) { const s = sesFromLink(sc[1]); history.replaceState(null, '', location.pathname + location.search); if (!s) return toast('Mã phiên chấm không hợp lệ');
    if (sessionStorage.getItem('PDLA_admin') !== pwHash('admin')) { const pw = await askPassword('🪪 Quét thẻ trả lời', `Mở phiên <b>${esc(s.title)}</b> (${s.key.length} câu). Nhập <b>mật khẩu quản trị</b>:`); if (pw === null) return; if (hashPw(pw) !== pwHash('admin')) return toast('✘ Sai mật khẩu quản trị'); sessionStorage.setItem('PDLA_admin', pwHash('admin')); }
    const old = store.get(LS_CSES, null); const ses = old && old.id === s.id ? old : s; store.set(LS_CSES, ses); await loadRoster(); openScanner(ses); }
}

/* Hộp xác nhận theo ngôn ngữ đang chọn (ghi đè bản tiếng Việt trong thư viện) */
function confirmBox(title, html, okText) {
  return new Promise(res => {
    const ov = modal('cfBox', title, html, `<button class="btn ghost" id="cfNo">${ui('back')}</button><button class="btn main" id="cfYes">${okText || ui('ok')}</button>`, true);
    const done = v => { closeModal('cfBox'); res(v); };
    ov.querySelector('.x').onclick = () => done(false); $('#cfNo').onclick = () => done(false); $('#cfYes').onclick = () => done(true);
  });
}

