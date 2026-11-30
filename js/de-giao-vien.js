/* Đề của giáo viên: tạo mẫu Word, đọc Word/PDF, chuẩn hoá đề */
/* =====================================================================
   ĐỀ CỦA GIÁO VIÊN: tạo mẫu Word (.docx) và đọc đề Word tải lên
   ===================================================================== */

const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
/* ---- tạo file .docx mẫu ---- */
function makeDocxTemplate() {
  const run = (txt, o = {}) => `<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>${o.b ? '<w:b/>' : ''}${o.i ? '<w:i/>' : ''}${o.c ? `<w:color w:val="${o.c}"/>` : ''}<w:sz w:val="${o.sz || 26}"/></w:rPr><w:t xml:space="preserve">${xesc(txt)}</w:t></w:r>`;
  const P = (txt, o = {}) => `<w:p><w:pPr>${o.center ? '<w:jc w:val="center"/>' : ''}<w:spacing w:after="60"/></w:pPr>${run(txt, o)}</w:p>`;
  const PL = (label, txt, o = {}) => `<w:p><w:pPr><w:spacing w:after="60"/></w:pPr>${run(label, { b: true, c: o.c })}${run(txt, o)}</w:p>`;
  const H = 'C00000', G = '1F4E79';
  const body = [
    P('MẪU ĐỀ KIỂM TRA – PHÒNG HỌC ĐA NĂNG KHTN 6', { b: true, center: true, sz: 30, c: '6A1070' }),
    P('(Theo định dạng Công văn 7991/BGDĐT-GDTrH: Phần I nhiều lựa chọn – Phần II đúng sai – Phần III trả lời ngắn)', { i: true, center: true, sz: 22 }),
    P('HƯỚNG DẪN SOẠN ĐỀ (đọc kĩ, có thể xoá phần hướng dẫn này khi soạn):', { b: true, c: G }),
    P('1. Giữ nguyên các dòng mốc: "TÊN ĐỀ:", "PHẦN I", "PHẦN II", "PHẦN III". Mỗi câu bắt đầu bằng "Câu" + số + dấu chấm, ví dụ "Câu 1.".', { i: true, c: G, sz: 22 }),
    P('2. Phần I: bốn phương án viết ở đầu dòng "A.", "B.", "C.", "D." (chữ in hoa, có dấu chấm), chỉ một phương án đúng; tiếp theo là dòng "Đáp án: B".', { i: true, c: G, sz: 22 }),
    P('3. Phần II: viết bối cảnh sau "Câu 1."; bốn ý viết ở đầu dòng "a)", "b)", "c)", "d)"; dòng đáp án ghi Đ (đúng) hoặc S (sai) theo thứ tự a, b, c, d, ví dụ "Đáp án: Đ S Đ S". Nên có 2 ý đúng, 2 ý sai.', { i: true, c: G, sz: 22 }),
    P('4. Phần III: dòng "Đáp án: 6,4" – tối đa 4 kí tự gồm chữ số, dấu phẩy, dấu trừ. Câu chọn nhận định: ghi các số thứ tự đúng theo thứ tự tăng dần, ví dụ "Đáp án: 135".', { i: true, c: G, sz: 22 }),
    P('5. Có thể thêm dòng "Lời giải: …" ngay sau đáp án (dùng khi học sinh luyện tập hoặc khi giáo viên cho xem đáp án).', { i: true, c: G, sz: 22 }),
    P('6. Hình ảnh: chèn ảnh (Insert → Pictures) vào một dòng riêng, ngay dưới câu dẫn của câu hỏi. Nên có ít nhất 20% số câu có hình.', { i: true, c: G, sz: 22 }),
    P('7. Công thức, kí hiệu: gõ dạng LaTeX đặt giữa hai dấu $, ví dụ $1\\,\\text{m} = 100\\,\\text{cm}$ hoặc $t(^\\circ\\text{F}) = t(^\\circ\\text{C}) \\times 1{,}8 + 32$. Không dùng công cụ Equation của Word.', { i: true, c: G, sz: 22 }),
    P('8. Nên soạn ít nhất 12 câu Phần I, 5 câu Phần II, 6 câu Phần III. Nếu soạn nhiều hơn, mỗi lần làm bài phần mềm lấy ngẫu nhiên đủ 12 – 5 – 6 câu; thứ tự câu và thứ tự phương án luôn được trộn.', { i: true, c: G, sz: 22 }),
    P('9. Câu hỏi bằng TIẾNG ANH (đề án đưa tiếng Anh thành ngôn ngữ thứ hai): viết "[EN]" ngay sau "Câu 3." rồi viết câu hỏi, các phương án, lời giải bằng tiếng Anh. Khi đăng đề, giáo viên khai báo số điểm/số câu tiếng Anh; phần mềm chọn đủ các câu [EN] và bắt buộc học sinh làm bằng tiếng Anh.', { i: true, c: G, sz: 22 }),
    P(''),
    PL('TÊN ĐỀ: ', 'Kiểm tra 15 phút – Chương I. Các phép đo'),
    P('PHẦN I', { b: true, c: H }),
    PL('Câu 1. ', 'Trong Hệ đơn vị đo lường hợp pháp của Việt Nam, đơn vị đo chiều dài là'),
    P('A. mét (m).'), P('B. xentimét (cm).'), P('C. milimét (mm).'), P('D. kilômét (km).'),
    PL('Đáp án: ', 'A', { c: H }), PL('Lời giải: ', 'Đơn vị đo chiều dài là mét (m); cm, mm, km là các đơn vị khác.'),
    PL('Câu 2. ', 'Khối lượng $2{,}5\\,\\text{kg}$ bằng'),
    P('A. $250\\,\\text{g}$.'), P('B. $2\\,500\\,\\text{g}$.'), P('C. $25\\,\\text{g}$.'), P('D. $25\\,000\\,\\text{g}$.'),
    PL('Đáp án: ', 'B', { c: H }), PL('Lời giải: ', '$1\\,\\text{kg} = 1\\,000\\,\\text{g}$ nên $2{,}5\\,\\text{kg} = 2\\,500\\,\\text{g}$.'),
    PL('Câu 3. ', '[EN] Which instrument is used to measure the mass of an object?'),
    P('A. A balance (scale).'), P('B. A ruler.'), P('C. A stopwatch.'), P('D. A thermometer.'),
    PL('Đáp án: ', 'A', { c: H }), PL('Lời giải: ', 'Mass is measured with a balance (scale); a ruler measures length, a stopwatch measures time, a thermometer measures temperature.'),
    P('PHẦN II', { b: true, c: H }),
    PL('Câu 1. ', 'Bạn An dùng thước thẳng có GHĐ $30\\,\\text{cm}$ và ĐCNN $1\\,\\text{mm}$ để đo chiều dài chiếc bút chì.'),
    P('a) Thước này đo được độ dài lớn nhất là $30\\,\\text{cm}$.'), P('b) Khoảng cách giữa hai vạch chia liên tiếp là $1\\,\\text{cm}$.'),
    P('c) Đặt mắt nhìn vuông góc với cạnh thước ở đầu kia của vật khi đọc.'), P('d) An có thể ghi kết quả đo là $15{,}35\\,\\text{cm}$.'),
    PL('Đáp án: ', 'Đ S Đ S', { c: H }), PL('Lời giải: ', 'ĐCNN là 1 mm nên b) sai; kết quả chỉ ghi đến 0,1 cm nên d) sai.'),
    P('PHẦN III', { b: true, c: H }),
    PL('Câu 1. ', 'Một chiếc lá đặt dọc theo thước, cuống lá ngang vạch $1\\,\\text{cm}$, chóp lá ngang vạch $7{,}4\\,\\text{cm}$. Chiều dài chiếc lá là bao nhiêu xentimét (cm)? (Kết quả làm tròn đến hàng phần mười)'),
    PL('Đáp án: ', '6,4', { c: H }), PL('Lời giải: ', '$7{,}4 - 1 = 6{,}4\\,\\text{cm}$.'),
    PL('Câu 2. ', 'Cho các nhận định: (1) Ước lượng trước khi đo. (2) Đặt mắt nhìn xiên. (3) Đặt vạch số 0 ngang một đầu vật. (4) Chọn thước có GHĐ nhỏ hơn chiều dài cần đo. (5) Đọc theo vạch chia gần nhất. (6) Đặt thước chéo. Em hãy chọn các nhận định đúng rồi ghi đáp án bằng một dãy số theo thứ tự tăng dần.'),
    PL('Đáp án: ', '135', { c: H }),
    P('HẾT', { b: true, center: true })
  ].join('');
  const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1418" w:header="709" w:footer="709" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const z = zipStore([
    { name: '[Content_Types].xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>` },
    { name: '_rels/.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>` },
    { name: 'word/document.xml', data: doc }]);
  return new Blob([z], { type: DOCX_MIME });
}
/* ---- giải nén .docx ---- */
async function unzipEntries(buf) {
  const u8 = new Uint8Array(buf), dv = new DataView(buf);
  let e = u8.length - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('Không phải file Word (.docx) hợp lệ. Hãy lưu đề dưới dạng .docx.');
  const cnt = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true); const files = {}, dec = new TextDecoder();
  for (let k = 0; k < cnt; k++) {
    const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
    files[dec.decode(u8.subarray(p + 46, p + 46 + nl))] = { method, csize, lo }; p += 46 + nl + xl + cl;
  }
  const bytes = async name => {
    const f = files[name]; if (!f) return null;
    const ds = 30 + dv.getUint16(f.lo + 26, true) + dv.getUint16(f.lo + 28, true), data = u8.subarray(f.lo + ds, f.lo + ds + f.csize);
    if (f.method === 0) return data;
    if (typeof DecompressionStream === 'undefined') throw new Error('Trình duyệt quá cũ – hãy dùng Chrome, Edge, Safari bản mới.');
    return new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  };
  return { files, bytes, text: async n => { const b = await bytes(n); return b ? dec.decode(b) : null; } };
}
/* ---- đọc các dòng của file Word (giữ hình ảnh, dấu gạch chân / tô màu / in đậm) ---- */
async function docxLines(buf) {
  const z = await unzipEntries(buf), P = s => new DOMParser().parseFromString(s, 'application/xml');
  const xml = await z.text('word/document.xml'); if (!xml) throw new Error('Không tìm thấy nội dung văn bản trong file Word.');
  const rels = {}, relXml = await z.text('word/_rels/document.xml.rels');
  if (relXml) P(relXml).querySelectorAll('Relationship').forEach(r => rels[r.getAttribute('Id')] = r.getAttribute('Target'));
  const imgURL = async rid => {
    const tg = rels[rid]; if (!tg) return null; const path = 'word/' + tg.replace(/^\.?\//, '').replace(/^word\//, '');
    const b = await z.bytes(path); if (!b) return null; const ext = path.split('.').pop().toLowerCase();
    const mime = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', bmp: 'image/bmp', svg: 'image/svg+xml', webp: 'image/webp' }[ext];
    if (!mime) return null; let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return `data:${mime};base64,${btoa(s)}`;
  };
  const red = c => { if (!c || c === 'auto') return false; const n = parseInt(c, 16); if (isNaN(n)) return false; const r = n >> 16, g = n >> 8 & 255, b = n & 255; return r > 150 && g < 90 && b < 90; };
  const doc = P(xml), lines = [];
  const runFmt = r => { const pr = r.getElementsByTagName('w:rPr')[0]; if (!pr) return [false, false];
    const g = n => pr.getElementsByTagName(n)[0], u = g('w:u'), hl = g('w:highlight'), sh = g('w:shd'), col = g('w:color'), b = g('w:b');
    const m = (u && u.getAttribute('w:val') !== 'none') || (hl && hl.getAttribute('w:val') !== 'none') || (sh && sh.getAttribute('w:fill') && !/^(auto|FFFFFF)$/i.test(sh.getAttribute('w:fill'))) || (col && red(col.getAttribute('w:val')));
    return [!!m, !!(b && b.getAttribute('w:val') !== '0' && b.getAttribute('w:val') !== 'false')]; };
  // đọc một đoạn văn: chữ + dấu (gạch chân/tô màu) + in đậm cho từng kí tự
  async function para(p) {
    let t = ''; const mk = [], bd = [];
    const add = (s, m, b) => { t += s; for (let i = 0; i < s.length; i++) { mk.push(m); bd.push(b); } };
    const walk = (n, f) => { for (const c of n.childNodes) {
      if (c.nodeName === 'w:r') { walk(c, runFmt(c)); continue; }
      if (c.nodeName === 'w:t' || c.nodeName === 'm:t') add(c.textContent, f ? f[0] : false, f ? f[1] : false);
      else if (c.nodeName === 'w:tab' || c.nodeName === 'w:br' || c.nodeName === 'w:cr') add(' ', false, false);
      else if (c.nodeName !== 'w:pPr' && c.nodeName !== 'w:rPr' && c.childNodes && c.childNodes.length) walk(c, f); } };
    walk(p, null);
    const imgs = [];
    for (const bl of Array.from(p.getElementsByTagName('a:blip')).concat(Array.from(p.getElementsByTagName('v:imagedata')))) {
      const rid = bl.getAttribute('r:embed') || bl.getAttribute('r:id'); const u = rid && await imgURL(rid); if (u) imgs.push(u);
    }
    return { t, mk, bd, imgs, numbered: p.getElementsByTagName('w:numPr').length > 0 };
  }
  // bỏ khoảng trắng thừa nhưng giữ đúng vị trí dấu
  const push = (r, cells) => {
    let T = '', M = [], B = [];
    for (let i = 0; i < r.t.length; i++) { const ch = /\s/.test(r.t[i]) ? ' ' : r.t[i]; if (ch === ' ' && (!T.length || T[T.length - 1] === ' ')) continue; T += ch; M.push(r.mk[i]); B.push(r.bd[i]); }
    if (T.endsWith(' ')) { T = T.slice(0, -1); M.pop(); B.pop(); }
    lines.push({ t: T, imgs: r.imgs, mk: M, bd: B, numbered: r.numbered, cells: cells || null });
  };
  const kids = (n, name) => Array.from(n.childNodes).filter(c => c.nodeName === name);
  async function body(n) {
    for (const c of Array.from(n.childNodes)) {
      if (c.nodeName === 'w:p') push(await para(c));
      else if (c.nodeName === 'w:tbl') {
        for (const tr of kids(c, 'w:tr')) {
          const row = { t: '', mk: [], bd: [], imgs: [], numbered: false }, cells = [];
          for (const tc of kids(tr, 'w:tc')) {
            const cell = { t: '', mk: [], bd: [] };
            for (const p of Array.from(tc.getElementsByTagName('w:p'))) { const r = await para(p); if (cell.t) { cell.t += ' '; cell.mk.push(false); cell.bd.push(false); } cell.t += r.t; cell.mk.push(...r.mk); cell.bd.push(...r.bd); row.imgs.push(...r.imgs); if (r.numbered) row.numbered = true; }
            cells.push(cell.t.replace(/\s+/g, ' ').trim());
            if (row.t) { row.t += ' | '; row.mk.push(false, false, false); row.bd.push(false, false, false); }
            row.t += cell.t; row.mk.push(...cell.mk); row.bd.push(...cell.bd);
          }
          if (cells.length === 1) row.t = cells[0] ? row.t : '';
          push(row, cells.length > 1 ? cells : null);
        }
      } else if (c.childNodes && c.childNodes.length && c.nodeName !== 'w:sectPr') await body(c);
    }
  }
  const bd0 = doc.getElementsByTagName('w:body')[0]; await body(bd0 || doc.documentElement);
  return lines;
}
async function parseDocxExam(buf) { return parseExamLines(await docxLines(buf)); }
async function parseExamFile(file) {
  const buf = await file.arrayBuffer(), name = file.name.toLowerCase();
  if (/\.pdf$/.test(name) || new Uint8Array(buf.slice(0, 5)).join() === '37,80,68,70,45') { const r = parseExamLines(await pdfLines(buf)); r.fixes.unshift('Đọc chữ từ file PDF (hình ảnh trong PDF không lấy được tự động – xem hướng dẫn bổ sung hình bên dưới).'); r.fromPdf = true; return r; }
  if (/\.doc$/.test(name)) throw new Error('File .doc (Word 97–2003) chưa đọc được. Hãy mở bằng Word → Lưu thành (Save As) → chọn "Word Document (*.docx)" rồi tải lên lại.');
  return parseDocxExam(buf);
}

/* ---- CHUẨN HOÁ: đọc đề "tự do" rồi đưa về đúng cấu trúc của phần mềm ---- */
function parseExamLines(lines) {
  const fixes = [], warnings = [], errors = [], cnt = {};
  const bump = k => cnt[k] = (cnt[k] || 0) + 1;
  const qs = []; let title = '', part = null, cur = null, field = 'stem', keyMode = false, keyPart = null, inst = false;
  const key = { mc: {}, tf: {}, sa: {}, any: {} }; let keyN = 0;
  const hasCau = lines.some(L => /^(C[âa]u|Question)\s*\d+/i.test(L.t));
  const partOf = (t, n) => {
    if (t.length > 170 || /^(c[âa]u|question)\s*\d/i.test(t)) return null;
    const head = n.match(/^(?:phan|part)\s+(iv|iii|ii|i|[1-4])\b/) || n.match(/^(iv|iii|ii|i|[a-d])\s*[.)/]\s*(trac nghiem|tu luan|cau hoi|cau trac)/);
    const kw = /dung\s*[-/]?\s*sai/.test(n) ? 'tf' : /tra loi ngan|dien (dap an|ket qua)|ghi (ket qua|dap so)/.test(n) ? 'sa' : /tu luan/.test(n) ? 'essay' : /nhieu (phuong an|lua chon)|trac nghiem/.test(n) ? 'mc' : null;
    if (!head && !(kw && t === t.toUpperCase() && t.length < 140)) return null;
    if (kw) return kw;
    return { i: 'mc', 1: 'mc', a: 'mc', ii: 'tf', 2: 'tf', b: 'tf', iii: 'sa', 3: 'sa', c: 'sa', iv: 'essay', 4: 'essay', d: 'essay' }[head[1]] || null;
  };
  const isKeyHead = n => n.length < 90 && (/^(bang\s+)?dap an(\s+(va|&)\s+huong dan(\s+cham)?)?(\s+(phan|de|chi tiet).*)?\s*[.:]?$/.test(n) || /^huong dan cham/.test(n) || /^(bang\s+)?dap an\s*[-–]\s*/.test(n));
  const close = () => { if (cur) qs.push(cur); cur = null; };
  const newQ = (n, rest, L) => { close(); const en = /^\s*[\[(]\s*EN\s*[\])]\s*/i.test(rest); cur = { n, part, stem: rest.replace(/^\s*[\[(]\s*EN\s*[\])]\s*/i, ''), en, imgs: L.imgs.slice(), items: [], ans: null, ansSrc: '', e: '' }; field = 'stem'; };
  // nhãn phương án ở đầu dòng: A. / A) / (A) / A: ; có thể nhiều phương án trên một dòng
  const splitItems = L => {
    const t = L.t, re = /(^|\s)\(?([A-Da-d])\s*[.):](?=\s*\S)/g, ms = []; let m;
    while ((m = re.exec(t))) ms.push({ i: m.index + m[1].length, L: m[2], len: m[0].length - m[1].length });
    if (!ms.length || ms[0].i !== 0) return null;
    const keep = [ms[0]];
    for (let k = 1; k < ms.length; k++) { const prev = keep[keep.length - 1]; if (ms[k].L.toLowerCase().charCodeAt(0) === prev.L.toLowerCase().charCodeAt(0) + 1 && (ms[k].L === ms[k].L.toUpperCase()) === (prev.L === prev.L.toUpperCase()) && /\s{2,}|[.;]\s*$|\s$/.test(t.slice(prev.i, ms[k].i)) ) keep.push(ms[k]); }
    if (keep.length > 1) bump('inline');
    return keep.map((k, j) => { const end = j + 1 < keep.length ? keep[j + 1].i : t.length, s = k.i + k.len;
      const labMk = L.mk && L.mk.slice(k.i, k.i + 2).some(Boolean), body = L.mk ? L.mk.slice(s, end) : [], bodyMk = body.length && body.filter(Boolean).length > body.length * .6;
      const labB = L.bd && L.bd.slice(k.i, k.i + 2).every(Boolean);
      return { L: k.L, text: t.slice(s, end).replace(/^\s*\|\s*|\s*\|\s*$/g, '').trim().replace(/[;]$/, '').trim(), mk: !!(labMk || bodyMk), bd: !!labB, lower: k.L === k.L.toLowerCase(), paren: t[k.i + 1] === ')' || t[k.i] === '(' }; });
  };
  const keyLine = (t, n) => {
    t = t.replace(/\s*\|\s*/g, ' ').replace(/\s+/g, ' ').trim(); n = norm(t);
    let got = 0; const kp = keyPart;
    const put = (p, num, v) => { (key[p || 'any'])[num] = v; got++; keyN++; };
    // dạng bảng: "Câu 1 2 3 ..." rồi "Đáp án A B C ..."
    const nums = n.match(/^(?:cau hoi|cau so|cau|question|so cau)((\s+\d{1,2}){2,})$/);
    if (nums) { keyLine.row = nums[1].trim().split(/\s+/).map(Number); return true; }
    if (keyLine.row) { const toks = t.replace(/^(Đáp án đúng|Đáp án|ĐA|Đ\/A|Dap an|Chọn|Phương án|PA|Kết quả|Answer)\s*[:.]?\s*/i, '').trim().split(/\s+/).filter(Boolean); if (toks.length === keyLine.row.length) { keyLine.row.forEach((num, i) => put(kp, num, toks[i])); keyLine.row = null; return true; } keyLine.row = null; }
    const r7 = n.match(/^(?:cau\s*)?(\d{1,2})?\s*([a-d])\s*[).]?\s*(dung|sai|d|s)$/);
    if (r7) { if (r7[1]) keyLine.tfq = +r7[1]; if (keyLine.tfq) { const q = keyLine.tfq, m = (keyLine.tfm = keyLine.tfm || {}); (m[q] = m[q] || {})[r7[2]] = r7[3][0] === 'd' ? 'Đ' : 'S'; if (Object.keys(m[q]).length === 4) put('tf', q, 'abcd'.split('').map(x => m[q][x] || 'S').join(' ')); return true; } }
    if (/^(?:cau\s*)?\d{1,2}$/.test(n)) { keyLine.tfq = +n.replace(/\D/g, ''); return true; }
    if (kp === 'tf' || (!kp && /(^|\s)[a-d]\s*[).:-]?\s*(dung|sai|d|s)\b/.test(n))) {
      const m = n.match(/^(?:cau\s*)?(\d{1,2})\s*[.:)\-–]?\s*(.*)$/); if (m) { const marks = m[2].replace(/(^|\s|,|;)[a-d]\s*[).:\-–]\s*/g, ' ').split(/[^a-z]+/).filter(x => /^(d|s|dung|sai)$/.test(x)); if (marks.length === 4) { put('tf', +m[1], marks.map(x => x[0] === 'd' ? 'Đ' : 'S').join(' ')); return true; } }
    }
    if (kp === 'sa') { const re = /(?:c[âa]u\s*)?(\d{1,2})\s*[.:)\-–]\s*(-?[\d]+(?:[.,]\d+)?)(?!\d)/gi; let m; while ((m = re.exec(t))) put('sa', +m[1], m[2]); if (got) return true; }
    const re = /(?:c[âa]u\s*)?(\d{1,2})\s*[.:)\-–]?\s*([A-D])(?![A-Za-zÀ-ỹ])/g; let m; while ((m = re.exec(t))) put(kp === 'tf' || kp === 'sa' ? kp : 'mc', +m[1], m[2]);
    if (!got && !kp) { const r2 = /(?:c[âa]u\s*)?(\d{1,2})\s*[.:)\-–]\s*(-?\d+(?:[.,]\d+)?)(?!\d)/gi; while ((m = r2.exec(t))) put('sa', +m[1], m[2]); }
    return got > 0;
  };
  for (const L of lines) {
    const t = (L.t || '').trim(), n = norm(t);
    if (/^(ten de|tieu de)\s*:/.test(n)) { title = t.replace(/^[^:]*:\s*/, '').trim(); continue; }
    if (/^huong dan soan de/.test(n)) { inst = true; continue; }
    if (inst) { if (/^\d+\.\s/.test(t) || /^\(theo/.test(n)) continue; inst = false; }
    if (!t && !L.imgs.length) continue;
    if (isKeyHead(n)) { close(); keyMode = true; keyPart = null; continue; }
    if (!keyMode && L.cells && L.cells.length >= 3 && /^(cau|cau hoi|cau so|question)$/.test(norm(L.cells[0])) && L.cells.slice(1).every(c => /^\d{1,2}$/.test(c.trim()) || !c.trim())) { close(); keyMode = true; }
    const pp = partOf(t, n);
    if (pp) { if (keyMode) keyPart = pp; else { close(); part = pp; } continue; }
    if (/^(het|-+\s*het\s*-+|\*+\s*het)/.test(n) && t.length < 20) { close(); continue; }
    if (keyMode) { if (!keyLine(t, n) && L.t) { /* dòng khác trong phần đáp án: bỏ qua */ } continue; }
    if (!title && !qs.length && !cur && /(kiem tra|de thi|de kiem tra|on tap)/.test(n) && t.length < 140) { title = t; continue; }
    let qm = t.match(/^(?:C[âa]u|Question|Bài)\s*(\d+)\s*(?:\([^)]*đi[eể]m[^)]*\))?\s*[.:)\-–]?\s*(.*)$/i);
    if (!qm && !hasCau && !cur?.items.length) qm = null;
    if (!qm && !hasCau) { const m = t.match(/^(\d{1,2})\s*[.)]\s+(.*)$/); if (m && (!cur || cur.items.length || cur.ans)) qm = [0, m[1], m[2]]; }
    if (qm) { newQ(+qm[1], (qm[2] || '').replace(/^\([^)]*đi[eể]m[^)]*\)\s*[.:]?\s*/i, ''), L); continue; }
    if (!cur) continue;
    if (L.imgs.length) cur.imgs.push(...L.imgs);
    if (!t) continue;
    const am = t.match(/^(?:Đáp án|ĐA|Đ\/A|Dap an|Answer|Đáp số|Kết quả)\s*(?:đúng)?\s*[:：.\-–]?\s*(.+)$/i) || t.match(/^Chọn\s*[:.]?\s*([A-D])\s*\.?$/i);
    if (am && !(field === 'stem' && !cur.items.length && cur.part !== 'sa' && am[0].length > 60)) { cur.ans = am[1].trim(); cur.ansSrc = 'line'; field = 'ans'; continue; }
    const em = t.match(/^(?:Lời giải|Hướng dẫn giải|Hướng dẫn|Giải thích|Giải|HDG|Loi giai)\s*[:：.]\s*(.*)$/i);
    if (em) { cur.e = em[1]; field = 'e'; continue; }
    if (field === 'e') { cur.e += '<br>' + t; continue; }
    const its = splitItems(L);
    if (its && (cur.items.length + its.length <= 4 || !cur.items.length)) {
      const exp = cur.items.length ? cur.items[cur.items.length - 1].L.toLowerCase().charCodeAt(0) + 1 : 97;
      if (its[0].L.toLowerCase().charCodeAt(0) === exp) { cur.items.push(...its); field = 'item'; continue; }
    }
    if (L.numbered && cur.items.length < 4 && field !== 'ans' && (field === 'item' || cur.stem)) { cur.items.push({ L: 'abcd'[cur.items.length], text: t, mk: !!(L.mk && L.mk.filter(Boolean).length > t.length * .6), bd: false, lower: true, paren: true, auto: true }); field = 'item'; bump('numbered'); continue; }
    if (field === 'item') { cur.items[cur.items.length - 1].text += ' ' + t; continue; }
    if (field === 'stem') cur.stem += '<br>' + t.replace(/\s\|\s/g, ' &nbsp;│&nbsp; ');
  }
  close();
  // ---- phân loại từng câu + gắn đáp án ----
  const out = { mc: [], tf: [], sa: [] }, probs = [];
  let essay = 0;
  qs.forEach(q => {
    const its = q.items.slice(0, 4), lowerParen = its.length && its.every(x => x.lower && (x.paren || x.auto));
    const nA = norm(q.ans || ''), dsAns = /^((d|s|dung|sai)[\s,;.\-]*){4}$/.test(nA.replace(/[a-d]\s*[).:\-–]\s*/g, ' ').trim());
    let type = q.part === 'essay' ? 'essay' : null;
    if (!type) { if (its.length >= 3 && (q.part === 'tf' || dsAns || (lowerParen && q.part !== 'mc' && !/^[a-d]$/i.test(nA)))) type = 'tf'; else if (its.length >= 3) type = 'mc'; else type = q.part === 'mc' && !its.length && /^[A-D]$/i.test(q.ans || '') ? 'mc' : 'sa'; }
    if (type === 'essay') { essay++; return; }
    if (q.part && q.part !== type) bump('moved');
    const keyOf = p => { const k = key[p][q.n] ?? key.any[q.n]; return k; };
    if (!q.ans) { const k = keyOf(type); if (k != null) { q.ans = String(k); q.ansSrc = 'key'; bump('fromKey'); } }
    const nA2 = norm(q.ans || '');
    const tag = `${{ mc: 'Phần I', tf: 'Phần II', sa: 'Phần III' }[type]} – câu ${q.n} (gốc)`;
    const img = q.imgs.length ? { k: 'raw', html: q.imgs.map(u => `<img src="${u}" alt="">`).join('') } : undefined;
    const stem = q.stem.replace(/^(<br>)+|(<br>)+$/g, '').trim();
    if (its.some(x => x.L === x.L.toLowerCase()) && type === 'mc') bump('relabel');
    if (type === 'mc') {
      const o = its.map(x => x.text.replace(/\s+/g, ' ').trim()); let a = -1;
      const k = (q.ans || '').trim().toUpperCase().match(/^\(?([A-D])\b/);
      if (k) a = 'ABCD'.indexOf(k[1]);
      if (a < 0) { const mk = its.map(x => x.mk), b = its.map(x => x.bd); if (mk.filter(Boolean).length === 1) { a = mk.indexOf(true); bump('marked'); } else if (b.filter(Boolean).length === 1) { a = b.indexOf(true); bump('marked'); } }
      const pr = []; if (o.length !== 4) pr.push(`cần đủ 4 phương án (đọc được ${o.length})`); if (a < 0) pr.push('chưa có đáp án (ghi "Đáp án: B", gạch chân/tô đỏ phương án đúng, hoặc thêm bảng đáp án cuối đề)');
      while (o.length < 4) o.push('');
      out.mc.push({ q: stem, o: o.slice(0, 4), a: Math.max(0, a), e: q.e, img, lv: '', en: q.en || undefined, _bad: pr.length ? pr : null, _tag: tag, _miss: pr.length === 1 && a < 0 });
      if (pr.length) probs.push(`${tag}: ${pr.join('; ')}.`);
    } else if (type === 'tf') {
      let marks = nA2.replace(/(^|\s|,|;)[a-d]\s*[).:\-–]\s*/g, ' ').split(/[^a-z]+/).filter(x => /^(d|s|dung|sai)$/.test(x)).map(x => x[0] === 'd');
      const comp = nA2.replace(/[^a-z]/g, ''); if (marks.length !== 4 && /^[ds]{4}$/.test(comp)) marks = [...comp].map(c => c === 'd');
      let st = its.map(x => x.text.trim());
      if (marks.length !== 4) { const tails = st.map(s => norm(s).match(/[\s(\-–]+(dung|sai|d|s)\)?\.?$/)); if (tails.every(Boolean)) { marks = tails.map(m => m[1][0] === 'd'); st = st.map(s => s.replace(/[\s(\-–]+(Đúng|Sai|Đ|S)\)?\.?$/i, '').trim()); bump('tfTail'); } }
      const pr = []; if (st.length !== 4) pr.push(`cần đủ 4 ý a), b), c), d) (đọc được ${st.length})`); if (marks.length !== 4) pr.push('chưa có đáp án Đ/S cho đủ 4 ý (ví dụ "Đáp án: Đ S Đ S")');
      while (st.length < 4) st.push('');
      const s = st.slice(0, 4).map((x, j) => [x, !!marks[j], '', '']);
      if (marks.length === 4) { const nT = marks.filter(Boolean).length; if (nT === 0 || nT === 4) warnings.push(`${tag}: cả 4 ý cùng ${nT ? 'Đúng' : 'Sai'} – nên có cả ý đúng và ý sai.`); }
      out.tf.push({ ctx: stem, s, e: q.e, img, en: q.en || undefined, _bad: pr.length ? pr : null, _tag: tag, _miss: pr.length === 1 && marks.length !== 4 });
      if (pr.length) probs.push(`${tag}: ${pr.join('; ')}.`);
    } else {
      let fullStem = stem; if (its.length) fullStem += '<br>' + its.map(x => `${x.L}) ${x.text}`).join('<br>');
      const a = (q.ans || '').replace(/\s/g, '').replace(/\./g, ',').replace(/[−–]/g, '-').replace(/[^\d,\-]/g, '');
      const isSet = /tang dan/.test(norm(fullStem));
      const pr = []; if (!q.ans) pr.push('chưa có đáp án'); else if (!/^-?[0-9,]{1,4}$/.test(a)) pr.push(`đáp án "${q.ans}" không hợp lệ (tối đa 4 kí tự gồm chữ số, dấu phẩy, dấu trừ)`);
      out.sa.push({ q: fullStem, a, type: isSet ? 'set' : 'num', e: q.e, img, lv: '', en: q.en || undefined, _bad: pr.length ? pr : null, _tag: tag, _miss: pr.length === 1 && !q.ans });
      if (pr.length) probs.push(`${tag}: ${pr.join('; ')}.`);
    }
  });
  if (cnt.inline) fixes.push(`Tách các phương án viết trên cùng một dòng thành từng dòng A., B., C., D. (${cnt.inline} dòng).`);
  if (cnt.numbered) fixes.push(`Nhận ${cnt.numbered} phương án/ý được đánh số tự động của Word.`);
  if (cnt.relabel) fixes.push(`Đổi nhãn phương án viết thường (a., b.) sang dạng chuẩn A., B., C., D. (${cnt.relabel} câu).`);
  if (cnt.fromKey) fixes.push(`Lấy đáp án từ bảng đáp án (cuối đề hoặc bảng "Câu – Đáp án") cho ${cnt.fromKey} câu.`);
  if (cnt.marked) fixes.push(`Nhận đáp án theo phương án được gạch chân / tô màu / in đậm cho ${cnt.marked} câu – thầy cô kiểm tra lại giúp.`);
  if (cnt.tfTail) fixes.push(`Nhận đáp án Đ/S ghi ở cuối từng ý cho ${cnt.tfTail} câu đúng sai.`);
  if (cnt.moved) fixes.push(`Xếp lại ${cnt.moved} câu vào đúng phần theo dạng câu hỏi (nhiều lựa chọn / đúng sai / trả lời ngắn).`);
  if (essay) fixes.push(`Bỏ qua ${essay} câu tự luận (phần mềm chỉ chấm trắc nghiệm theo CV 7991).`);
  fixes.push('Đánh lại số thứ tự câu từ 1 trong từng phần; chuẩn hoá các dòng mốc TÊN ĐỀ, PHẦN I, PHẦN II, PHẦN III, Đáp án, Lời giải.');
  const good = p => out[p].filter(q => !q._bad);
  const bank = { title: title || 'Đề của giáo viên', mc: good('mc'), tf: good('tf'), sa: good('sa') };
  const all = { title: bank.title, mc: out.mc, tf: out.tf, sa: out.sa };
  if (!qs.length) errors.push('Không tìm thấy câu hỏi nào. Mỗi câu nên bắt đầu bằng "Câu 1.", "Câu 2."… (hoặc "1.", "2." nếu cả đề không dùng chữ "Câu").');
  else if (!bank.mc.length && !bank.tf.length && !bank.sa.length) errors.push('Chưa có câu nào đủ thông tin (phương án + đáp án) để dùng. Xem danh sách cần sửa bên dưới.');
  [['mc', 12, 'I'], ['tf', 5, 'II'], ['sa', 6, 'III']].forEach(([p, need, nm]) => { if (bank[p].length && bank[p].length < need) warnings.push(`Phần ${nm} có ${bank[p].length} câu dùng được (chuẩn là ${need} câu). Đề vẫn dùng được; điểm thang 10 tính theo số câu thực có.`); });
  const nImg = ['mc', 'tf', 'sa'].reduce((s, p) => s + bank[p].filter(q => q.img).length, 0), tot = bank.mc.length + bank.tf.length + bank.sa.length;
  if (tot && nImg / tot < 0.2) warnings.push(`Mới có ${nImg}/${tot} câu có hình ảnh (yêu cầu tối thiểu 20%).`);
  return { bank, all, errors, warnings, fixes, problems: probs };
}

