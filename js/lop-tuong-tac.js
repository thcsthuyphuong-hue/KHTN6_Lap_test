/* Mã QR, thẻ trả lời, lớp học tương tác, phát đề */
/* ===== Tạo mã QR (byte mode, mức sửa lỗi M) – theo thuật toán chuẩn ISO 18004 ===== */
const QR = (() => {
  const ECC = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28];
  const NB = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49];
  const rawMods = v => { let r = (16 * v + 128) * v + 64; if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return r; };
  const dataCW = v => Math.floor(rawMods(v) / 8) - ECC[v] * NB[v];
  const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z & 255; };
  const rsDiv = deg => { const r = new Array(deg).fill(0); r[deg - 1] = 1; let root = 1; for (let i = 0; i < deg; i++) { for (let j = 0; j < r.length; j++) { r[j] = mul(r[j], root); if (j + 1 < r.length) r[j] ^= r[j + 1]; } root = mul(root, 2); } return r; };
  const rsRem = (data, div) => { const r = div.map(() => 0); for (const b of data) { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => r[i] ^= mul(c, f)); } return r; };
  function encode(text) {
    const bytes = Array.from(new TextEncoder().encode(text));
    let v = 1; for (; v <= 40; v++) { const cap = dataCW(v) * 8, need = 4 + (v < 10 ? 8 : 16) + bytes.length * 8; if (need <= cap) break; }
    if (v > 40) throw new Error('Nội dung quá dài cho mã QR');
    const bits = []; const put = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    put(4, 4); put(bytes.length, v < 10 ? 8 : 16); bytes.forEach(b => put(b, 8));
    const cap = dataCW(v) * 8; put(0, Math.min(4, cap - bits.length)); put(0, (8 - bits.length % 8) % 8);
    for (let p = 0xEC; bits.length < cap; p ^= 0xEC ^ 0x11) put(p, 8);
    const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    // chia khối + mã sửa lỗi
    const nb = NB[v], ecl = ECC[v], raw = Math.floor(rawMods(v) / 8), nShort = nb - raw % nb, shortLen = Math.floor(raw / nb), div = rsDiv(ecl), blocks = [];
    for (let i = 0, k = 0; i < nb; i++) { const dat = data.slice(k, k + shortLen - ecl + (i < nShort ? 0 : 1)); k += dat.length; const e = rsRem(dat, div); if (i < nShort) dat.push(0); blocks.push(dat.concat(e)); }
    const all = []; for (let i = 0; i < blocks[0].length; i++) blocks.forEach((b, j) => { if (i !== shortLen - ecl || j >= nShort) all.push(b[i]); });
    // ma trận
    const S = v * 4 + 17, M = [], F = []; for (let i = 0; i < S; i++) { M.push(new Array(S).fill(false)); F.push(new Array(S).fill(false)); }
    const set = (x, y, d) => { M[y][x] = d; F[y][x] = true; };
    for (let i = 0; i < S; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    const finder = (x, y) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)), xx = x + dx, yy = y + dy; if (xx >= 0 && xx < S && yy >= 0 && yy < S) set(xx, yy, d !== 2 && d !== 4); } };
    finder(3, 3); finder(S - 4, 3); finder(3, S - 4);
    const al = []; if (v > 1) { const n = Math.floor(v / 7) + 2, step = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2; al.push(6); for (let p = S - 7; al.length < n; p -= step) al.splice(1, 0, p); }
    al.forEach((a, i) => al.forEach((b, j) => { if ((i === 0 && j === 0) || (i === 0 && j === al.length - 1) || (i === al.length - 1 && j === 0)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(a + dx, b + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
    const format = mask => { const d = (0 << 3) | mask; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537); const b = ((d << 10) | r) ^ 0x5412;
      for (let i = 0; i <= 5; i++) set(8, i, (b >>> i & 1) === 1); set(8, 7, (b >>> 6 & 1) === 1); set(8, 8, (b >>> 7 & 1) === 1); set(7, 8, (b >>> 8 & 1) === 1);
      for (let i = 9; i < 15; i++) set(14 - i, 8, (b >>> i & 1) === 1);
      for (let i = 0; i < 8; i++) set(S - 1 - i, 8, (b >>> i & 1) === 1); for (let i = 8; i < 15; i++) set(8, S - 15 + i, (b >>> i & 1) === 1); set(8, S - 8, true); };
    format(0);
    if (v >= 7) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25); const b = (v << 12) | r; for (let i = 0; i < 18; i++) { const bt = (b >>> i & 1) === 1, a = S - 11 + i % 3, c = Math.floor(i / 3); set(a, c, bt); set(c, a, bt); } }
    // đặt dữ liệu zig-zag
    let i = 0; for (let right = S - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (let vert = 0; vert < S; vert++) for (let j = 0; j < 2; j++) { const x = right - j, up = ((right + 1) & 2) === 0, y = up ? S - 1 - vert : vert; if (!F[y][x] && i < all.length * 8) { M[y][x] = ((all[i >>> 3] >>> (7 - (i & 7))) & 1) === 1; i++; } } }
    const maskFn = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, x => x % 3 === 0, (x, y) => (x + y) % 3 === 0, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => x * y % 2 + x * y % 3 === 0, (x, y) => (x * y % 2 + x * y % 3) % 2 === 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0];
    const apply = m => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (!F[y][x] && maskFn[m](x, y)) M[y][x] = !M[y][x]; };
    const penalty = () => { let p = 0;
      for (let k = 0; k < 2; k++) for (let a = 0; a < S; a++) { let run = 1; for (let b = 1; b < S; b++) { const c = k ? M[b][a] : M[a][b], pv = k ? M[b - 1][a] : M[a][b - 1]; if (c === pv) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1; } }
      for (let y = 0; y < S - 1; y++) for (let x = 0; x < S - 1; x++) { const c = M[y][x]; if (c === M[y][x + 1] && c === M[y + 1][x] && c === M[y + 1][x + 1]) p += 3; }
      let dark = 0; M.forEach(r => r.forEach(c => dark += c)); p += Math.floor(Math.abs(dark * 20 - S * S * 10) / (S * S)) * 10; return p; };
    let best = 0, bp = 1e9; for (let m = 0; m < 8; m++) { apply(m); format(m); const p = penalty(); if (p < bp) { bp = p; best = m; } apply(m); }
    apply(best); format(best);
    return M;
  }
  function svg(text, px = 240) {
    const M = encode(text), S = M.length, q = 4; let d = '';
    M.forEach((r, y) => r.forEach((c, x) => { if (c) d += `M${x + q} ${y + q}h1v1h-1z`; }));
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S + 2 * q} ${S + 2 * q}" width="${px}" height="${px}" shape-rendering="crispEdges" class="qr"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
  }
  return { encode, svg };
})();

/* =====================================================================
   THẺ TRẢ LỜI A–B–C–D (kiểu "Plickers"): mã thẻ, vẽ thẻ, nhận dạng ảnh
   Mỗi thẻ: khung đen 7×7 ô, bên trong 5×5 ô mã (25 bit). Xoay thẻ để chữ
   cái muốn chọn nằm ở PHÍA TRÊN → điện thoại đọc được số thẻ + đáp án.
   ===================================================================== */
