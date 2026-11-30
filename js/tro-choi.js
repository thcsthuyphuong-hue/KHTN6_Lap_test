/* =====================================================================
   TRÒ CHƠI Ô CHỮ cuối mỗi chương (dữ liệu: OCHU[số chương] trong chuongN/du-lieu.js)
   - tuKhoa: từ khoá hàng dọc (chữ in hoa, không dấu, viết liền)
   - hang: [[đáp án hàng ngang, gợi ý], …] – hàng thứ i phải chứa chữ cái thứ i của từ khoá
   ===================================================================== */
const OCHU = window.OCHU || {};
function oChuCard(n) {
  const d = OCHU[n]; if (!d) return '';
  return `<div class="tcard ocard"><div class="ti">🧩</div><h3>Trò chơi ô chữ – Chương ${['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][n] || n}</h3><p>${d.hang.length} hàng ngang, 1 từ khoá hàng dọc. Đoán đúng càng sớm càng được nhiều điểm!</p><div class="row"><button class="btn warm" data-oc="${n}">🎮 Chơi ô chữ</button></div></div>`;
}
function moOChu(n) {
  const d = OCHU[n]; if (!d) return;
  const K = d.tuKhoa, rows = d.hang.map(([ans, clue], i) => { const k = ans.indexOf(K[i]); return { ans, clue, k: k < 0 ? 0 : k, ok: false, hint: new Set() }; });
  const left = Math.max(...rows.map(r => r.k)), width = Math.max(...rows.map(r => left - r.k + r.ans.length));
  let cur = 0, score = 0, done = false; const t0 = Date.now();
  const sameAs = (v, ans) => chuanHoa(v).replace(/\s+/g, '').toUpperCase() === ans;
  const body = `${LANG !== 'vi' ? '<p class="note">🇻🇳 Trò chơi ô chữ bằng tiếng Việt (gõ không dấu).</p>' : ''}
    <div class="ocwrap"><div class="ocgrid" id="ocG"></div>
    <div class="ocside"><div class="ocscore">⭐ <b id="ocS">0</b> điểm · ⏱ <span id="ocT">00:00</span></div>
      <div class="ocq" id="ocQ"></div>
      <div class="row"><input class="inp" id="ocIn" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Gõ đáp án (không dấu cũng được)"><button class="btn main" id="ocOk">Trả lời</button></div>
      <div class="row"><button class="btn ghost sm" id="ocHint">💡 Mở 1 chữ (−2 điểm)</button></div>
      <div class="fb" id="ocFb"></div>
      <fieldset class="fs"><legend>🔑 Từ khoá hàng dọc (${K.length} chữ cái)</legend><p class="note">${esc(d.goiY || '')}</p>
        <div class="row"><input class="inp" id="ocKey" autocomplete="off" autocapitalize="characters" placeholder="Đoán từ khoá"><button class="btn warm" id="ocKOk">Đoán</button></div></fieldset></div></div>`;
  modal('ochu', '🧩 Trò chơi ô chữ – ' + esc(tr(CH_TITLE[n]) || 'Chương ' + n), body, `<button class="btn ghost" onclick="closeModal('ochu')">Đóng</button>`);
  const tick = setInterval(() => { if (!document.getElementById('ocT')) return clearInterval(tick); if (done) return; const s = Math.floor((Date.now() - t0) / 1000); $('#ocT').textContent = pad2(Math.floor(s / 60)) + ':' + pad2(s % 60); }, 500);
  function draw() {
    $('#ocG').style.setProperty('--w', width);
    $('#ocG').innerHTML = rows.map((r, i) => {
      let cells = ''; const off = left - r.k;
      for (let c = 0; c < width; c++) {
        const j = c - off; if (j < 0 || j >= r.ans.length) { cells += '<span class="occ e"></span>'; continue; }
        const show = r.ok || done || r.hint.has(j), key = j === r.k;
        cells += `<span class="occ${key ? ' key' : ''}${show ? ' on' : ''}${r.ok ? ' ok' : ''}">${show ? r.ans[j] : ''}</span>`;
      }
      return `<div class="ocr${i === cur ? ' cur' : ''}" data-i="${i}"><button class="ocn" data-i="${i}">${i + 1}</button>${cells}</div>`;
    }).join('');
    $$('#ocG .ocr').forEach(e => e.onclick = () => { cur = +e.dataset.i; draw(); ask(); });
  }
  function ask() {
    const r = rows[cur];
    $('#ocQ').innerHTML = `<b>Hàng ngang số ${cur + 1}</b> (${r.ans.length} chữ cái)${r.ok ? ' ✔' : ''}<br>${esc(r.clue)}`;
    $('#ocIn').value = r.ok ? r.ans : ''; $('#ocIn').disabled = r.ok || done; $('#ocOk').disabled = r.ok || done; $('#ocHint').disabled = r.ok || done;
    if (!r.ok && !done && !laCamUng()) $('#ocIn').focus();
  }
  function finish(win) {
    done = true; draw(); ask();
    const s = Math.floor((Date.now() - t0) / 1000);
    feedback($('#ocFb'), 'good', `${win ? '🎉 Chính xác! Từ khoá là <b>' + K + '</b>.' : '🏁 Đã giải hết các hàng ngang.'}<br>Tổng điểm: <b>${score}</b> · Thời gian: <b>${pad2(Math.floor(s / 60))}:${pad2(s % 60)}</b>`);
    try { confetti(true); ping(); } catch (_) {}
  }
  $('#ocOk').onclick = () => {
    const r = rows[cur]; if (r.ok || done) return;
    if (sameAs($('#ocIn').value, r.ans)) {
      r.ok = true; score += 10; $('#ocS').textContent = score; feedback($('#ocFb'), 'good', `✔ Đúng! <b>${r.ans}</b> (+10 điểm)`); try { ping(); } catch (_) {}
      const nx = rows.findIndex(x => !x.ok); if (nx < 0) return finish(false); cur = nx; draw(); ask();
    } else { feedback($('#ocFb'), 'bad', '✘ Chưa đúng, thử lại hoặc chọn hàng khác.'); $('#ocIn').select(); }
  };
  $('#ocIn').onkeydown = e => { if (e.key === 'Enter') $('#ocOk').click(); };
  $('#ocHint').onclick = () => { const r = rows[cur]; const j = [...r.ans].map((_, i) => i).find(i => !r.hint.has(i) && i !== r.k) ?? [...r.ans].map((_, i) => i).find(i => !r.hint.has(i)); if (j === undefined) return; r.hint.add(j); score -= 2; $('#ocS').textContent = score; draw(); };
  $('#ocKOk').onclick = () => {
    if (done) return;
    if (sameAs($('#ocKey').value, K)) { const bonus = 20 + 10 * rows.filter(r => !r.ok).length; score += bonus; $('#ocS').textContent = score; feedback($('#ocFb'), 'good', `🔑 Đúng từ khoá! +${bonus} điểm`); finish(true); }
    else { score -= 5; $('#ocS').textContent = score; feedback($('#ocFb'), 'bad', '✘ Chưa đúng từ khoá (−5 điểm).'); }
  };
  $('#ocKey').onkeydown = e => { if (e.key === 'Enter') $('#ocKOk').click(); };
  draw(); ask();
}