/* ---- XUẤT ĐỀ ĐÃ CHUẨN HOÁ RA FILE WORD (.docx) đúng mẫu của phần mềm ---- */
async function bankToDocx(bank, note) {
  const media = []; let rid = 10;
  const run = (txt, o = {}) => `<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>${o.b ? '<w:b/>' : ''}${o.i ? '<w:i/>' : ''}${o.c ? `<w:color w:val="${o.c}"/>` : ''}${o.hl ? '<w:highlight w:val="yellow"/>' : ''}<w:sz w:val="${o.sz || 26}"/></w:rPr>${String(txt).split('<br>').map((s, i) => (i ? '<w:br/>' : '') + `<w:t xml:space="preserve">${xesc(s.replace(/<[^>]+>/g, ''))}</w:t>`).join('')}</w:r>`;
  const P = (txt, o = {}) => `<w:p><w:pPr>${o.center ? '<w:jc w:val="center"/>' : ''}<w:spacing w:after="60"/></w:pPr>${run(txt, o)}</w:p>`;
  const PL = (label, txt, o = {}) => `<w:p><w:pPr><w:spacing w:after="60"/></w:pPr>${run(label, { b: true, c: o.c })}${run(txt, o)}</w:p>`;
  const size = src => new Promise(r => { const im = new Image(); im.onload = () => r([im.naturalWidth || 400, im.naturalHeight || 300]); im.onerror = () => r([400, 300]); im.src = src; });
  const pic = async src => {
    const m = src.match(/^data:image\/(png|jpeg|gif|bmp|webp|svg\+xml);base64,(.*)$/); if (!m) return '';
    const ext = { png: 'png', jpeg: 'jpg', gif: 'gif', bmp: 'bmp', webp: 'webp', 'svg+xml': 'svg' }[m[1]], id = 'rId' + (++rid), nm = `image${rid}.${ext}`;
    media.push({ name: 'word/media/' + nm, data: Uint8Array.from(atob(m[2]), c => c.charCodeAt(0)), id, nm, ext });
    let [w, h] = await size(src); const maxW = 5400000, emu = 9525; let cx = w * emu, cy = h * emu; if (cx > maxW) { cy = Math.round(cy * maxW / cx); cx = maxW; }
    return `<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${rid}" name="Hinh ${rid}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${rid}" name="${nm}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
  };
  const imgs = async q => { if (!q.img || !q.img.html) return ''; const srcs = [...q.img.html.matchAll(/src="([^"]+)"/g)].map(m => m[1]); let s = ''; for (const x of srcs) s += await pic(x); return s; };
  const H = 'C00000', bad = q => q._bad ? P('⚠ CẦN SỬA: ' + q._bad.join('; '), { b: true, c: 'C00000', hl: true, sz: 22 }) : '';
  let body = P(bank.title || 'ĐỀ KIỂM TRA', { b: true, center: true, sz: 30, c: '6A1070' }) + P('(Đề đã được Phòng học đa năng KHTN 6 chuẩn hoá theo mẫu – có thể chỉnh sửa rồi tải lên lại)', { i: true, center: true, sz: 20, c: '1F4E79' });
  if (note) body += P(note, { i: true, sz: 20, c: '1F4E79' });
  body += PL('TÊN ĐỀ: ', bank.title || 'Đề của giáo viên');
  if (bank.mc.length) { body += P('PHẦN I', { b: true, c: H }); for (const [i, q] of bank.mc.entries()) { body += bad(q) + PL(`Câu ${i + 1}. `, (q.en ? '[EN] ' : '') + q.q) + await imgs(q) + q.o.map((o, j) => P(`${'ABCD'[j]}. ${o}`)).join('') + PL('Đáp án: ', q._bad && q._bad.some(x => /đáp án/.test(x)) ? '?' : 'ABCD'[q.a], { c: H }) + (q.e ? PL('Lời giải: ', q.e) : ''); } }
  if (bank.tf.length) { body += P('PHẦN II', { b: true, c: H }); for (const [i, q] of bank.tf.entries()) { body += bad(q) + PL(`Câu ${i + 1}. `, (q.en ? '[EN] ' : '') + q.ctx) + await imgs(q) + q.s.map((s, j) => P(`${'abcd'[j]}) ${s[0]}`)).join('') + PL('Đáp án: ', q._bad && q._bad.some(x => /Đ\/S/.test(x)) ? '? ? ? ?' : q.s.map(s => s[1] ? 'Đ' : 'S').join(' '), { c: H }) + (q.e ? PL('Lời giải: ', q.e) : ''); } }
  if (bank.sa.length) { body += P('PHẦN III', { b: true, c: H }); for (const [i, q] of bank.sa.entries()) { body += bad(q) + PL(`Câu ${i + 1}. `, (q.en ? '[EN] ' : '') + q.q) + await imgs(q) + PL('Đáp án: ', q.a || '?', { c: H }) + (q.e ? PL('Lời giải: ', q.e) : ''); } }
  body += P('HẾT', { b: true, center: true });
  const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1418" w:header="709" w:footer="709" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const exts = [...new Set(media.map(m => m.ext))], mime = { png: 'image/png', jpg: 'image/jpeg', gif: 'image/gif', bmp: 'image/bmp', webp: 'image/webp', svg: 'image/svg+xml' };
  const z = zipStore([
    { name: '[Content_Types].xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${exts.map(e => `<Default Extension="${e}" ContentType="${mime[e]}"/>`).join('')}<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>` },
    { name: '_rels/.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>` },
    { name: 'word/_rels/document.xml.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${media.map(m => `<Relationship Id="${m.id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${m.nm}"/>`).join('')}</Relationships>` },
    { name: 'word/document.xml', data: doc }, ...media.map(m => ({ name: m.name, data: m.data }))]);
  return new Blob([z], { type: DOCX_MIME });
}