const CARD_DBG = { noquad: 0, cand: 0, fail: 0, why: {} };
const CARD = (() => {
  const N = 5, MAXID = 400;
  const pc = x => { x -= (x >>> 1) & 0x55555555; x = (x & 0x33333333) + ((x >>> 2) & 0x33333333); return (((x + (x >>> 4)) & 0xF0F0F0F) * 0x1010101) >>> 24; };
  const rot = c => { let r = 0; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (c >>> ((N - 1 - j) * N + i) & 1) r |= 1 << (i * N + j); return r >>> 0; };
  // sinh bộ mã cố định (cùng hạt giống → mọi máy giống nhau)
  let s = 20261129; const rnd = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const codes = [], words = []; // words: {w, id, r}
  let guard = 0;
  while (codes.length < MAXID && guard++ < 400000) {
    const c = Math.floor(rnd() * (1 << 25)) >>> 0, wt = pc(c); if (wt < 9 || wt > 16) continue;
    const rs = [c, rot(c)]; rs.push(rot(rs[1])); rs.push(rot(rs[2]));
    if (pc(c ^ rs[1]) < 5 || pc(c ^ rs[2]) < 5 || pc(c ^ rs[3]) < 5) continue;
    let ok = true; for (const w of words) { if (pc(w.w ^ rs[0]) < 5 || pc(w.w ^ rs[1]) < 5 || pc(w.w ^ rs[2]) < 5 || pc(w.w ^ rs[3]) < 5) { ok = false; break; } }
    if (!ok) continue;
    const id = codes.length + 1; codes.push(c); rs.forEach((w, r) => words.push({ w, id, r }));
  }
  const bit = (c, i, j) => c >>> (i * N + j) & 1;
  /* ---- vẽ một thẻ (SVG, đơn vị 0..100) ---- */
  function svg(id, label, opt = {}) {
    const c = codes[id - 1], u = 9, o = 50 - 3.5 * u; let r = '';
    for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) {
      const border = i === 0 || j === 0 || i === 6 || j === 6, on = border || bit(c, i - 1, j - 1);
      if (on) r += `M${(o + j * u).toFixed(2)} ${(o + i * u).toFixed(2)}h${u}v${u}h-${u}z`;
    }
    const L = (t, x, y, a) => `<text x="${x}" y="${y}" transform="rotate(${a} ${x} ${y})" text-anchor="middle" dominant-baseline="central" font-size="8.5" font-weight="700" fill="#555" font-family="Arial,sans-serif">${t}</text>`;
    const lb = String(label || '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" class="pcard">${opt.cut !== false ? '<rect x=".3" y=".3" width="99.4" height="99.4" fill="#fff" stroke="#bbb" stroke-width=".4" stroke-dasharray="2 1.5"/>' : ''}
<path d="${r}" fill="#000"/>${L('A', 50, 6.5, 0)}${L('B', 93.5, 50, 90)}${L('C', 50, 93.5, 180)}${L('D', 6.5, 50, 270)}
<text x="4" y="5.5" font-size="5" font-weight="700" fill="#333" font-family="Arial,sans-serif">${id}</text>
<text x="96" y="97" text-anchor="end" font-size="3.4" fill="#666" font-family="Arial,sans-serif">${lb}</text></svg>`;
  }
  /* ---- nhận dạng trong ảnh xám ---- */
  function detect(g, W, H) {
    // ngưỡng thích nghi (ảnh tích phân)
    const I = new Float64Array((W + 1) * (H + 1));
    for (let y = 0; y < H; y++) { let rs = 0; for (let x = 0; x < W; x++) { rs += g[y * W + x]; I[(y + 1) * (W + 1) + x + 1] = I[y * (W + 1) + x + 1] + rs; } }
    const R = Math.max(8, Math.round(Math.max(W, H) / 16)), bin = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) { const y0 = Math.max(0, y - R), y1 = Math.min(H, y + R + 1);
      for (let x = 0; x < W; x++) { const x0 = Math.max(0, x - R), x1 = Math.min(W, x + R + 1);
        const sum = I[y1 * (W + 1) + x1] - I[y0 * (W + 1) + x1] - I[y1 * (W + 1) + x0] + I[y0 * (W + 1) + x0], m = sum / ((x1 - x0) * (y1 - y0)), v = g[y * W + x];
        bin[y * W + x] = (v < m * 0.82 || v < 45) ? 1 : 0; } }
    // tách vùng liên thông (4 lân cận)
    const lab = new Int32Array(W * H), st = new Int32Array(W * H), out = []; let nl = 0;
    for (let p0 = 0; p0 < W * H; p0++) {
      if (!bin[p0] || lab[p0]) continue;
      nl++; let sp = 0, n = 0, sx = 0, sy = 0, mnx = W, mxx = 0, mny = H, mxy = 0; st[sp++] = p0; lab[p0] = nl; const pix = [];
      while (sp) { const p = st[--sp], x = p % W, y = (p - x) / W; n++; sx += x; sy += y; if (x < mnx) mnx = x; if (x > mxx) mxx = x; if (y < mny) mny = y; if (y > mxy) mxy = y; if (n <= 60000) pix.push(p);
        if (x > 0 && bin[p - 1] && !lab[p - 1]) { lab[p - 1] = nl; st[sp++] = p - 1; } if (x < W - 1 && bin[p + 1] && !lab[p + 1]) { lab[p + 1] = nl; st[sp++] = p + 1; }
        if (y > 0 && bin[p - W] && !lab[p - W]) { lab[p - W] = nl; st[sp++] = p - W; } if (y < H - 1 && bin[p + W] && !lab[p + W]) { lab[p + W] = nl; st[sp++] = p + W; } }
      const bw = mxx - mnx + 1, bh = mxy - mny + 1;
      if (n < 80 || n > 60000 || bw < 14 || bh < 14 || bw > W * .7 || bh > H * .7 || bw / bh > 3 || bh / bw > 3) continue;
      const fill = n / (bw * bh); if (fill < .22 || fill > .92) continue;
      const q = quad(pix, W, sx / n, sy / n); if (!q) { CARD_DBG.noquad++; continue; } CARD_DBG.cand++;
      const d = decode(g, W, H, q); if (d) out.push(d); else CARD_DBG.fail++;
    }
    // loại trùng (cùng số thẻ) – giữ thẻ to nhất
    const best = {}; out.forEach(d => { if (!best[d.id] || best[d.id].size < d.size) best[d.id] = d; });
    return Object.values(best);
  }
  function quad(pix, W, cx, cy) {
    const P = i => [pix[i] % W, (pix[i] - pix[i] % W) / W];
    let a = 0, bd = -1; for (let i = 0; i < pix.length; i++) { const [x, y] = P(i), d = (x - cx) ** 2 + (y - cy) ** 2; if (d > bd) { bd = d; a = i; } }
    const A = P(a); let c = 0; bd = -1; for (let i = 0; i < pix.length; i++) { const [x, y] = P(i), d = (x - A[0]) ** 2 + (y - A[1]) ** 2; if (d > bd) { bd = d; c = i; } }
    const C = P(c), dx = C[0] - A[0], dy = C[1] - A[1]; let b = -1, dpos = 0, e = -1, dneg = 0;
    for (let i = 0; i < pix.length; i++) { const [x, y] = P(i), cr = dx * (y - A[1]) - dy * (x - A[0]); if (cr > dpos) { dpos = cr; b = i; } if (cr < dneg) { dneg = cr; e = i; } }
    if (b < 0 || e < 0) return null;
    const B = P(b), D = P(e), L = Math.hypot(dx, dy);
    if (dpos / L < L * .25 || -dneg / L < L * .25) return null; // quá dẹt
    // thứ tự theo chiều kim đồng hồ (trục y hướng xuống): A, B, C, D
    let q = [A, B, C, D]; const area = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]);
    if (area < 0) q = [A, D, C, B];
    // nới ra nửa điểm ảnh tới mép ngoài
    return q.map(([x, y]) => { const vx = x - cx, vy = y - cy, l = Math.hypot(vx, vy) || 1; return [x + .5 + vx / l * .5, y + .5 + vy / l * .5]; });
  }
  function homo(q) {
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
    const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
    const den = dx1 * dy2 - dx2 * dy1; if (Math.abs(den) < 1e-9) return null;
    const gg = (dx3 * dy2 - dx2 * dy3) / den, h = (dx1 * dy3 - dx3 * dy1) / den;
    const a = x1 - x0 + gg * x1, b = x3 - x0 + h * x3, c = x0, d = y1 - y0 + gg * y1, e = y3 - y0 + h * y3, f = y0;
    return (u, v) => { const z = gg * u + h * v + 1; return [(a * u + b * v + c) / z, (d * u + e * v + f) / z]; };
  }
  function decode(g, W, H, q) {
    const T = homo(q); if (!T) return null;
    const smp = (u, v) => { let s = 0, k = 0; for (const du of [-.12, 0, .12]) for (const dv of [-.12, 0, .12]) { const [x, y] = T((u + du) / 7, (v + dv) / 7), xi = Math.round(x), yi = Math.round(y); if (xi < 0 || yi < 0 || xi >= W || yi >= H) return -1; s += g[yi * W + xi]; k++; } return s / k; };
    const cell = []; for (let i = 0; i < 7; i++) { cell.push([]); for (let j = 0; j < 7; j++) { const v = smp(j + .5, i + .5); if (v < 0) return null; cell[i].push(v); } }
    const bord = [], quiet = [];
    for (let k = 0; k < 7; k++) { bord.push(cell[0][k], cell[6][k]); if (k > 0 && k < 6) bord.push(cell[k][0], cell[k][6]); }
    for (let k = 0; k < 7; k++) for (const [u, v] of [[k + .5, -.55], [k + .5, 7.55], [-.55, k + .5], [7.55, k + .5]]) { const s = smp(u, v); if (s >= 0) quiet.push(s); }
    if (quiet.length < 14) { CARD_DBG.why.q = (CARD_DBG.why.q || 0) + 1; return null; }
    const mb = bord.reduce((a, b) => a + b, 0) / bord.length, mq = quiet.reduce((a, b) => a + b, 0) / quiet.length;
    if (mq - mb < 30) { CARD_DBG.why.c = (CARD_DBG.why.c || 0) + 1; return null; }
    const th = (mb + mq) / 2;
    if (bord.filter(v => v > th).length > 2 || quiet.filter(v => v < th).length > 3) { CARD_DBG.why.b = (CARD_DBG.why.b || 0) + 1; CARD_DBG.last = [bord.map(Math.round), quiet.map(Math.round), q]; return null; }
    let w = 0; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) if (cell[i + 1][j + 1] < th) w |= 1 << (i * 5 + j);
    w >>>= 0; let best = null, bd = 99;
    for (const x of words) { const d = pc(x.w ^ w); if (d < bd) { bd = d; best = x; if (!d) break; } }
    if (!best || bd > 2) { CARD_DBG.why.m = (CARD_DBG.why.m || 0) + 1; CARD_DBG.bd = bd; return null; }
    // hướng: điểm giữa cạnh của thẻ gốc → vị trí trong ảnh
    const Pr = ([x, y]) => [1 - y, x]; const mapS = p => { for (let k = 0; k < best.r; k++) p = Pr(p); return T(p[0], p[1]); };
    const ctr = T(.5, .5); let side = 0, mn = 9;
    [[.5, 0], [1, .5], [.5, 1], [0, .5]].forEach((p, s) => { const [x, y] = mapS(p), vx = x - ctr[0], vy = y - ctr[1], l = Math.hypot(vx, vy) || 1; if (vy / l < mn) { mn = vy / l; side = s; } });
    return { id: best.id, ans: 'ABCD'[side], err: bd, q, size: Math.hypot(q[0][0] - q[2][0], q[0][1] - q[2][1]) };
  }
  return { codes, svg, detect, MAXID: codes.length };
})();

/* =====================================================================
   CHẤM BẰNG THẺ A–B–C–D: in thẻ, tạo phiên, trình chiếu, quét bằng camera
   ===================================================================== */
const LS_CSES = 'PDLA_KHTN6_cardSession', LS_PUB = 'PDLA_KHTN6_pubUrl';
const b64u = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
function pubBase() { const v = store.get(LS_PUB, '') || EMBED.pubUrl || ''; if (v) return v; return /^https?:/.test(location.protocol) ? location.href.split('#')[0] : ''; }
function rosterAll() { return (typeof CARD_R !== 'undefined' && CARD_R) || store.get(LS_ROSTER, []); }
/* thẻ số k ↔ học sinh thứ k trong danh sách (theo thứ tự đã tải lên) */
function cardOwner(id) { const r = rosterAll()[id - 1]; return r || null; }

/* ---------- IN THẺ ---------- */
function printCards({ ids, per }) {
  const R = rosterAll(), sz = { 1: '17cm', 2: '12.6cm', 4: '9.2cm', 6: '8.4cm' }[per] || '12.6cm';
  const cards = ids.map(id => { const s = R[id - 1]; const lb = s ? `${s.name}${s.lop ? ' – ' + s.lop : ''}` : 'Thẻ số ' + id; return `<div class="cd">${CARD.svg(id, lb)}</div>`; }).join('');
  const cols = per >= 4 ? 2 : 1;
  const html = `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><title>Thẻ trả lời ABCD – Phòng học đa năng KHTN 6</title><style>
@page{size:A4;margin:10mm}body{margin:0;font-family:Arial,sans-serif}
.bar{padding:10px;background:#8e1f8f;color:#fff;display:flex;gap:10px;align-items:center;flex-wrap:wrap}.bar button{font-size:16px;padding:8px 14px;border:0;border-radius:8px;cursor:pointer}
.grid{display:grid;grid-template-columns:repeat(${cols},${sz});gap:${per >= 4 ? '4mm' : '8mm'};justify-content:center;padding:6mm 0}
.cd{width:${sz};height:${sz};page-break-inside:avoid;break-inside:avoid}.cd svg{width:100%;height:100%;display:block}
.guide{max-width:18cm;margin:6mm auto;font-size:13px;line-height:1.5}
@media print{.bar,.guide{display:none}}</style></head><body>
<div class="bar"><b>🪪 ${ids.length} thẻ trả lời</b><button onclick="print()">🖨 In thẻ</button><span>Nên in trên giấy cứng (bìa A4), không co giãn (tỉ lệ 100%).</span></div>
<div class="guide"><b>Cách dùng:</b> mỗi học sinh giữ đúng thẻ có số và tên của mình. Khi trả lời, xoay thẻ sao cho <b>chữ cái của đáp án (A, B, C hoặc D) nằm ở phía TRÊN</b>, giơ thẻ thẳng về phía giáo viên, che ngón tay ngoài khung đen. Giáo viên dùng điện thoại quét một lượt cả lớp.</div>
<div class="grid">${cards}</div></body></html>`;
  const w = window.open('', '_blank');
  if (!w) { download(new Blob([html], { type: 'text/html;charset=utf-8' }), 'The_tra_loi_ABCD.html'); toast('Trình duyệt chặn cửa sổ mới – đã tải file thẻ về máy, hãy mở file đó để in.'); return; }
  w.document.open(); w.document.write(html); w.document.close();
}

/* ---------- PHIÊN CHẤM ---------- */
function newSession({ title, src, topic, nq, key, lop }) {
  const s = { id: 'S' + Date.now().toString(36), title: title || 'Chấm nhanh bằng thẻ', lop: lop || 'ALL', created: new Date().toISOString(), qs: null, key: '' };
  if (src === 'bank') {
    const pool = isCH(topic) ? chTopics(topic).flatMap(t => BANKS[t.id].mc.map((_, i) => ({ t: t.id, p: 'mc', i }))) : (BANKS[topic] ? BANKS[topic].mc.map((_, i) => ({ t: topic, p: 'mc', i })) : []);
    const pick = shuffledIdx(pool.length).slice(0, Math.min(nq || 10, pool.length)).map(k => pool[k]);
    s.qs = pick.map(x => ({ ...x, perm: shuffledIdx(4) }));
    s.key = s.qs.map(x => 'ABCD'[x.perm.indexOf(item(x).a)]).join('');
    s.topic = topic;
  } else s.key = String(key || '').toUpperCase().replace(/[^ABCD]/g, '');
  if (!s.key) throw new Error('Chưa có đáp án cho phiên chấm.');
  s.ans = s.key.split('').map(() => ({}));
  return s;
}
const sesLink = s => { const base = pubBase(); if (!base) return ''; return base + '#scan=' + b64u(JSON.stringify({ i: s.id, t: s.title, k: s.key, l: s.lop })); };
function sesFromLink(h) { try { const o = JSON.parse(unb64u(h)); return { id: o.i, title: o.t, key: o.k, lop: o.l || 'ALL', qs: null, created: new Date().toISOString(), ans: o.k.split('').map(() => ({})) }; } catch (_) { return null; } }
function sesStudents(s) { const R = rosterAll(); return R.map((r, i) => ({ id: i + 1, ...r })).filter(r => s.lop === 'ALL' || r.lop === s.lop); }

/* ---------- TRÌNH CHIẾU CÂU HỎI (máy tính / máy chiếu) ---------- */
function projector(s, k = 0) {
  if (!s.qs) return toast('Phiên này dùng đáp án nhập tay – không có câu hỏi để trình chiếu.');
  const old = LANG; const x = s.qs[k], it = item(x);
  const opts = x.perm.map((oi, j) => `<div class="pj-o"><b>${'ABCD'[j]}</b><span>${texify(tr(it.o[oi]))}</span></div>`).join('');
  const link = sesLink(s);
  const ov = modal('proj', `🖥 ${esc(s.title)} – Câu ${k + 1}/${s.qs.length}`, `<div class="pj"><p class="pj-q">${texify(tr(it.q))}</p>${IMG(it.img)}<div class="pj-os">${opts}</div>
    <p class="pj-hint">🪪 Giơ thẻ: xoay chữ cái em chọn lên <b>phía trên</b>.</p><div class="pj-key" id="pjKey" hidden>✔ Đáp án đúng: <b>${s.key[k]}</b></div></div>`,
    `<button class="btn ghost" id="pjPrev" ${k ? '' : 'disabled'}>◀ Câu trước</button><button class="btn" id="pjShow">👁 Hiện đáp án</button>${link ? '<button class="btn" id="pjQR">📱 Mã QR cho điện thoại quét</button>' : ''}<button class="btn main" id="pjNext">${k < s.qs.length - 1 ? 'Câu sau ▶' : 'Kết thúc'}</button>`);
  ov.classList.add('projector');
  $('#pjPrev').onclick = () => projector(s, k - 1); $('#pjShow').onclick = () => $('#pjKey').hidden = !$('#pjKey').hidden;
  $('#pjNext').onclick = () => k < s.qs.length - 1 ? projector(s, k + 1) : closeModal('proj');
  if (link) $('#pjQR').onclick = () => showQR(link, 'Mở phiên chấm trên điện thoại', 'Thầy cô dùng camera điện thoại quét mã này để mở chế độ quét thẻ (cần mật khẩu quản trị).');
  document.onkeydown = e => { if (!$('#proj.show')) { document.onkeydown = null; return; } if (e.key === 'ArrowRight') $('#pjNext').click(); if (e.key === 'ArrowLeft' && k) $('#pjPrev').click(); };
  LANG = old;
}
function showQR(link, title, note) {
  let qr = ''; try { qr = QR.svg(link, 320); } catch (e) { qr = '<p class="rv-no">' + esc(e.message) + '</p>'; }
  modal('qrBox', '📱 ' + esc(title), `<div class="qrwrap">${qr}</div><p class="note">${note || ''}</p><div class="linkbox"><input class="inp" readonly value="${esc(link)}" id="qrLink"></div>`,
    `<button class="btn" id="qrCopy">📋 Sao chép link</button><button class="btn" id="qrSave">⬇ Tải mã QR (.svg)</button><button class="btn main" onclick="closeModal('qrBox')">Đóng</button>`, true);
  $('#qrCopy').onclick = async () => { try { await navigator.clipboard.writeText(link); toast('✔ Đã sao chép link'); } catch (_) { $('#qrLink').select(); document.execCommand('copy'); toast('✔ Đã sao chép link'); } };
  $('#qrSave').onclick = () => download(new Blob([QR.svg(link, 1024)], { type: 'image/svg+xml' }), 'MaQR_PhongDoLuongAo.svg');
}

/* ---------- QUÉT THẺ BẰNG CAMERA ---------- */
let SCAN = null;
async function openScanner(s) {
  if (SCAN) return;
  const studs = sesStudents(s), N = s.key.length;
  const el = document.createElement('div'); el.id = 'scanner'; document.body.appendChild(el); document.body.style.overflow = 'hidden';
  el.innerHTML = `<div class="sc-top"><button class="btn ghost sm" id="scX">✕</button><div class="sc-t"><b>${esc(s.title)}</b><span id="scQ"></span></div><button class="btn sm" id="scKey">🔑</button></div>
  <div class="sc-cam"><video id="scV" playsinline muted autoplay></video><canvas id="scC"></canvas><div class="sc-msg" id="scMsg">Đang mở camera…</div></div>
  <div class="sc-bar"><button class="btn" id="scPrev">◀</button><div class="sc-cnt" id="scCnt"></div><button class="btn" id="scNext">▶</button><button class="btn main" id="scEnd">🏁 Chấm điểm</button></div>
  <div class="sc-stat" id="scStat"></div><div class="sc-list" id="scList"></div>`;
  SCAN = { s, k: s.cur || 0, studs, hist: {}, showKey: false, stop: false, stream: null, lastLocal: 0 };
  const v = $('#scV'), cv = $('#scC'), ctx = cv.getContext('2d'), work = document.createElement('canvas'), wctx = work.getContext('2d', { willReadFrequently: true });
  const name = id => { const r = studs.find(x => x.id === id); if (!r && rosterAll().length) return null; return r ? r.name : 'Thẻ số ' + id; };
  const drawList = () => {
    const a = s.ans[SCAN.k], ids = studs.length ? studs.map(x => x.id) : Object.keys(a).map(Number).sort((x, y) => x - y);
    const got = ids.filter(id => a[id]).length;
    $('#scQ').textContent = ` · Câu ${SCAN.k + 1}/${N}` + (SCAN.showKey ? ` · Đáp án: ${s.key[SCAN.k]}` : '');
    $('#scCnt').innerHTML = `<b>${got}</b>/${studs.length || got} đã quét`;
    $('#scStat').innerHTML = SCAN.showKey ? statsHTML(s, SCAN.k, studs.length, true) : '';
    $('#scList').innerHTML = ids.map(id => { const r = studs.find(x => x.id === id), x = a[id]; const ok = SCAN.showKey && x ? (x === s.key[SCAN.k] ? ' ok' : ' no') : '';
      return `<div class="sc-s${x ? ' got' : ''}${ok}"><span class="n">${id}</span><span class="nm" title="${esc(r ? r.name : '')}">${esc(r ? r.name.split(' ').slice(-2).join(' ') : 'Thẻ số ' + id)}</span><b>${x || '–'}</b></div>`; }).join('') || '<p class="note" style="padding:8px">Chưa có danh sách học sinh – kết quả hiện theo số thẻ.</p>';
  };
  const close = () => { clearInterval(SCAN.poll); SCAN.stop = true; if (SCAN.stream) SCAN.stream.getTracks().forEach(t => t.stop()); el.remove(); SCAN = null; if (!document.querySelector('.ov.show')) document.body.style.overflow = ''; if (!s.cloud) store.set(LS_CSES, s); };
  $('#scX').onclick = async () => { if (await confirmBox('Thoát quét thẻ?', 'Các câu đã quét vẫn được giữ trong phiên này.', 'Thoát')) close(); };
  $('#scKey').onclick = () => { SCAN.showKey = !SCAN.showKey; drawList(); };
  const setK = k => { SCAN.k = s.cur = k; SCAN.hist = {}; SCAN.lastLocal = Date.now(); LIVE.push(s, 'cur'); drawList(); };
  $('#scPrev').onclick = () => { if (SCAN.k > 0) setK(SCAN.k - 1); };
  $('#scNext').onclick = () => { if (SCAN.k < N - 1) { setK(SCAN.k + 1); ping(); } };
  if (s.cloud) SCAN.poll = setInterval(async () => { if (!SCAN || Date.now() - SCAN.lastLocal < 3000) return; try { const r = await LIVE.pull(s.id); if (r && SCAN && r.cur !== SCAN.k) { SCAN.k = s.cur = r.cur; SCAN.hist = {}; drawList(); ping(); } } catch (_) {} }, 2000);
  $('#scEnd').onclick = () => { close(); cardResults(s); };
  drawList();
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('Trình duyệt không cho dùng camera ở chế độ này. Hãy mở trang bằng link https (đã đăng lên web) trong Chrome/Safari.');
    SCAN.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
    v.srcObject = SCAN.stream; await v.play();
    $('#scMsg').textContent = 'Hướng camera về phía học sinh đang giơ thẻ';
  } catch (e) { $('#scMsg').innerHTML = '⚠️ ' + esc(e.message || 'Không mở được camera') + '<br><small>Cần cho phép quyền camera. Trang phải mở qua https (hoặc localhost).</small>'; return; }
  let last = 0;
  const loop = t => {
    if (!SCAN || SCAN.stop) return; requestAnimationFrame(loop);
    if (t - last < 140 || !v.videoWidth) return; last = t;
    const vw = v.videoWidth, vh = v.videoHeight, sc = Math.min(1, 1600 / Math.max(vw, vh)), W = Math.round(vw * sc), H = Math.round(vh * sc);
    if (work.width !== W) { work.width = W; work.height = H; }
    wctx.drawImage(v, 0, 0, W, H); const d = wctx.getImageData(0, 0, W, H).data, g = new Uint8Array(W * H);
    for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = (d[j] * 77 + d[j + 1] * 150 + d[j + 2] * 29) >> 8;
    const found = CARD.detect(g, W, H);
    // vẽ khung
    const r = cv.getBoundingClientRect(); cv.width = r.width * devicePixelRatio; cv.height = r.height * devicePixelRatio;
    const k = Math.max(cv.width / W, cv.height / H), ox = (cv.width - W * k) / 2, oy = (cv.height - H * k) / 2; // object-fit: cover
    ctx.clearRect(0, 0, cv.width, cv.height); ctx.lineWidth = 4 * devicePixelRatio; ctx.font = `bold ${16 * devicePixelRatio}px Arial`;
    const a = s.ans[SCAN.k]; let changed = false;
    found.forEach(f => {
      const nm = name(f.id); if (nm === null) return; // thẻ không thuộc lớp đang chấm
      const h = SCAN.hist[f.id] = (SCAN.hist[f.id] || []).concat(f.ans).slice(-3);
      const stable = h.filter(x => x === f.ans).length >= 2;
      if (stable && a[f.id] !== f.ans) { a[f.id] = f.ans; changed = true; }
      ctx.strokeStyle = stable ? '#00e676' : '#ffd600'; ctx.beginPath(); f.q.forEach(([x, y], i) => i ? ctx.lineTo(ox + x * k, oy + y * k) : ctx.moveTo(ox + x * k, oy + y * k)); ctx.closePath(); ctx.stroke();
      const [cx, cy] = f.q[0]; const lab = `${f.ans} · ${String(nm).split(' ').slice(-2).join(' ')}`; ctx.fillStyle = 'rgba(0,0,0,.7)'; const tw = ctx.measureText(lab).width;
      ctx.fillRect(ox + cx * k, oy + cy * k - 24 * devicePixelRatio, tw + 10 * devicePixelRatio, 22 * devicePixelRatio); ctx.fillStyle = '#fff'; ctx.fillText(lab, ox + cx * k + 5 * devicePixelRatio, oy + cy * k - 7 * devicePixelRatio);
    });
    if (changed) { ping(); if (navigator.vibrate) navigator.vibrate(30); drawList(); if (s.cloud) LIVE.push(s, 'ans'); else store.set(LS_CSES, s); }
  };
  requestAnimationFrame(loop);
}

/* ---------- KẾT QUẢ PHIÊN CHẤM ---------- */
function cardScore(s) {
  const studs = sesStudents(s), N = s.key.length;
  const ids = studs.length ? studs.map(x => x.id) : [...new Set(s.ans.flatMap(a => Object.keys(a).map(Number)))].sort((a, b) => a - b);
  return ids.map(id => { const r = studs.find(x => x.id === id) || { name: 'Thẻ số ' + id, sbd: '', lop: '', truong: '' };
    const ans = s.ans.map(a => a[id] || '–').join(''), ok = ans.split('').filter((c, i) => c === s.key[i]).length, done = ans.replace(/–/g, '').length;
    return { id, name: r.name, sbd: r.sbd || '', lop: r.lop || '', truong: r.truong || '', ans, ok, done, s10: r1(ok / N * 10) }; });
}
function cardResults(s) {
  const rows = cardScore(s), N = s.key.length;
  const tb = `<div class="adm-wrap"><table class="adm-table"><thead><tr><th>Thẻ</th><th>Họ và tên</th><th>Lớp</th><th>Bài làm (${N} câu)</th><th>Số câu đúng</th><th>Điểm (thang 10)</th></tr></thead><tbody>` +
    rows.map(r => `<tr><td>${r.id}</td><td class="l">${esc(r.name)}</td><td>${esc(r.lop)}</td><td class="mono">${r.ans.split('').map((c, i) => `<span class="${c === s.key[i] ? 'rv-ok' : c === '–' ? '' : 'rv-no'}">${c}</span>`).join('')}</td><td>${r.ok}/${N}</td><td><b>${vn1(r.s10)}</b></td></tr>`).join('') + '</tbody></table></div>';
  const avg = rows.length ? rows.reduce((a, r) => a + r.s10, 0) / rows.length : 0;
  modal('cres', '🏁 Kết quả chấm bằng thẻ – ' + esc(s.title), `<p>Đáp án: <b class="mono">${s.key}</b> · ${rows.length} học sinh · Điểm trung bình <b>${vn1(r1(avg))}</b></p>` +
    `<div class="qdist">${s.key.split('').map((c, i) => { const a = s.ans[i], n = Object.keys(a).length, ok = Object.values(a).filter(x => x === c).length; return `<span title="Câu ${i + 1}">C${i + 1}: ${n ? Math.round(ok / n * 100) : 0}%</span>`; }).join('')}</div>` + tb,
    `<button class="btn" id="crA">📈 Phân tích câu hỏi</button><button class="btn" id="crX">⬇ Excel</button><button class="btn" id="crBack">📷 Quét tiếp</button><button class="btn main" id="crSave">💾 Lưu vào kết quả${NET.kind() !== 'local' ? ' & gửi máy chủ' : ''}</button>`);
  $('#crBack').onclick = () => { closeModal('cres'); openScanner(s); };
  $('#crA').onclick = () => analysisModal(s);
  $('#crX').onclick = () => download(buildXlsx({ name: 'ChamThe', title: 'KẾT QUẢ CHẤM BẰNG THẺ ABCD – ' + s.title, sub: ['Đáp án: ' + s.key + ' · Xuất lúc ' + fmtStamp(new Date().toISOString())],
    head: ['Thẻ', 'Họ và tên', 'Số báo danh', 'Lớp', 'Trường', 'Bài làm', 'Số câu đúng', 'Số câu', 'Điểm thang 10'], widths: [6, 26, 12, 8, 22, 24, 11, 8, 12],
    rows: rows.map(r => [r.id, r.name, r.sbd, r.lop, r.truong, r.ans, r.ok, N, r.s10]) }), 'ChamThe_' + s.title.replace(/[^\wÀ-ỹ]+/g, '_') + '.xlsx');
  $('#crSave').onclick = async () => {
    const now = new Date().toISOString(), cur = store.get(LS_RES, []); let n = 0;
    for (const r of rows) { if (!r.done) continue; const rec = { id: 'C' + s.id + '_' + r.id, mode: 'card', topic: 'CARD', topicName: s.title, lang: 'vi', name: r.name, sbd: r.sbd, lop: r.lop, truong: r.truong,
      p1: r.ok, p2: 0, p3: 0, score: r.ok, score10: r.s10, max: N, dur: 0, startAt: s.created, submitAt: now, warns: 0, auto: '', card: r.id, answers: r.ans, keyStr: s.key, schoolId: s.school || '', examSchool: s.school || '', examOwner: s.owner || '' };
      const i = cur.findIndex(x => x.id === rec.id); if (i >= 0) cur[i] = rec; else cur.push(rec); n++; NET.addResult(rec); }
    store.set(LS_RES, cur); toast(`✔ Đã lưu ${n} bài vào bảng kết quả`); closeModal('cres');
  };
}

/* ---------- THẺ "THẺ TRẢ LỜI" TRONG QUẢN TRỊ ---------- */
function cardAdminHTML() {
  const R = rosterAll(), lops = [...new Set(R.map(r => r.lop).filter(Boolean))];
  const lopSel = id => `<select class="sel" id="${id}"><option value="ALL">Tất cả (${R.length} HS)</option>${lops.map(l => `<option value="${esc(l)}">Lớp ${esc(l)} (${R.filter(r => r.lop === l).length} HS)</option>`).join('')}</select>`;
  const s = store.get(LS_CSES, null);
  return `<p><b>Chấm nhanh bằng thẻ A–B–C–D</b> cho lớp học sinh không có điện thoại: mỗi em một thẻ in sẵn (mã riêng). Khi trả lời, học sinh xoay thẻ để chữ cái mình chọn ở <b>phía trên</b> và giơ lên; giáo viên mở camera điện thoại quét một lượt – phần mềm nhận ra từng thẻ, ghi đáp án, chấm điểm theo tên trong danh sách.</p>
  <fieldset class="fs"><legend>① In thẻ (làm một lần, dùng mãi)</legend>
    <p class="note">Thẻ số <i>k</i> ứng với học sinh thứ <i>k</i> trong <b>👥 Danh sách HS</b> (theo thứ tự đã tải lên). Nếu thay danh sách thì in lại thẻ. Tối đa ${CARD.MAXID} thẻ.</p>
    <div class="row">${lopSel('kLop')}<select class="sel" id="kPer"><option value="2">2 thẻ / trang A4 (to, quét xa)</option><option value="1">1 thẻ / trang (hội trường)</option><option value="4">4 thẻ / trang</option><option value="6">6 thẻ / trang (nhỏ)</option></select>
      <button class="btn main" id="kPrint">🖨 In thẻ theo danh sách</button></div>
    <div class="row"><label>Hoặc in thẻ trống (không tên) số từ <input type="number" class="num" id="kA" value="1" min="1" max="${CARD.MAXID}"> đến <input type="number" class="num" id="kB" value="40" min="1" max="${CARD.MAXID}"></label><button class="btn" id="kPrintBlank">🖨 In thẻ trống</button></div></fieldset>
  <fieldset class="fs"><legend>② Tạo phiên chấm</legend>
    <div class="form-grid"><label>Tên phiên<input id="kTitle" value="Kiểm tra nhanh ${new Date().toLocaleDateString('vi-VN')}"></label><label>Lớp được chấm${lopSel('kSLop')}</label>
    <label>Nguồn câu hỏi<select id="kSrc"><option value="bank">Lấy câu nhiều lựa chọn từ ngân hàng đề (trình chiếu)</option><option value="key">Đề giấy – tự nhập dãy đáp án</option></select></label>
    <label id="kTopicL">Chủ đề<select id="kTopic">${ALLT().map(t => `<option value="${t.id}">${esc(t.name.vi)}</option>`).join('')}${BANKS.GV ? `<option value="GV">📄 ${esc(gvTitle())}</option>` : ''}</select></label>
    <label id="kNL">Số câu<input type="number" id="kN" value="10" min="1" max="40"></label>
    <label id="kKeyL" hidden>Dãy đáp án (mỗi chữ một câu, ví dụ ABDCA…)<input id="kKey" placeholder="ABCDABCDAB"></label></div>
    <div class="row"><button class="btn main" id="kNew">➕ Tạo phiên mới</button></div></fieldset>
  <fieldset class="fs"><legend>③ Phiên hiện tại</legend><div id="kCur">${s ? '' : '<p class="note">Chưa có phiên nào.</p>'}</div></fieldset>
  <details class="howto"><summary>📘 Hướng dẫn quét thẻ bằng điện thoại</summary><ol>
    <li>Đưa file phần mềm lên web (https) – ví dụ GitHub Pages, Netlify; nhập địa chỉ ở thẻ <b>🔗 Phát đề</b>. Camera chỉ hoạt động khi trang mở bằng https.</li>
    <li>Trên máy tính: tạo phiên → bấm <b>📱 Mã QR cho điện thoại</b>. Dùng camera điện thoại quét mã → trang mở thẳng chế độ quét (nhập mật khẩu quản trị).</li>
    <li>Điện thoại cần có danh sách học sinh để hiện họ tên: dùng bản HTML đã gắn cấu hình (thẻ ☁️) hoặc kết nối Firebase/Google Sheets.</li>
    <li>Mỗi câu: học sinh giơ thẻ → giáo viên lia điện thoại chậm qua cả lớp (cách 1–6 m). Khung <b style="color:#00a152">xanh</b> = đã ghi nhận. Bấm ▶ để sang câu tiếp.</li>
    <li>Xong bấm <b>🏁 Chấm điểm</b> → xem điểm từng em → <b>Lưu</b> (nếu có máy chủ, máy tính bấm "Lấy kết quả từ máy chủ" sẽ thấy ngay) hoặc tải Excel.</li></ol></details>`;
}
function cardAdminBind() {
  const swap = () => { const b = $('#kSrc').value === 'bank'; $('#kTopicL').hidden = $('#kNL').hidden = !b; $('#kKeyL').hidden = b; };
  $('#kSrc').onchange = swap; swap();
  $('#kPrint').onclick = () => { const R = rosterAll(), l = $('#kLop').value; if (!R.length) return toast('Chưa có danh sách học sinh – hãy tải danh sách hoặc in thẻ trống'); const ids = R.map((r, i) => ({ r, id: i + 1 })).filter(x => l === 'ALL' || x.r.lop === l).map(x => x.id).filter(id => id <= CARD.MAXID); printCards({ ids, per: +$('#kPer').value }); };
  $('#kPrintBlank').onclick = () => { const a = clamp(+$('#kA').value || 1, 1, CARD.MAXID), b = clamp(+$('#kB').value || a, a, CARD.MAXID); printCards({ ids: Array.from({ length: b - a + 1 }, (_, i) => a + i), per: +$('#kPer').value }); };
  const drawCur = () => {
    const s = store.get(LS_CSES, null); if (!s) return;
    const done = s.ans.filter(a => Object.keys(a).length).length;
    $('#kCur').innerHTML = `<p><b>${esc(s.title)}</b> · ${s.key.length} câu · Lớp: ${s.lop === 'ALL' ? 'tất cả' : esc(s.lop)} · Đã quét ${done}/${s.key.length} câu · Đáp án: <span class="mono">${s.key}</span></p>
      <div class="row">${s.qs ? '<button class="btn main" id="kProj">🖥 Trình chiếu câu hỏi</button>' : ''}<button class="btn warm" id="kScan">📷 Quét thẻ trên máy này</button><button class="btn" id="kQR">📱 Mã QR cho điện thoại</button><button class="btn" id="kRes">🏁 Xem điểm</button></div>`;
    if (s.qs) $('#kProj').onclick = () => projector(s, 0);
    $('#kScan').onclick = () => { closeModal('admin'); openScanner(s); };
    $('#kRes').onclick = () => cardResults(s);
    $('#kQR').onclick = () => { const l = sesLink(s); if (!l) return toast('Hãy nhập địa chỉ web của phần mềm ở thẻ 🔗 Phát đề trước'); showQR(l, 'Mở phiên chấm trên điện thoại', 'Quét bằng camera điện thoại của giáo viên. Trang mở thẳng chế độ quét thẻ (cần mật khẩu quản trị).'); };
  };
  drawCur();
  $('#kNew').onclick = async () => {
    try { const s = newSession({ title: $('#kTitle').value.trim(), src: $('#kSrc').value, topic: $('#kTopic').value, nq: clamp(+$('#kN').value || 10, 1, 40), key: $('#kKey').value, lop: $('#kSLop').value });
      const old = store.get(LS_CSES, null); if (old && old.ans.some(a => Object.keys(a).length) && !await confirmBox('Tạo phiên mới?', 'Phiên cũ đã có dữ liệu quét. Hãy lưu kết quả phiên cũ trước (🏁 Xem điểm → Lưu). Vẫn tạo phiên mới?', 'Tạo mới')) return;
      store.set(LS_CSES, s); drawCur(); toast('✔ Đã tạo phiên chấm'); } catch (e) { toast('✘ ' + e.message); }
  };
}

/* ---------- THẺ "PHÁT ĐỀ" (link + mã QR) ---------- */
function pubAdminHTML() {
  const tl = ALLT().map(t => `<option value="${t.id}">${esc(t.name.vi)}</option>`).join('') + (BANKS.GV ? `<option value="GV">📄 ${esc(gvTitle())}</option>` : '');
  return `<p>Phát đề cho học sinh bằng <b>đường link</b> hoặc <b>mã QR</b>: học sinh quét mã (camera điện thoại / Zalo) hoặc bấm link → mở thẳng bài <b>luyện tập</b> hoặc <b>kiểm tra</b> của chủ đề đã chọn.</p>
  <div class="form-grid"><label>Địa chỉ web của phần mềm (đã đăng lên mạng)<input id="uBase" placeholder="https://…/Phong_do_luong_ao_KHTN6_Chuong1.html" value="${esc(pubBase())}"></label>
    <label>Chế độ<select id="uMode"><option value="test">🧪 Kiểm tra</option><option value="practice">📝 Luyện tập</option></select></label><label>Chủ đề / đề<select id="uTopic">${tl}</select></label></div>
  <div class="row"><button class="btn main" id="uMake">🔗 Tạo link &amp; mã QR</button></div><div id="uOut"></div>
  <details class="howto"><summary>📘 Đưa phần mềm lên web miễn phí</summary><ol>
    <li>Ở thẻ ☁️ bấm <b>Tải bản HTML đã gắn cấu hình</b> (bản này có sẵn cài đặt, đề của giáo viên, danh sách HS).</li>
    <li>Vào <b>app.netlify.com/drop</b> và kéo thả file đó (hoặc dùng GitHub Pages / Google Drive không hỗ trợ chạy trang). Sao chép địa chỉ https được cấp, dán vào ô trên.</li>
    <li>Tạo link/QR cho từng bài, chiếu lên bảng hoặc gửi vào nhóm Zalo lớp.</li></ol>
    <p class="note">Link chỉ chứa tên chủ đề và chế độ; thời gian làm bài, chống gian lận… vẫn theo cài đặt của giáo viên. Muốn thu kết quả tập trung thì cần kết nối Google Sheets hoặc Firebase.</p></details>`;
}
function pubAdminBind() {
  $('#uMake').onclick = () => {
    const base = $('#uBase').value.trim().split('#')[0];
    if (!/^https?:\/\//.test(base)) return feedback($('#uOut'), 'bad', 'Hãy nhập địa chỉ web bắt đầu bằng https:// (file trên máy tính không tạo link cho học sinh được).');
    store.set(LS_PUB, base);
    const mode = $('#uMode').value, t = $('#uTopic').value, link = `${base}#go=${mode}:${t}`, nm = $('#uTopic').selectedOptions[0].textContent;
    $('#uOut').className = ''; $('#uOut').innerHTML = `<div class="pubcard"><div class="qrwrap">${QR.svg(link, 260)}</div><div><h3>${mode === 'test' ? '🧪 Kiểm tra' : '📝 Luyện tập'}: ${esc(nm)}</h3><input class="inp" readonly value="${esc(link)}"><div class="row"><button class="btn" id="uCopy">📋 Sao chép link</button><button class="btn" id="uBig">🔍 Phóng to để chiếu</button><button class="btn" id="uSvg">⬇ Tải mã QR</button></div></div></div>`;
    $('#uCopy').onclick = async () => { try { await navigator.clipboard.writeText(link); toast('✔ Đã sao chép link'); } catch (_) { toast(link); } };
    $('#uBig').onclick = () => showQR(link, (mode === 'test' ? 'Kiểm tra: ' : 'Luyện tập: ') + nm, 'Học sinh dùng camera điện thoại quét mã để vào làm bài.');
    $('#uSvg').onclick = () => download(new Blob([QR.svg(link, 1024)], { type: 'image/svg+xml' }), `QR_${mode}_${t}.svg`);
  };
}

/* =====================================================================
   CHẾ ĐỘ THÀNH PHỐ (Firebase): tài khoản giáo viên, phân quyền theo trường,
   ngân hàng đề nhiều trường, danh sách trường / giáo viên / học sinh.
   Toàn bộ dùng Firebase REST API (không cần thư viện ngoài).
   ===================================================================== */
const LS_CU = 'PDLA_city_user', TSTD = 'TSTD';
const CITY = {
  on() { return NET.kind() === 'firebase'; },
  key: () => BK().fb.apiKey, pid: () => BK().fb.projectId,
  superEmail: () => String((BK().fb || {}).super || '').trim().toLowerCase(),
  base() { return `https://firestore.googleapis.com/v1/projects/${CITY.pid()}/databases/(default)/documents`; },
  full(path) { return `projects/${CITY.pid()}/databases/(default)/documents/${path}`; },
  /* ---------- chuyển đổi dữ liệu Firestore ---------- */
  enc(v) {
    if (v === null || v === undefined) return { nullValue: null };
    if (typeof v === 'boolean') return { booleanValue: v };
    if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
    if (typeof v === 'string') return { stringValue: v };
    if (Array.isArray(v)) return { arrayValue: { values: v.map(CITY.enc) } };
    if (typeof v === 'object') return { mapValue: { fields: CITY.fields(v) } };
    return { stringValue: String(v) };
  },
  fields(o) { const f = {}; Object.keys(o).forEach(k => { if (o[k] !== undefined) f[k] = CITY.enc(o[k]); }); return f; },
  dec(v) {
    if (!v) return null;
    if ('stringValue' in v) return v.stringValue; if ('integerValue' in v) return +v.integerValue; if ('doubleValue' in v) return +v.doubleValue;
    if ('booleanValue' in v) return v.booleanValue; if ('timestampValue' in v) return v.timestampValue; if ('nullValue' in v) return null;
    if ('arrayValue' in v) return (v.arrayValue.values || []).map(CITY.dec);
    if ('mapValue' in v) { const o = {}; const f = v.mapValue.fields || {}; Object.keys(f).forEach(k => o[k] = CITY.dec(f[k])); return o; }
    return null;
  },
  doc(d) { if (!d || !d.fields) return null; const o = { _id: d.name.split('/').pop() }; Object.keys(d.fields).forEach(k => o[k] = CITY.dec(d.fields[k])); return o; },
  /* ---------- gọi API ---------- */
  ERR: { EMAIL_EXISTS: 'Email này đã được đăng ký.', EMAIL_NOT_FOUND: 'Email chưa được đăng ký.', INVALID_PASSWORD: 'Sai mật khẩu.', INVALID_LOGIN_CREDENTIALS: 'Sai email hoặc mật khẩu.', USER_DISABLED: 'Tài khoản đã bị khoá.', TOO_MANY_ATTEMPTS_TRY_LATER: 'Thử quá nhiều lần – vui lòng đợi vài phút.', WEAK_PASSWORD: 'Mật khẩu quá yếu (tối thiểu 6 kí tự).', INVALID_EMAIL: 'Email không hợp lệ.', OPERATION_NOT_ALLOWED: 'Chưa bật đăng nhập Email/Mật khẩu trong Firebase (Authentication → Sign-in method).', PERMISSION_DENIED: 'Không có quyền thực hiện thao tác này.', ALREADY_EXISTS: 'Dữ liệu đã tồn tại.', CREDENTIAL_TOO_OLD_LOGIN_AGAIN: 'Vui lòng đăng nhập lại rồi thử lại.', TOKEN_EXPIRED: 'Phiên đăng nhập hết hạn – vui lòng đăng nhập lại.' },
  err(m) { const k = String(m || '').split(/[ :]/)[0]; return new Error(CITY.ERR[k] || CITY.ERR[m] || m || 'Lỗi kết nối'); },
  async idt(ep, body) {
    const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:${ep}?key=${CITY.key()}`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Firebase-Locale': 'vi' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw CITY.err(j.error && j.error.message); return j;
  },
  async req(url, opt = {}, tok) {
    const h = { 'Content-Type': 'application/json' }; if (tok) h.Authorization = 'Bearer ' + tok;
    const r = await fetch(url, Object.assign({ headers: h }, opt)); const j = r.status === 204 ? {} : await r.json().catch(() => ({}));
    if (!r.ok) { const e = j.error || (Array.isArray(j) && j[0] && j[0].error) || {}; const err = CITY.err(e.status || e.message || ('HTTP ' + r.status)); err.code = r.status; err.status = e.status; throw err; }
    return j;
  },
  /* ---------- phiên đăng nhập của giáo viên ---------- */
  U: null, PROF: null,
  load() { CITY.U = store.get(LS_CU, null); return CITY.U; },
  save(j) { CITY.U = { uid: j.localId || j.user_id, email: (j.email || (CITY.U && CITY.U.email) || '').toLowerCase(), idToken: j.idToken || j.id_token, refreshToken: j.refreshToken || j.refresh_token, exp: Date.now() + (+(j.expiresIn || j.expires_in || 3600) - 120) * 1000 }; store.set(LS_CU, CITY.U); return CITY.U; },
  async token() {
    const u = CITY.U || CITY.load(); if (!u) return null;
    if (u.exp > Date.now()) return u.idToken;
    const r = await fetch(`https://securetoken.googleapis.com/v1/token?key=${CITY.key()}`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(u.refreshToken) });
    const j = await r.json().catch(() => ({})); if (!r.ok) { CITY.logout(); throw CITY.err('TOKEN_EXPIRED'); }
    CITY.save(Object.assign({ email: u.email }, j)); return CITY.U.idToken;
  },
  async tok() { return (await CITY.token().catch(() => null)) || await NET.anonToken(); },
  logout() { CITY.U = null; CITY.PROF = null; localStorage.removeItem(LS_CU); sessionStorage.removeItem('PDLA_city_ok'); },
  async signIn(email, pw) { const j = await CITY.idt('signInWithPassword', { email: email.trim(), password: pw, returnSecureToken: true }); return CITY.save(j); },
  async signUp(email, pw) { const j = await CITY.idt('signUp', { email: email.trim(), password: pw, returnSecureToken: true }); return CITY.save(j); },
  async verified() { const j = await CITY.idt('lookup', { idToken: await CITY.token() }); return !!(j.users && j.users[0] && j.users[0].emailVerified); },
  async sendVerify() { return CITY.idt('sendOobCode', { requestType: 'VERIFY_EMAIL', idToken: await CITY.token() }); },
  async sendReset(email) { return CITY.idt('sendOobCode', { requestType: 'PASSWORD_RESET', email: email.trim() }); },
  async changePw(pw) { const j = await CITY.idt('update', { idToken: await CITY.token(), password: pw, returnSecureToken: true }); CITY.save(Object.assign({ email: CITY.U.email }, j)); },
  async deleteMe() { try { await CITY.idt('delete', { idToken: await CITY.token() }); } catch (_) {} CITY.logout(); },
  /* ---------- Firestore ---------- */
  async get(path, tok) { try { return CITY.doc(await CITY.req(`${CITY.base()}/${path}`, {}, tok || await CITY.tok())); } catch (e) { if (e.code === 404) return null; throw e; } },
  async create(coll, id, obj, tok) { return CITY.req(`${CITY.base()}/${coll}?documentId=${encodeURIComponent(id)}`, { method: 'POST', body: JSON.stringify({ fields: CITY.fields(obj) }) }, tok || await CITY.tok()); },
  async set(path, obj, tok) { return CITY.req(`${CITY.base()}/${path}`, { method: 'PATCH', body: JSON.stringify({ fields: CITY.fields(obj) }) }, tok || await CITY.tok()); },
  async patch(path, obj, tok) { const q = Object.keys(obj).map(k => 'updateMask.fieldPaths=' + encodeURIComponent(k)).join('&'); return CITY.req(`${CITY.base()}/${path}?${q}`, { method: 'PATCH', body: JSON.stringify({ fields: CITY.fields(obj) }) }, tok || await CITY.tok()); },
  async del(path, tok) { return CITY.req(`${CITY.base()}/${path}`, { method: 'DELETE' }, tok || await CITY.tok()); },
  async list(coll, tok) { const out = []; let page = ''; do { const j = await CITY.req(`${CITY.base()}/${coll}?pageSize=300${page ? '&pageToken=' + page : ''}`, {}, tok || await CITY.tok()); (j.documents || []).forEach(d => out.push(CITY.doc(d))); page = j.nextPageToken || ''; } while (page); return out; },
  async query(coll, filters, tok) {
    const ff = filters.map(([f, op, v]) => ({ fieldFilter: { field: { fieldPath: f }, op: { '==': 'EQUAL', 'in': 'IN', '>=': 'GREATER_THAN_OR_EQUAL', '<=': 'LESS_THAN_OR_EQUAL' }[op] || op, value: CITY.enc(v) } }));
    const where = ff.length === 1 ? ff[0] : { compositeFilter: { op: 'AND', filters: ff } };
    const j = await CITY.req(`${CITY.base()}:runQuery`, { method: 'POST', body: JSON.stringify({ structuredQuery: { from: [{ collectionId: coll }], where } }) }, tok || await CITY.tok());
    return (Array.isArray(j) ? j : []).filter(x => x.document).map(x => CITY.doc(x.document));
  },
  async commit(writes, tok) { // writes: [{path, obj}] (ghi đè) hoặc {path, del:true}
    tok = tok || await CITY.tok();
    for (let i = 0; i < writes.length; i += 400) {
      const w = writes.slice(i, i + 400).map(x => x.del ? { delete: CITY.full(x.path) } : { update: { name: CITY.full(x.path), fields: CITY.fields(x.obj) } });
      await CITY.req(`${CITY.base()}:commit`, { method: 'POST', body: JSON.stringify({ writes: w }) }, tok);
    }
  },
  /* ---------- hồ sơ & vai trò ---------- */
  isSuper() { return !!(CITY.U && CITY.superEmail() && CITY.U.email === CITY.superEmail()); },
  role() { return CITY.isSuper() ? 'super' : CITY.PROF ? CITY.PROF.role : ''; },
  school() { return CITY.isSuper() ? '*' : CITY.PROF ? CITY.PROF.school : ''; },
  canAdmin(s) { return CITY.isSuper() || (CITY.PROF && CITY.PROF.role === 'school_admin' && CITY.PROF.school === s); },
  async profile() { if (!CITY.U) return null; CITY.PROF = await CITY.get('users/' + CITY.U.uid, await CITY.token()); return CITY.PROF; },
  /* ---------- dữ liệu dùng chung (có bộ nhớ đệm) ---------- */
  _c: {},
  async cached(k, f, ms = 300000) { const c = CITY._c[k]; if (c && Date.now() - c.t < ms) return c.v; const v = await f(); CITY._c[k] = { t: Date.now(), v }; return v; },
  clear(k) { if (k) delete CITY._c[k]; else CITY._c = {}; },
  async schools() { return CITY.cached('schools', async () => (await CITY.list('schools')).sort((a, b) => (a.order || 0) - (b.order || 0) || String(a.name).localeCompare(b.name, 'vi'))); },
  schoolName(id, list) { if (id === TSTD) return 'Thí sinh tự do'; if (id === 'APP') return 'Đề của phần mềm'; const s = (list || (CITY._c.schools && CITY._c.schools.v) || []).find(x => x._id === id); return s ? s.name : id; },
  async dir(sid) { return CITY.cached('dir_' + sid, async () => (await CITY.query('dir', [['school', '==', sid]])).sort((a, b) => a.name.localeCompare(b.name, 'vi'))); },
  async claims(sid) { return CITY.cached('claims_' + sid, async () => CITY.query('claims', [['school', '==', sid]]), 30000); },
  async roster(sid) { return CITY.cached('roster_' + sid, async () => { const d = await CITY.get('roster/' + sid); try { return d ? JSON.parse(d.json) : []; } catch (_) { return []; } }, 120000); },
  async exams(sid) { // sid: mã trường, hoặc null = tất cả trường
    return CITY.cached('exams_' + (sid || 'ALL'), async () => (sid ? await CITY.query('exams', [['school', '==', sid]]) : await CITY.list('exams')).sort((a, b) => String(b.date).localeCompare(String(a.date))), 60000);
  },
  async examBank(id) { const d = await CITY.get('exambank/' + id); if (!d) throw new Error('Không tìm thấy đề (có thể đã bị xoá).'); return JSON.parse(d.json); }
};
const slugId = s => norm(s).replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 60) || 'x';
/* cài đề của trường vào ngân hàng câu hỏi để trộn và chấm */
function installExam(meta, bank) {
  const id = 'EX_' + meta._id; ['mc', 'tf', 'sa'].forEach(p => bank[p] = bank[p] || []);
  bank.title = meta.title; bank.meta = meta; BANKS[id] = bank; return id;
}

