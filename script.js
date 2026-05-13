/* ================================================
   CV·FORGE v2 — script.js
   ================================================ */

/* ================================
   STATE
   ================================ */
let color = '#185FA5';
let theme = 'classic';
let photoData = null;
let exps = [];
let projs = [];


/* ================================
   HELPERS
   ================================ */
function v(id) {
  return (document.getElementById(id) || {}).value || '';
}

function sw(name, btn) {
  document.querySelectorAll('.tc').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.getElementById('tc-' + name).classList.add('active');
  btn.classList.add('active');
}

function initials(n) {
  if (!n) return '';
  return n.split(' ').slice(0, 2).map(w => w[0] || '').join('').toUpperCase();
}

/* hex → rgba */
function hexRgba(hex, a) {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${a})`;
}

/* Lighten a color for backgrounds */
function hexLight(hex) {
  return hexRgba(hex, 0.08);
}

/* Toast notification */
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2400);
}

/* Reset all form fields */
function resetAll() {
  if (!confirm('هتمسح كل البيانات، متأكد؟')) return;
  ['f-name','f-title','f-email','f-phone','f-loc','f-li','f-gh','f-web',
   'f-bio','f-skills','f-eddeg','f-edsc','f-edyr'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  photoData = null;
  document.getElementById('ph-ph').style.display = 'flex';
  document.getElementById('ph-prev').style.display = 'none';
  exps = []; projs = [];
  renderExpList(); renderProjList();
  localStorage.removeItem('cvforge_data');
  render();
  showToast('تم مسح الكل ✓');
}

/* ================================
   PROGRESS BAR
   ================================ */
function updateProgress() {
  const checks = [
    !!v('f-name'),
    !!v('f-title'),
    !!v('f-email') || !!v('f-phone'),
    !!v('f-bio'),
    !!v('f-skills'),
    exps.length > 0,
    projs.length > 0,
    !!v('f-eddeg'),
    !!photoData,
    !!(v('f-li') || v('f-gh')),
  ];

  const done = checks.filter(Boolean).length;
  const pct = Math.round((done / checks.length) * 100);

  document.getElementById('progress-bar').style.width = pct + '%';
  document.getElementById('progress-pct').textContent = pct + '%';

  const hints = [
    !v('f-name')    && 'أضف اسمك',
    !v('f-title')   && 'أضف مسماك الوظيفي',
    !v('f-bio')     && 'أضف نبذة شخصية',
    !v('f-skills')  && 'أضف مهاراتك',
    exps.length===0 && 'أضف خبرة عملية',
    !v('f-eddeg')   && 'أضف بياناتك التعليمية',
  ].find(Boolean);

  document.getElementById('progress-hint').textContent = hints || (pct===100 ? 'سيرتك مكتملة 🎉' : 'جيد! استمر...');
}

/* ================================
   LOCAL STORAGE — Auto Save
   ================================ */
function saveData() {
  const data = {
    fields: ['f-name','f-title','f-email','f-phone','f-loc','f-li','f-gh','f-web',
             'f-bio','f-skills','f-eddeg','f-edsc','f-edyr','f-font']
      .reduce((acc, id) => { acc[id] = v(id); return acc; }, {}),
    color, theme, photoData, exps, projs
  };
  localStorage.setItem('cvforge_data', JSON.stringify(data));
}

function loadData() {
  try {
    const raw = localStorage.getItem('cvforge_data');
    if (!raw) return;
    const data = JSON.parse(raw);

    Object.entries(data.fields || {}).forEach(([id, val]) => {
      const el = document.getElementById(id);
      if (el && val) el.value = val;
    });

    if (data.color) {
      color = data.color;
      document.getElementById('color-picker').value = color;
    }

    if (data.theme) {
      theme = data.theme;
      document.querySelectorAll('.tcard').forEach(c => c.classList.remove('active'));
      const cards = document.querySelectorAll('.tcard');
      const themes = ['classic','modern','sidebar','minimal','bold','elegant','corporate','creative'];
      const idx = themes.indexOf(theme);
      if (idx >= 0 && cards[idx]) cards[idx].classList.add('active');
    }

    if (data.photoData) {
      photoData = data.photoData;
      document.getElementById('ph-ph').style.display = 'none';
      const img = document.getElementById('ph-prev');
      img.src = photoData; img.style.display = 'block';
    }

    exps = data.exps || [];
    projs = data.projs || [];
    renderExpList(); renderProjList();

    showToast('تم استرجاع بياناتك ✓');
  } catch(e) { /* ignore */ }
}


/* ================================
   PHOTO UPLOAD
   ================================ */
function handlePhoto(inp) {
  if (!inp.files[0]) return;
  const reader = new FileReader();
  reader.onload = e => {
    photoData = e.target.result;
    document.getElementById('ph-ph').style.display = 'none';
    const img = document.getElementById('ph-prev');
    img.src = photoData; img.style.display = 'block';
    render();
  };
  reader.readAsDataURL(inp.files[0]);
}


/* ================================
   THEME & COLOR
   ================================ */
function setTheme(t, btn) {
  theme = t;
  document.querySelectorAll('.tcard').forEach(c => c.classList.remove('active'));
  btn.classList.add('active');
  render();
}

function setColor(c, dot) {
  color = c;
  document.getElementById('color-picker').value = c;
  document.querySelectorAll('.cpre').forEach(d => d.classList.remove('active'));
  if (dot) dot.classList.add('active');
  render();
}

function setColorPicker(c) {
  color = c;
  document.querySelectorAll('.cpre').forEach(d => d.classList.remove('active'));
  render();
}


/* ================================
   EXPERIENCE & PROJECTS — CRUD
   ================================ */
function addExp() {
  exps.push({ id: Date.now(), role: '', company: '', period: '', desc: '', files: [] });
  renderExpList(); render();
}

function addProj() {
  projs.push({ id: Date.now(), name: '', tech: '', desc: '', files: [] });
  renderProjList(); render();
}

function delExp(id) {
  exps = exps.filter(e => e.id !== id);
  renderExpList(); render();
}

function delProj(id) {
  projs = projs.filter(e => e.id !== id);
  renderProjList(); render();
}

function handleFiles(id, list, inp) {
  const item = list.find(x => x.id === id);
  Array.from(inp.files).forEach(f => item.files.push({ name: f.name }));
  list === exps ? renderExpList() : renderProjList();
  render();
}

function removeFile(id, fname, list) {
  const item = list.find(x => x.id === id);
  item.files = item.files.filter(f => f.name !== fname);
  list === exps ? renderExpList() : renderProjList();
  render();
}


/* ================================
   BUILD EDITABLE BLOCK HTML
   ================================ */
function expBlock(e, list, listName) {
  const isExp = listName === 'exp';
  const listVar = isExp ? 'exps' : 'projs';

  const fileTags = e.files.map(f => `
    <span class="file-tag">
      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
        <polyline points="14 2 14 8 20 8"/>
      </svg>
      ${f.name}
      <span class="fx" onclick="removeFile(${e.id},'${f.name}',${listVar})">×</span>
    </span>`).join('');

  const specificFields = isExp ? `
    <div class="fl">
      <label>المسمى</label>
      <input value="${e.role}" oninput="exps.find(x=>x.id==${e.id}).role=this.value;render()" placeholder="Frontend Developer">
    </div>
    <div class="two">
      <div class="fl">
        <label>الشركة</label>
        <input value="${e.company}" oninput="exps.find(x=>x.id==${e.id}).company=this.value;render()" placeholder="شركة ABC">
      </div>
      <div class="fl">
        <label>الفترة</label>
        <input value="${e.period}" oninput="exps.find(x=>x.id==${e.id}).period=this.value;render()" placeholder="2023–الآن">
      </div>
    </div>` : `
    <div class="fl">
      <label>اسم المشروع</label>
      <input value="${e.name}" oninput="projs.find(x=>x.id==${e.id}).name=this.value;render()" placeholder="Resume Builder">
    </div>
    <div class="fl">
      <label>التقنيات</label>
      <input value="${e.tech}" oninput="projs.find(x=>x.id==${e.id}).tech=this.value;render()" placeholder="HTML, CSS, JS">
    </div>`;

  return `
    <div class="exp-blk">
      <div class="exp-blk-head">
        <span>${isExp ? 'خبرة' : 'مشروع'}</span>
        <button class="del-btn" onclick="${isExp ? 'delExp' : 'delProj'}(${e.id})">×</button>
      </div>
      ${specificFields}
      <div class="fl">
        <label>الوصف</label>
        <textarea oninput="${listVar}.find(x=>x.id==${e.id}).desc=this.value;render()" placeholder="وصف مختصر...">${e.desc}</textarea>
      </div>
      <div class="fl">
        <label>ملفات / مجلد المشروع</label>
        <div style="display:flex;flex-wrap:wrap;margin-bottom:.3rem">${fileTags}</div>
        <div class="file-drop" onclick="document.getElementById('fi-${e.id}').click()">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right:4px">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="17 8 12 3 7 8"/>
            <line x1="12" y1="3" x2="12" y2="15"/>
          </svg>
          ارفع ملفات أو مجلد
        </div>
        <input type="file" id="fi-${e.id}" multiple style="display:none"
          onchange="handleFiles(${e.id},${listVar},this)">
      </div>
    </div>`;
}

function renderExpList() {
  document.getElementById('exp-list').innerHTML = exps.map(e => expBlock(e, exps, 'exp')).join('');
}
function renderProjList() {
  document.getElementById('proj-list').innerHTML = projs.map(e => expBlock(e, projs, 'proj')).join('');
}


/* ================================
   CV BUILDING BLOCKS
   ================================ */

/* Photo element */
function buildPhotoEl(size, bgColor) {
  if (photoData) {
    return `<img src="${photoData}"
      style="width:${size}px;height:${size}px;border-radius:50%;object-fit:cover;
      flex-shrink:0;border:2.5px solid ${hexRgba(color, 0.3)}">`;
  }
  const name = v('f-name');
  const ini = initials(name);
  return `<div style="width:${size}px;height:${size}px;border-radius:50%;
    background:${bgColor || hexRgba(color, 0.15)};
    border:2px solid ${hexRgba(color, 0.25)};
    display:flex;align-items:center;justify-content:center;
    font-weight:800;font-size:${Math.round(size * 0.3)}px;
    color:${bgColor === 'rgba(255,255,255,0.18)' ? '#fff' : color};
    flex-shrink:0;font-family:sans-serif;letter-spacing:-0.02em">
    ${ini || '?'}</div>`;
}