IMGK.raw = s => s.html;
function installGV(bank) {
  if (!bank) return;
  ['mc', 'tf', 'sa'].forEach(p => bank[p] = bank[p] || []);
  BANKS.GV = bank;
}
const gvTitle = () => (BANKS.GV && BANKS.GV.title) || 'Đề của giáo viên';
function previewGV(bank) {
  const old = LANG; LANG = 'vi'; TEX_DEC = ',';
  let h = '<div class="gvprev">';
  [['mc', 'PHẦN I'], ['tf', 'PHẦN II'], ['sa', 'PHẦN III']].forEach(([p, nm]) => {
    if (!bank[p].length) return; h += `<div class="part-h">${nm} (${bank[p].length} câu)</div>`;
    bank[p].forEach((q, i) => {
      h += `<div class="qq rv"><p class="qt"><b class="n">Câu ${i + 1}.</b> ${texify(p === 'tf' ? q.ctx : q.q)}</p>${IMG(q.img)}`;
      if (p === 'mc') h += '<ol type="A">' + q.o.map((o, j) => `<li ${j === q.a ? 'class="rv-ok"' : ''}>${texify(o || '')}${j === q.a ? ' ✔' : ''}</li>`).join('') + '</ol>';
      if (p === 'tf') h += '<ol type="a">' + q.s.map(s => `<li>${texify(s[0])} – <b class="${s[1] ? 'rv-ok' : 'rv-no'}">${s[1] ? 'Đúng' : 'Sai'}</b></li>`).join('') + '</ol>';
      if (p === 'sa') h += `<p>Đáp án: <b class="rv-ok">${esc(q.a)}</b>${q.type === 'set' ? ' (chọn nhận định)' : ''}</p>`;
      if (q.e) h += `<div class="explain">💡 ${texify(q.e)}</div>`;
      h += '</div>';
    });
  });
  LANG = old; TEX_DEC = old === 'en' ? '.' : ',';
  return h + '</div>';
}

/* ===== Đọc chữ trong file PDF (dùng thư viện pdf.js nhúng sẵn, nén gzip) ===== */
let _pdfjs = null;
function loadScript(src) { return new Promise(res => { const e = document.createElement('script'); e.src = src; e.onload = () => res(true); e.onerror = () => res(false); document.head.appendChild(e); }); }
async function gunzipText(id) {
  const key = id === 'PDFJS_LIB' ? 'lib' : 'wk';
  if (!(window.__PDFJS && window.__PDFJS[key])) await loadScript(key === 'lib' ? 'lib/pdfjs-thu-vien.js' : 'lib/pdfjs-worker.js');
  if (!(window.__PDFJS && window.__PDFJS[key])) throw new Error('Không tải được bộ đọc PDF (thư mục lib/).');
  const b = Uint8Array.from(atob(window.__PDFJS[key]), c => c.charCodeAt(0));
  if (typeof DecompressionStream === 'undefined') throw new Error('Trình duyệt quá cũ để đọc PDF – hãy dùng Chrome, Edge hoặc Safari bản mới.');
  return await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
}
async function loadPdfJs() {
  if (_pdfjs) return _pdfjs;
  const url = t => URL.createObjectURL(new Blob([t], { type: 'text/javascript' }));
  const lib = await import(url(await gunzipText('PDFJS_LIB')));
  lib.GlobalWorkerOptions.workerSrc = url(await gunzipText('PDFJS_WK'));
  return (_pdfjs = lib);
}
/* Tìm các đường gạch ngang mảnh (gạch chân) trên trang PDF: trả về [{x0, x1, y}] theo toạ độ của chữ */
async function pdfUnderlines(lib, page) {
  try {
    const ol = await page.getOperatorList(), O = lib.OPS, out = [];
    let ctm = [1, 0, 0, 1, 0, 0]; const st = [];
    const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
    const ap = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
    for (let i = 0; i < ol.fnArray.length; i++) {
      const fn = ol.fnArray[i], ar = ol.argsArray[i];
      if (fn === O.save) st.push(ctm.slice()); else if (fn === O.restore) ctm = st.pop() || ctm;
      else if (fn === O.transform) ctm = mul(ctm, ar);
      else if (fn === O.constructPath && ar) {
        const mm = [...ar].reverse().find(v => v && v.length === 4 && [...v].every(x => typeof x === 'number'));
        if (!mm) continue;
        const p1 = ap(ctm, mm[0], mm[1]), p2 = ap(ctm, mm[2], mm[3]);
        const x0 = Math.min(p1[0], p2[0]), x1 = Math.max(p1[0], p2[0]), y0 = Math.min(p1[1], p2[1]), y1 = Math.max(p1[1], p2[1]);
        if (x1 - x0 > 2 && y1 - y0 < 2.2 && x1 - x0 < 400) out.push({ x0, x1, y: (y0 + y1) / 2 });
      }
    }
    return out;
  } catch (_) { return []; }
}
/* Trả về danh sách dòng {t, imgs:[], mk:null} theo thứ tự đọc */
async function pdfLines(buf) {
  const lib = await loadPdfJs();
  const pdf = await lib.getDocument({ data: new Uint8Array(buf), isEvalSupported: false, useSystemFonts: true }).promise;
  const lines = [];
  for (let pn = 1; pn <= pdf.numPages; pn++) {
    const page = await pdf.getPage(pn), tc = await page.getTextContent();
    const ulines = await pdfUnderlines(lib, page);
    // Một số PDF (LibreOffice, Word dùng phông thay thế) vẽ chữ có dấu bằng phông khác, đè lên chỗ trống giữ sẵn
    const items = tc.items.filter(it => typeof it.str === 'string' && it.str.length).map((it, k) => ({ s: it.str, x: it.transform[4], y: it.transform[5], w: it.width, h: Math.abs(it.transform[3]) || it.height || 10, k }));
    items.forEach(it => { it.m = Array.from(it.s, (_, i) => { const cx = it.x + (i + .5) / it.s.length * it.w; return ulines.some(u => cx >= u.x0 - .5 && cx <= u.x1 + .5 && u.y <= it.y + it.h * .05 && u.y >= it.y - it.h * .4); }); });
    const rows = [];
    for (const it of items) { if (!it.s.trim() && !rows.length) continue; const r = rows.find(r => Math.abs(r.y - it.y) < Math.max(2, Math.min(r.h, it.h) * .45)); if (r) r.items.push(it); else if (it.s.trim()) rows.push({ y: it.y, h: it.h, items: [it] }); }
    rows.sort((a, b) => b.y - a.y);
    for (const r of rows) {
      r.items.sort((a, b) => a.x - b.x || a.k - b.k); const segs = [];
      for (const it of r.items) {
        const sg = segs.find(s => it.x >= s.x - .6 && it.x < s.x + s.w - .6);
        if (sg) { if (!it.s.trim()) continue;
          if (!sg.s.trim()) { sg.s = it.s + (sg.w - it.w > it.h * .15 ? ' ' : ''); continue; }
          const L = sg.s.length, idx = Math.round((it.x - sg.x) / (sg.w || 1) * L); let j = -1;
          for (let d = 0; d <= 3 && j < 0; d++) for (const c of [idx - d, idx + d, idx - d - 1]) if (c >= 0 && c < L && sg.s[c] === ' ') { j = c; break; }
          if (j >= 0) { sg.s = sg.s.slice(0, j) + it.s + sg.s.slice(j + 1); sg.m = sg.m.slice(0, j).concat(it.m, sg.m.slice(j + 1)); } else { sg.s = sg.s.slice(0, idx) + it.s + sg.s.slice(idx); sg.m = sg.m.slice(0, idx).concat(it.m, sg.m.slice(idx)); } continue; }
        segs.push({ ...it });
      }
      let t = '', mk = [], end = null; const sp = n => { t += ' '.repeat(n); for (let i = 0; i < n; i++) mk.push(false); };
      for (const sg of segs) { if (end !== null) { const gap = sg.x - end; if (gap > sg.h * 1.5) sp(3); else if (gap > sg.h * .18 && !/\s$/.test(t) && !/^\s/.test(sg.s)) sp(1); } t += sg.s; mk.push(...(sg.m || Array.from(sg.s, () => false))); end = Math.max(end ?? -1e9, sg.x + sg.w); }
      let T = '', M = []; for (let i = 0; i < t.length; i++) { const ch = /\s|\u00a0/.test(t[i]) ? ' ' : t[i]; if (ch === ' ' && (!T.length || T[T.length - 1] === ' ')) continue; T += ch; M.push(mk[i]); }
      if (T.endsWith(' ')) { T = T.slice(0, -1); M.pop(); }
      // giữ chỉ số kí tự khi chuẩn hoá Unicode (chữ tổ hợp → dựng sẵn)
      if (T.normalize('NFC').length !== T.length) { const T2 = []; const M2 = []; let i = 0; for (const ch of T.normalize('NFD').normalize('NFC')) { T2.push(ch); M2.push(M[Math.min(i, M.length - 1)]); i += ch.normalize('NFD').length; } T = T2.join(''); M = M2; }
      if (T) lines.push({ t: T, imgs: [], mk: M.some(Boolean) ? M : null });
    }
  }
  return lines;
}