/* Contact row */
function buildContacts(items, center) {
  const filtered = items.filter(Boolean);
  if (!filtered.length) return '';
  const sep = `<span style="color:${color};opacity:.4;margin:0 4px;font-size:6px;vertical-align:middle">●</span>`;
  const row = filtered.join(sep);
  return `<div style="display:flex;flex-wrap:wrap;align-items:center;font-size:10px;
    opacity:.58;margin-top:6px;font-family:sans-serif;line-height:1.8;
    ${center ? 'justify-content:center' : ''}">${row}</div>`;
}

/* Section title — enhanced with decorative elements */
function secTitle(text) {
  return `
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:.7rem;margin-top:1.1rem">
      <div style="width:3px;height:14px;background:${color};border-radius:2px;flex-shrink:0"></div>
      <span style="font-size:8.5px;font-weight:800;letter-spacing:.22em;text-transform:uppercase;
        color:${color};font-family:sans-serif;white-space:nowrap">${text}</span>
      <div style="flex:1;height:1px;background:linear-gradient(90deg,${hexRgba(color,0.25)},transparent)"></div>
    </div>`;
}

/* Bio section */
function buildBioSection(bio) {
  if (!bio) return '';
  return `${secTitle('عن نفسي')}
    <p style="font-size:11.5px;line-height:1.9;color:#555;font-family:sans-serif;
      margin-bottom:.2rem;padding-right:.5rem;border-right:2px solid ${hexRgba(color,0.18)}">${bio}</p>`;
}