/* ===== Sửa nhanh đáp án cho những câu chỉ còn thiếu đáp án (sau khi chuẩn hoá) ===== */
function bangSuaDapAn(res, box, onChange) {
  const miss = [];
  ['mc', 'tf', 'sa'].forEach(p => res.all[p].forEach(q => { if (q._bad && q._miss && !res.bank[p].includes(q)) miss.push([p, q]); }));
  if (!miss.length) { box.innerHTML = ''; return; }
  const short = s => esc(String(s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140));
  box.innerHTML = `<fieldset class="fs sua"><legend>✍️ Chọn nhanh đáp án cho ${miss.length} câu còn thiếu</legend>
    <p class="note">Phần mềm đã đọc được câu hỏi và phương án nhưng chưa tìm thấy đáp án. Thầy cô chọn đáp án ngay dưới đây rồi bấm <b>Đưa vào đề</b>.</p>
    ${miss.map(([p, q], k) => `<div class="suaq" data-k="${k}"><b>${esc(q._tag)}</b> – ${short(p === 'tf' ? q.ctx : q.q)}<div class="row">${
      p === 'mc' ? q.o.map((o, j) => `<label class="chk"><input type="radio" name="sua${k}" value="${j}"> <b>${'ABCD'[j]}.</b> ${short(o).slice(0, 60)}</label>`).join('')
      : p === 'tf' ? q.s.map((s, j) => `<span class="suatf">${'abcd'[j]}) <select class="sel" data-j="${j}"><option value="">?</option><option value="1">Đ</option><option value="0">S</option></select></span>`).join('')
      : `<input class="num" data-sa placeholder="vd 3,5" maxlength="4">`}</div></div>`).join('')}
    <div class="row"><button class="btn main" id="suaOK">✔ Đưa vào đề</button><span class="note" id="suaSt"></span></div></fieldset>`;
  box.querySelector('#suaOK').onclick = () => {
    let n = 0;
    miss.forEach(([p, q], k) => {
      const d = box.querySelector(`.suaq[data-k="${k}"]`);
      if (p === 'mc') { const r = d.querySelector('input:checked'); if (!r) return; q.a = +r.value; }
      if (p === 'tf') { const v = [...d.querySelectorAll('select')].map(s => s.value); if (v.some(x => x === '')) return; q.s.forEach((s, j) => s[1] = v[j] === '1'); }
      if (p === 'sa') { const v = d.querySelector('[data-sa]').value.replace(/\./g, ',').replace(/\s/g, ''); if (!/^-?[0-9,]{1,4}$/.test(v)) return; q.a = v; }
      q._bad = null; q._miss = false; res.bank[p].push(q); n++;
    });
    toast(n ? `✔ Đã đưa ${n} câu vào đề` : 'Chưa chọn đáp án cho câu nào');
    bangSuaDapAn(res, box, onChange); onChange && onChange(n);
  };
}