/* Experience section */
function buildExpsSection() {
  if (!exps.length) return '';
  const items = exps.map(e => `
    <div style="margin-bottom:.9rem;padding-bottom:.9rem;border-bottom:1px solid #f0f0f0">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:.5rem">
        <div style="font-size:12.5px;font-weight:700;font-family:sans-serif;color:#111">${e.role || ''}</div>
        ${e.period ? `<span style="font-size:9.5px;color:#fff;background:${color};
          padding:2px 8px;border-radius:20px;font-family:sans-serif;font-weight:600;
          white-space:nowrap;flex-shrink:0">${e.period}</span>` : ''}
      </div>
      ${e.company ? `<div style="font-size:11px;color:${color};font-family:sans-serif;font-weight:600;margin-top:2px">${e.company}</div>` : ''}
      ${e.desc ? `<div style="font-size:11px;color:#666;line-height:1.7;margin-top:5px;font-family:sans-serif">${e.desc}</div>` : ''}
      ${e.files.length ? `<div style="display:flex;flex-wrap:wrap;gap:3px;margin-top:5px">
        ${e.files.map(f => `<span style="font-size:9px;padding:1px 8px;border-radius:10px;
          background:${hexLight(color)};color:${color};font-family:sans-serif;font-weight:600">📎 ${f.name}</span>`).join('')}
      </div>` : ''}
    </div>`).join('');
  return `${secTitle('الخبرات العملية')}<div>${items}</div>`;
}

/* Projects section */
function buildProjsSection() {
  if (!projs.length) return '';
  const items = projs.map(e => `
    <div style="margin-bottom:.9rem;padding:.7rem;border-radius:8px;
      background:${hexLight(color)};border-right:3px solid ${color}">
      <div style="font-size:12.5px;font-weight:700;font-family:sans-serif;color:#111">
        ${e.name || ''}
        ${e.tech ? `<span style="font-weight:500;color:${color};font-size:10px;margin-right:6px">${e.tech}</span>` : ''}
      </div>
      ${e.desc ? `<div style="font-size:11px;color:#666;line-height:1.7;margin-top:4px;font-family:sans-serif">${e.desc}</div>` : ''}
      ${e.files.length ? `<div style="display:flex;flex-wrap:wrap;gap:3px;margin-top:5px">
        ${e.files.map(f => `<span style="font-size:9px;padding:1px 8px;border-radius:10px;
          background:#fff;color:${color};font-family:sans-serif;font-weight:600;border:1px solid ${hexRgba(color,0.2)}">📎 ${f.name}</span>`).join('')}
      </div>` : ''}
    </div>`).join('');
  return `${secTitle('المشاريع')}<div>${items}</div>`;
}

/* Education section */
function buildEduSection() {
  const eddeg = v('f-eddeg'), edsc = v('f-edsc'), edyr = v('f-edyr');
  if (!eddeg && !edsc) return '';
  return `${secTitle('التعليم')}
    <div style="display:flex;justify-content:space-between;align-items:center;
      padding:.6rem .8rem;border-radius:8px;background:${hexLight(color)}">
      <div>
        <div style="font-size:12.5px;font-weight:700;font-family:sans-serif;color:#111">${eddeg || ''}</div>
        ${edsc ? `<div style="font-size:11px;color:#666;font-family:sans-serif;margin-top:2px">${edsc}</div>` : ''}
      </div>
      ${edyr ? `<span style="font-size:9.5px;color:${color};font-weight:700;font-family:sans-serif;
        background:#fff;padding:2px 10px;border-radius:20px;border:1px solid ${hexRgba(color,0.25)};
        white-space:nowrap">${edyr}</span>` : ''}
    </div>`;
}

/* Skills section */
function buildSkillsSection(skills) {
  const skillsHtml = skills.length
    ? skills.map(s => `<span style="font-size:10.5px;padding:4px 12px;border-radius:20px;
        background:${hexLight(color)};color:${color};font-family:sans-serif;font-weight:700;
        display:inline-block;margin:3px 3px 0 0;border:1px solid ${hexRgba(color,0.2)}">${s}</span>`).join('')
    : `<span style="color:#ccc;font-style:italic;font-size:11.5px;font-family:sans-serif">أضف مهاراتك...</span>`;
  return `${secTitle('المهارات')}<div style="padding-bottom:.3rem">${skillsHtml}</div>`;
}


/* ================================
   RENDER THEMES (8 themes)
   ================================ */

/* ── 1. CLASSIC ── */
function renderClassic(nameEl, titleEl, contactsHtml, bodyHtml) {
  const photo = buildPhotoEl(68, hexRgba(color, 0.25));
  return `
    <div style="background:${color};color:#fff;padding:2rem 2rem 1.6rem;text-align:center;position:relative;overflow:hidden">
      <div style="position:absolute;inset:0;background:linear-gradient(135deg,rgba(0,0,0,0.15) 0%,transparent 60%)"></div>
      <div style="position:absolute;top:-30px;right:-30px;width:120px;height:120px;border-radius:50%;
        background:rgba(255,255,255,0.05)"></div>
      <div style="position:relative">
        <div style="display:flex;justify-content:center;margin-bottom:.8rem">${photo}</div>
        ${nameEl}${titleEl}${contactsHtml}
      </div>
    </div>
    <div style="padding:1.2rem 2rem 2rem;background:#fff">${bodyHtml}</div>`;
}

/* ── 2. MODERN ── */
function renderModern(nameEl, titleEl, contactsHtml, bodyHtml) {
  const photo = buildPhotoEl(66, color);
  return `
    <div style="background:#f8f9fc;padding:1.6rem 2rem;display:flex;align-items:center;gap:1.2rem;
      border-bottom:3px solid ${color};position:relative">
      <div style="position:absolute;bottom:0;left:0;right:0;height:3px;
        background:linear-gradient(90deg,${color},${hexRgba(color,0.3)})"></div>
      ${photo}
      <div style="flex:1">${nameEl}${titleEl}${contactsHtml}</div>
    </div>
    <div style="padding:1.2rem 2rem 2rem;background:#fff">${bodyHtml}</div>`;
}

/* ── 3. SIDEBAR ── */
function renderSidebar(nameEl, titleEl, bio, skills) {
  const photo = buildPhotoEl(72, 'rgba(255,255,255,0.18)');
  const sideContacts = [v('f-email'), v('f-phone'), v('f-loc'), v('f-li'), v('f-gh'), v('f-web')]
    .filter(Boolean)
    .map(c => `<div style="font-size:9.5px;opacity:.82;margin-bottom:6px;font-family:sans-serif;
      word-break:break-all;display:flex;align-items:flex-start;gap:5px">
      <span style="opacity:.6;margin-top:1px;flex-shrink:0">›</span>${c}</div>`).join('');
  const sideSkills = skills.map(s => `
    <span style="display:inline-block;font-size:9px;padding:3px 10px;margin:2px 2px 0 0;
      border-radius:12px;background:rgba(255,255,255,0.15);color:rgba(255,255,255,0.92);
      font-family:sans-serif;font-weight:700">${s}</span>`).join('');
  const font = v('f-font') || 'Georgia,serif';

  const leftCol = `
    <div style="background:${color};color:#fff;padding:1.8rem 1.2rem 2rem;min-height:700px;position:relative;overflow:hidden">
      <div style="position:absolute;top:-40px;right:-40px;width:130px;height:130px;border-radius:50%;
        background:rgba(255,255,255,0.06)"></div>
      <div style="position:absolute;bottom:-30px;left:-30px;width:100px;height:100px;border-radius:50%;
        background:rgba(0,0,0,0.1)"></div>
      <div style="position:relative">
        <div style="text-align:center;margin-bottom:1rem">${photo}</div>
        <div style="font-size:16px;font-weight:800;font-family:${font};text-align:center;
          margin-bottom:4px;line-height:1.2">
          ${v('f-name') || '<span style="opacity:.4">اسمك</span>'}
        </div>
        ${v('f-title') ? `<div style="font-size:9.5px;opacity:.75;text-align:center;font-family:sans-serif;
          margin-bottom:1rem;line-height:1.5;padding:0 .5rem">${v('f-title')}</div>` : ''}
        ${sideContacts ? `
          <div style="font-size:7.5px;letter-spacing:.14em;text-transform:uppercase;font-weight:800;
            opacity:.55;border-bottom:1px solid rgba(255,255,255,.18);padding-bottom:5px;
            margin:1rem 0 .5rem;font-family:sans-serif">التواصل</div>
          ${sideContacts}` : ''}
        ${skills.length ? `
          <div style="font-size:7.5px;letter-spacing:.14em;text-transform:uppercase;font-weight:800;
            opacity:.55;border-bottom:1px solid rgba(255,255,255,.18);padding-bottom:5px;
            margin:1rem 0 .5rem;font-family:sans-serif">المهارات</div>
          <div>${sideSkills}</div>` : ''}
      </div>
    </div>`;

  const rightCol = `
    <div style="padding:1.5rem 1.6rem 2rem;background:#fff;color:#1a1a1a">
      ${bio ? `${secTitle('عن نفسي')}<p style="font-size:11.5px;line-height:1.9;color:#555;
        font-family:sans-serif;margin-bottom:.5rem">${bio}</p>` : ''}
      ${buildExpsSection()}
      ${buildProjsSection()}
      ${buildEduSection()}
    </div>`;

  return `<div style="display:grid;grid-template-columns:36% 1fr;min-height:700px">${leftCol}${rightCol}</div>`;
}

/* ── 4. MINIMAL ── */
function renderMinimal(nameEl, titleEl, contactsHtml, bodyHtml) {
  const photo = buildPhotoEl(60, color);
  return `
    <div style="padding:2rem 2.2rem 1.2rem;background:#fff;border-bottom:3px solid ${color}">
      <div style="display:flex;align-items:center;gap:1.2rem">
        ${photo}
        <div><div style="font-size:8px;font-weight:800;letter-spacing:.18em;text-transform:uppercase;
          color:${color};font-family:sans-serif;margin-bottom:4px">${v('f-title') || ''}</div>
          ${nameEl}${contactsHtml}
        </div>
      </div>
    </div>
    <div style="padding:1.2rem 2.2rem 2rem;background:#fff">${bodyHtml}</div>`;
}

/* ── 5. BOLD ── */
function renderBold(nameEl, titleEl, contactsHtml, bodyHtml) {
  const photo = buildPhotoEl(70, color);
  const font = v('f-font') || 'Georgia,serif';
  const name = v('f-name');
  return `
    <div style="background:#131313;color:#fff;padding:2rem 2.2rem 1.6rem;position:relative;overflow:hidden">
      <div style="position:absolute;inset:0;background:linear-gradient(135deg,
        ${hexRgba(color,0.14)} 0%, transparent 55%)"></div>
      <div style="position:absolute;bottom:-60px;right:-60px;width:200px;height:200px;border-radius:50%;
        background:${hexRgba(color,0.06)}"></div>
      <div style="display:flex;align-items:center;gap:1.4rem;position:relative">
        ${photo}
        <div>
          <div style="font-size:26px;font-weight:800;font-family:${font};color:${color};
            line-height:1.1;letter-spacing:-.02em">
            ${name || '<span style="opacity:.3">اسمك</span>'}
          </div>
          ${v('f-title') ? `<div style="font-size:11.5px;color:rgba(255,255,255,.58);
            font-family:sans-serif;margin-top:5px;font-weight:500">${v('f-title')}</div>` : ''}
          ${contactsHtml}
        </div>
      </div>
    </div>
    <div style="background:#fff;padding:1.2rem 2.2rem 2rem;color:#1a1a1a">${bodyHtml}</div>`;
}

/* ── 6. ELEGANT ── */
/* استبدل السطر القديم بهذا الكود المشفر بالكامل لضمان عمل الـ PDF */
function renderElegant(nameEl, titleEl, contactsHtml, bodyHtml) {
  const photo = buildPhotoEl(72, hexRgba(color, 0.2));
  const font = v('f-font') || 'Georgia,serif';
  const name = v('f-name');
  return `
    <div style="background:linear-gradient(135deg,#1a0a2e 0%,${color} 100%);
      color:#fff;padding:2rem 2.5rem;position:relative;overflow:hidden">
      <div style="position:absolute;inset:0;background:url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2240%22%20height%3D%2240%22%3E%3Ccircle%20cx%3D%2220%22%20cy%3D%2220%22%20r%3D%221%22%20fill%3D%22rgba(255%252C255%252C255%252C0.05)%22%2F%3E%3C%2Fsvg%3E') repeat"></div>
      <div style="display:flex;align-items:center;gap:1.5rem;position:relative">
        <div style="text-align:center">
          ${photo}
        </div>
        <div style="flex:1">
          <div style="font-size:8px;letter-spacing:.3em;text-transform:uppercase;opacity:.6;
            font-family:sans-serif;margin-bottom:6px">${v('f-title') || ''}</div>
          <div style="font-size:24px;font-weight:800;font-family:${font};line-height:1.15;
            margin-bottom:6px">${name || '<span style="opacity:.35">اسمك</span>'}</div>
          ${contactsHtml}
        </div>
      </div>
    </div>
    <div style="background:#fafafa;padding:1.2rem 2.5rem 2rem">${bodyHtml}</div>`;
}

/* ── 7. CORPORATE ── */
function renderCorporate(nameEl, titleEl, contactsHtml, bodyHtml) {
  const photo = buildPhotoEl(64, '#fff');
  const font = v('f-font') || 'Georgia,serif';
  return `
    <div>
      <div style="background:${color};height:8px"></div>
      <div style="background:#1a3a5c;padding:1.5rem 2rem;display:flex;align-items:center;gap:1.2rem">
        ${photo}
        <div>
          <div style="font-size:22px;font-weight:800;font-family:${font};color:#fff;line-height:1.2">
            ${v('f-name') || '<span style="opacity:.3">اسمك</span>'}
          </div>
          ${v('f-title') ? `<div style="font-size:11px;color:rgba(255,255,255,.65);
            font-family:sans-serif;margin-top:3px">${v('f-title')}</div>` : ''}
        </div>
      </div>
      <div style="background:#f0f4f8;padding:.6rem 2rem;display:flex;flex-wrap:wrap;gap:12px;
        border-bottom:2px solid ${color}">
        ${[v('f-email'),v('f-phone'),v('f-loc'),v('f-li'),v('f-gh')]
          .filter(Boolean)
          .map(c => `<span style="font-size:10px;color:#555;font-family:sans-serif">${c}</span>`)
          .join('<span style="color:#ccc">|</span>')}
      </div>
      <div style="padding:1.2rem 2rem 2rem;background:#fff">${bodyHtml}</div>
    </div>`;
}

/* ── 8. CREATIVE ── */
function renderCreative(nameEl, titleEl, contactsHtml, bodyHtml) {
  const photo = buildPhotoEl(76, hexRgba(color, 0.15));
  const font = v('f-font') || 'Georgia,serif';
  const name = v('f-name');
  return `
    <div style="position:relative;overflow:hidden">
      <div style="position:absolute;top:0;left:0;width:50%;height:100%;
        background:linear-gradient(180deg,${hexRgba(color,0.06)} 0%,transparent 100%);
        pointer-events:none"></div>
      <div style="padding:2rem 2.5rem 1.5rem;background:#fff;display:flex;gap:1.5rem;align-items:flex-start">
        <div>
          ${photo}
          <div style="margin-top:.8rem;display:flex;flex-direction:column;gap:3px">
            ${[v('f-email'),v('f-phone'),v('f-loc')].filter(Boolean)
              .map(c=>`<div style="font-size:9px;color:#888;font-family:sans-serif">${c}</div>`).join('')}
          </div>
        </div>
        <div style="flex:1;padding-top:.3rem">
          <div style="display:inline-block;background:${color};color:#fff;font-size:8px;font-weight:800;
            letter-spacing:.2em;text-transform:uppercase;padding:3px 10px;border-radius:20px;
            font-family:sans-serif;margin-bottom:.7rem">${v('f-title') || 'المسمى الوظيفي'}</div>
          <div style="font-size:26px;font-weight:800;font-family:${font};color:#111;line-height:1.1;
            letter-spacing:-.02em;margin-bottom:.5rem">
            ${name || '<span style="color:#ccc">اسمك هنا</span>'}
          </div>
          ${v('f-li')||v('f-gh')||v('f-web') ? `<div style="display:flex;gap:8px;flex-wrap:wrap">
            ${[v('f-li'),v('f-gh'),v('f-web')].filter(Boolean)
              .map(c=>`<span style="font-size:9.5px;color:${color};font-family:sans-serif;
                text-decoration:underline">${c}</span>`).join('')}
          </div>` : ''}
        </div>
      </div>
      <div style="height:3px;background:linear-gradient(90deg,${color},${hexRgba(color,0.2)})"></div>
      <div style="padding:1.2rem 2.5rem 2rem;background:#fff">${bodyHtml}</div>
    </div>`;
}


/* ================================
   MAIN RENDER
   ================================ */
let renderTimer = null;

function render() {
  clearTimeout(renderTimer);
  renderTimer = setTimeout(_doRender, 30);
}

function _doRender() {
  const name   = v('f-name');
  const title  = v('f-title');
  const bio    = v('f-bio');
  const skills = v('f-skills').split(',').map(s => s.trim()).filter(Boolean);
  const font   = v('f-font') || 'Georgia,serif';

  const contacts = [v('f-email'), v('f-phone'), v('f-loc'), v('f-li'), v('f-gh'), v('f-web')];

  const nameEl = `<div style="font-size:22px;font-weight:800;line-height:1.2;
    font-family:${font};letter-spacing:-.01em">
    ${name || '<span style="color:rgba(255,255,255,0.3);font-style:italic;font-weight:400;font-size:17px">اسمك هنا</span>'}
  </div>`;

  const titleEl = title
    ? `<div style="font-size:11.5px;margin-top:4px;font-family:sans-serif;font-weight:500;
        color:${theme === 'classic' || theme === 'bold' ? 'rgba(255,255,255,0.7)' : hexRgba(color,0.85)}">${title}</div>`
    : '';

  const bodyHtml = buildBioSection(bio)
    + buildExpsSection()
    + buildProjsSection()
    + buildEduSection()
    + buildSkillsSection(skills);

  const ri = document.getElementById('resume-inner');
  ri.classList.add('updating');

  let html = '';
  if      (theme === 'classic')   { html = renderClassic(nameEl, titleEl, buildContacts(contacts, true), bodyHtml); }
  else if (theme === 'modern')    { html = renderModern(nameEl, titleEl, buildContacts(contacts, false), bodyHtml); }
  else if (theme === 'sidebar')   { html = renderSidebar(nameEl, titleEl, bio, skills); }
  else if (theme === 'minimal')   { html = renderMinimal(nameEl, titleEl, buildContacts(contacts, false), bodyHtml); }
  else if (theme === 'bold')      { html = renderBold(nameEl, titleEl, buildContacts(contacts, false), bodyHtml); }
  else if (theme === 'elegant')   { html = renderElegant(nameEl, titleEl, buildContacts(contacts, true), bodyHtml); }
  else if (theme === 'corporate') { html = renderCorporate(nameEl, titleEl, buildContacts(contacts, false), bodyHtml); }
  else if (theme === 'creative')  { html = renderCreative(nameEl, titleEl, buildContacts(contacts, false), bodyHtml); }

  requestAnimationFrame(() => {
    ri.innerHTML = html;
    ri.classList.remove('updating');
  });

  updateProgress();
  saveData();
}


/* ================================
   EXPORT TO PDF
   ================================ */
async function exportPDF() {
  const btn = document.getElementById('exp-btn');
  btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" style="animation:spin .8s linear infinite"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg> جاري التحميل...`;
  btn.disabled = true;

  try {
    const el = document.getElementById('resume-inner');
    const canvas = await html2canvas(el, { scale: 2.5, useCORS: true, backgroundColor: '#ffffff' });
    const imgData = canvas.toDataURL('image/png');

    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pW = pdf.internal.pageSize.getWidth();
    const pH = pdf.internal.pageSize.getHeight();
    const ratio = pW / canvas.width;
    const iH = canvas.height * ratio;

    if (iH <= pH) {
      pdf.addImage(imgData, 'PNG', 0, 0, pW, iH);
    } else {
      let y = 0;
      while (y < canvas.height) {
        const sliceH = Math.min(pH / ratio, canvas.height - y);
        const sc = document.createElement('canvas');
        sc.width = canvas.width; sc.height = sliceH;
        sc.getContext('2d').drawImage(canvas, 0, y, canvas.width, sliceH, 0, 0, canvas.width, sliceH);
        if (y > 0) pdf.addPage();
        pdf.addImage(sc.toDataURL('image/png'), 'PNG', 0, 0, pW, sliceH * ratio);
        y += sliceH;
      }
    }

    const filename = (v('f-name') || 'resume').replace(/\s+/g, '-');
    pdf.save(`${filename}-cv.pdf`);
    showToast('تم تحميل الـ PDF بنجاح ✓');

  } catch (e) {
    console.error('PDF error:', e);
    alert('حدث خطأ أثناء التصدير، حاول مرة أخرى.');
  }

  btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg> تحميل PDF`;
  btn.disabled = false;
}

/* Spin animation for loading */
const style = document.createElement('style');
style.textContent = '@keyframes spin { to { transform: rotate(360deg); } }';
document.head.appendChild(style);


/* ================================
   INIT
   ================================ */
loadData();
render();
