/* ============================================================
   성경말씀노트 — Sermon Journal PWA
   Vanilla JS · localStorage + IndexedDB · no build step
   ============================================================ */
(function () {
  'use strict';

  /* ------------------------------------------------------------
     Constants
  ------------------------------------------------------------ */
  const K = {
    notes: 'bmn.notes.v1',
    hymns: 'bmn.hymns.v1',
    readings: 'bmn.readings.v1',
    prefs: 'bmn.prefs.v1'
  };
  const SERVICES = ['주일 1부', '주일 2부', '주일 오후', '주일예배', '새벽예배', '수요예배', '목요예배', '금요예배', '토요예배', '성탄예배', '새해예배', '특별예배', '기타'];
  const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
  const VERSE_SIZES = [17, 19, 21, 23, 26];
  const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
  // 찬송가(새찬송가 645장) · 교독문(표준 1~137 + 보조 901·902) 번호 범위
  const HYMN_MAX = 645;
  const READING_MAX = 902;
  const SCAN_PREVIEW_MAX = 900;
  const TESSERACT_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';

  // 66 books — Korean names, abbreviations and common aliases (개역한글 order)
  const BOOK_META = [
    { id: 'gen', abbr: '창', name: '창세기', aliases: ['창', '창세', '창세기'] },
    { id: 'exo', abbr: '출', name: '출애굽기', aliases: ['출', '출애굽', '출애굽기'] },
    { id: 'lev', abbr: '레', name: '레위기', aliases: ['레', '레위', '레위기'] },
    { id: 'num', abbr: '민', name: '민수기', aliases: ['민', '민수', '민수기'] },
    { id: 'deu', abbr: '신', name: '신명기', aliases: ['신', '신명', '신명기'] },
    { id: 'jos', abbr: '수', name: '여호수아', aliases: ['수', '여호수아'] },
    { id: 'jdg', abbr: '삿', name: '사사기', aliases: ['삿', '사사', '사사기'] },
    { id: 'rut', abbr: '룻', name: '룻기', aliases: ['룻', '룻기'] },
    { id: '1sa', abbr: '삼상', name: '사무엘상', aliases: ['삼상', '사무엘상'] },
    { id: '2sa', abbr: '삼하', name: '사무엘하', aliases: ['삼하', '사무엘하'] },
    { id: '1ki', abbr: '왕상', name: '열왕기상', aliases: ['왕상', '열왕기상'] },
    { id: '2ki', abbr: '왕하', name: '열왕기하', aliases: ['왕하', '열왕기하'] },
    { id: '1ch', abbr: '대상', name: '역대상', aliases: ['대상', '역대상'] },
    { id: '2ch', abbr: '대하', name: '역대하', aliases: ['대하', '역대하'] },
    { id: 'ezr', abbr: '스', name: '에스라', aliases: ['스', '에스라'] },
    { id: 'neh', abbr: '느', name: '느헤미야', aliases: ['느', '느헤미야'] },
    { id: 'est', abbr: '에', name: '에스더', aliases: ['에', '에스더'] },
    { id: 'job', abbr: '욥', name: '욥기', aliases: ['욥', '욥기'] },
    { id: 'psa', abbr: '시', name: '시편', aliases: ['시', '시편'] },
    { id: 'pro', abbr: '잠', name: '잠언', aliases: ['잠', '잠언'] },
    { id: 'ecc', abbr: '전', name: '전도서', aliases: ['전', '전도', '전도서'] },
    { id: 'sng', abbr: '아', name: '아가', aliases: ['아', '아가', '아가서'] },
    { id: 'isa', abbr: '사', name: '이사야', aliases: ['사', '이사야'] },
    { id: 'jer', abbr: '렘', name: '예레미야', aliases: ['렘', '예레미야'] },
    { id: 'lam', abbr: '애', name: '예레미야애가', aliases: ['애', '애가', '예레미야애가'] },
    { id: 'ezk', abbr: '겔', name: '에스겔', aliases: ['겔', '에스겔'] },
    { id: 'dan', abbr: '단', name: '다니엘', aliases: ['단', '다니엘'] },
    { id: 'hos', abbr: '호', name: '호세아', aliases: ['호', '호세아'] },
    { id: 'jol', abbr: '욜', name: '요엘', aliases: ['욜', '요엘'] },
    { id: 'amo', abbr: '암', name: '아모스', aliases: ['암', '아모스'] },
    { id: 'oba', abbr: '옵', name: '오바댜', aliases: ['옵', '오바댜'] },
    { id: 'jon', abbr: '욘', name: '요나', aliases: ['욘', '요나'] },
    { id: 'mic', abbr: '미', name: '미가', aliases: ['미', '미가'] },
    { id: 'nam', abbr: '나', name: '나훔', aliases: ['나', '나훔'] },
    { id: 'hab', abbr: '합', name: '하박국', aliases: ['합', '하박국'] },
    { id: 'zep', abbr: '습', name: '스바냐', aliases: ['습', '스바냐'] },
    { id: 'hag', abbr: '학', name: '학개', aliases: ['학', '학개'] },
    { id: 'zec', abbr: '슥', name: '스가랴', aliases: ['슥', '스가랴'] },
    { id: 'mal', abbr: '말', name: '말라기', aliases: ['말', '말라기'] },
    { id: 'mat', abbr: '마', name: '마태복음', aliases: ['마', '마태', '마태복음'] },
    { id: 'mrk', abbr: '막', name: '마가복음', aliases: ['막', '마가', '마가복음'] },
    { id: 'luk', abbr: '눅', name: '누가복음', aliases: ['눅', '누가', '누가복음'] },
    { id: 'jhn', abbr: '요', name: '요한복음', aliases: ['요', '요한', '요한복음'] },
    { id: 'act', abbr: '행', name: '사도행전', aliases: ['행', '사도행전'] },
    { id: 'rom', abbr: '롬', name: '로마서', aliases: ['롬', '로마', '로마서'] },
    { id: '1co', abbr: '고전', name: '고린도전서', aliases: ['고전', '고린도전서'] },
    { id: '2co', abbr: '고후', name: '고린도후서', aliases: ['고후', '고린도후서'] },
    { id: 'gal', abbr: '갈', name: '갈라디아서', aliases: ['갈', '갈라디아', '갈라디아서'] },
    { id: 'eph', abbr: '엡', name: '에베소서', aliases: ['엡', '에베소', '에베소서'] },
    { id: 'php', abbr: '빌', name: '빌립보서', aliases: ['빌', '빌립보', '빌립보서'] },
    { id: 'col', abbr: '골', name: '골로새서', aliases: ['골', '골로새', '골로새서'] },
    { id: '1th', abbr: '살전', name: '데살로니가전서', aliases: ['살전', '데살로니가전서'] },
    { id: '2th', abbr: '살후', name: '데살로니가후서', aliases: ['살후', '데살로니가후서'] },
    { id: '1ti', abbr: '딤전', name: '디모데전서', aliases: ['딤전', '디모데전서'] },
    { id: '2ti', abbr: '딤후', name: '디모데후서', aliases: ['딤후', '디모데후서'] },
    { id: 'tit', abbr: '딛', name: '디도서', aliases: ['딛', '디도', '디도서'] },
    { id: 'phm', abbr: '몬', name: '빌레몬서', aliases: ['몬', '빌레몬', '빌레몬서'] },
    { id: 'heb', abbr: '히', name: '히브리서', aliases: ['히', '히브리', '히브리서'] },
    { id: 'jas', abbr: '약', name: '야고보서', aliases: ['약', '야고보', '야고보서'] },
    { id: '1pe', abbr: '벧전', name: '베드로전서', aliases: ['벧전', '베드로전서'] },
    { id: '2pe', abbr: '벧후', name: '베드로후서', aliases: ['벧후', '베드로후서'] },
    { id: '1jn', abbr: '요일', name: '요한일서', aliases: ['요일', '요한일서', '요한1서'] },
    { id: '2jn', abbr: '요이', name: '요한2서', aliases: ['요이', '요한이서', '요한2서'] },
    { id: '3jn', abbr: '요삼', name: '요한3서', aliases: ['요삼', '요한삼서', '요한3서'] },
    { id: 'jud', abbr: '유', name: '유다서', aliases: ['유', '유다', '유다서'] },
    { id: 'rev', abbr: '계', name: '요한계시록', aliases: ['계', '계시', '계시록', '요한계시록'] }
  ];

  const ICONS = {
    home: '<path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-6h-6v6H5.5A1.5 1.5 0 0 1 4 19v-8.5Z"/>',
    reload: '<path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v5h-5"/>',
    book: '<path d="M12 6.5C10.2 5.1 7.9 4.5 5 4.5v13c2.9 0 5.2.6 7 2 1.8-1.4 4.1-2 7-2v-13c-2.9 0-5.2.6-7 2Z"/><path d="M12 6.5v13"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4.5 4.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/>',
    trash: '<path d="M4 7h16"/><path d="M9 7V5h6v2"/><path d="M6.5 7l.8 12.5h9.4L17.5 7"/><path d="M10 11v5.5M14 11v5.5"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
    music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 5.2a3.2 3.2 0 0 1 0 5.6"/><path d="M17.5 14.3c2.1.7 3.5 2.9 3.5 5.7"/>',
    arrowRight: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    user: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c.8-3.5 3.7-5.5 7.5-5.5s6.7 2 7.5 5.5"/>',
    download: '<path d="M12 4v11"/><path d="m7.5 10.5 4.5 4.5 4.5-4.5"/><path d="M4 19.5h16"/>',
    upload: '<path d="M12 16V5"/><path d="m7.5 9.5 4.5-4.5 4.5 4.5"/><path d="M4 19.5h16"/>',
    reset: '<path d="M4 4v5h5"/><path d="M5.3 15a8 8 0 1 0 .7-7.5L4 9"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.5v.01"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    camera: '<path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.6l1.2-2h5.4l1.2 2h1.6A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5v-8Z"/><circle cx="12" cy="12.5" r="3.4"/>',
    image: '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="8.8" cy="9.8" r="1.6"/><path d="m4 17 4.7-4.4a1.5 1.5 0 0 1 2 0l3.2 3 1.7-1.5a1.5 1.5 0 0 1 2 0L20 16.5"/>',
    chevronLeft: '<path d="m15 6-6 6 6 6"/>',
    chevronRight: '<path d="m9 6 6 6-6 6"/>',
    rotate: '<path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 3.5V10h-6.5"/>'
  };

  function icon(name, cls) {
    return '<svg class="' + (cls || 'ic') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  }

  /* ------------------------------------------------------------
     Utilities
  ------------------------------------------------------------ */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const pad = n => String(n).padStart(2, '0');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const todayISO = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  // 단일 패널(노트↔말씀 전환)은 좁은 폰 폭(760px 미만)에서만 — iPad(768px 이상)는 항상 좌우 2단
  const isNarrow = () => window.matchMedia('(max-width: 760px)').matches;

  function fmtDateKR(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    if (!m) return iso || '';
    const dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return m[1] + '년 ' + Number(m[2]) + '월 ' + Number(m[3]) + '일 ' + WEEK[dt.getDay()] + '요일';
  }
  function fmtDateShort(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    if (!m) return iso || '날짜 선택';
    return m[1] + '년 ' + Number(m[2]) + '월 ' + Number(m[3]) + '일';
  }

  /* 예배 구분 목록 — 기본 목록 + 예전 노트에 저장된 값(주일낮·주일오후·수요·새벽 등)을 동적으로 덧붙임 */
  function allServiceNames() {
    const extras = [];
    (Array.isArray(state.notes) ? state.notes : []).forEach(n => {
      const s = n && n.service != null ? String(n.service).trim() : '';
      if (s && !SERVICES.includes(s) && !extras.includes(s)) extras.push(s);
    });
    return SERVICES.concat(extras);
  }

  function parseNumList(v) {
    const seen = new Set(); const out = [];
    String(v == null ? '' : v).split(/[^0-9]+/).forEach(s => {
      if (!s) return;
      const n = parseInt(s, 10);
      if (n >= 1 && n <= 999) { const k = String(n); if (!seen.has(k)) { seen.add(k); out.push(k); } }
    });
    return out;
  }

  function loadJSON(key, fallback) {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (e) { return fallback; }
  }
  function saveJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (e) { showToast('저장 공간이 부족해 저장하지 못했어요'); return false; }
  }

  /* IndexedDB — 'kv' (custom Bible JSON) + 'photos' (hymn / responsive reading photos) */
  function idbOpen() {
    return new Promise((resolve, reject) => {
      try {
        const req = indexedDB.open('bmn-db', 2);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
          if (!db.objectStoreNames.contains('photos')) {
            const st = db.createObjectStore('photos', { keyPath: 'id' });
            st.createIndex('kn', ['kind', 'number'], { unique: false });
          }
        };
        req.onerror = () => reject(req.error);
        req.onsuccess = () => resolve(req.result);
      } catch (e) { reject(e); }
    });
  }
  async function idbGet(key) {
    const db = await idbOpen();
    return new Promise((resolve, reject) => {
      try {
        const tx = db.transaction('kv', 'readonly');
        const g = tx.objectStore('kv').get(key);
        g.onsuccess = () => { db.close(); resolve(g.result || null); };
        g.onerror = () => { db.close(); reject(g.error); };
      } catch (e) { db.close(); reject(e); }
    });
  }
  async function idbSet(key, val) {
    const db = await idbOpen();
    return new Promise((resolve, reject) => {
      try {
        const tx = db.transaction('kv', 'readwrite');
        tx.objectStore('kv').put(val, key);
        tx.oncomplete = () => { db.close(); resolve(); };
        tx.onerror = () => { db.close(); reject(tx.error); };
        tx.onabort = () => { db.close(); reject(tx.error); };
      } catch (e) { db.close(); reject(e); }
    });
  }
  async function idbDel(key) {
    const db = await idbOpen();
    return new Promise((resolve, reject) => {
      try {
        const tx = db.transaction('kv', 'readwrite');
        tx.objectStore('kv').delete(key);
        tx.oncomplete = () => { db.close(); resolve(); };
        tx.onerror = () => { db.close(); reject(tx.error); };
      } catch (e) { db.close(); reject(e); }
    });
  }
  async function idbPhotoPut(rec) {
    const db = await idbOpen();
    return new Promise((resolve, reject) => {
      try {
        const tx = db.transaction('photos', 'readwrite');
        tx.objectStore('photos').put(rec);
        tx.oncomplete = () => { db.close(); resolve(); };
        tx.onerror = () => { db.close(); reject(tx.error); };
      } catch (e) { db.close(); reject(e); }
    });
  }
  async function idbPhotoPutMany(recs) {
    if (!recs.length) return;
    const db = await idbOpen();
    return new Promise((resolve, reject) => {
      try {
        const tx = db.transaction('photos', 'readwrite');
        const st = tx.objectStore('photos');
        recs.forEach(r => st.put(r));
        tx.oncomplete = () => { db.close(); resolve(); };
        tx.onerror = () => { db.close(); reject(tx.error); };
        tx.onabort = () => { db.close(); reject(tx.error || new Error('abort')); };
      } catch (e) { db.close(); reject(e); }
    });
  }
  async function idbPhotoDelete(id) {
    const db = await idbOpen();
    return new Promise((resolve, reject) => {
      try {
        const tx = db.transaction('photos', 'readwrite');
        tx.objectStore('photos').delete(id);
        tx.oncomplete = () => { db.close(); resolve(); };
        tx.onerror = () => { db.close(); reject(tx.error); };
      } catch (e) { db.close(); reject(e); }
    });
  }
  async function idbPhotoAll() {
    const db = await idbOpen();
    return new Promise((resolve, reject) => {
      try {
        const tx = db.transaction('photos', 'readonly');
        const g = tx.objectStore('photos').getAll();
        g.onsuccess = () => { db.close(); resolve(g.result || []); };
        g.onerror = () => { db.close(); reject(g.error); };
      } catch (e) { db.close(); reject(e); }
    });
  }

  /* ------------------------------------------------------------
     State
  ------------------------------------------------------------ */
  const DEFAULT_PREFS = { theme: 'system', noteRatio: 0.46, flipped: false, verseSize: 2, homeFilter: '전체', lastNoteId: null, ownerName: '', ownerPrompted: false, photoScan: true, scanMode: 'strong', scanStrength: 60, libView: 'board' };

  const state = {
    notes: loadJSON(K.notes, null),
    hymns: loadJSON(K.hymns, null),
    readings: loadJSON(K.readings, null),
    prefs: Object.assign({}, DEFAULT_PREFS, loadJSON(K.prefs, {}) || {}),
    bible: null,
    bibleSource: 'bundled',
    view: 'home',
    libraryKind: 'hymns',
    currentNoteId: null,
    search: '',
    libVersion: 0,
    bibleVersion: 0,
    aliasMap: new Map(),
    aliasPattern: '',
    pendingConfirm: null,
    modalKind: null,
    lightbox: null,
    photoVersion: 0,
    photos: { hymn: {}, reading: {} },
    modalPhotos: [],
    modalDeletedPhotoIds: [],
    toastTimer: null,
    saveTimer: null,
    pullTimers: { hymns: null, readings: null },
    scan: null,
    scanDrag: null,
    scanPreviewTimer: null,
    scanRunSeq: 0,
    scanActiveRun: 0,
    ocr: { loadP: null, workers: {}, workerP: {}, phase: 'text' },
    libDraft: null,
    ui: {
      tab: 'bible',
      activeRef: null,
      manualRef: null,
      lookupRefs: null,
      prevBodyKeys: new Set(),
      prevScriptureKeys: new Set(),
      editingHymn: null,
      editingReading: null,
      editDraft: null,
      addingHymn: false,
      addingReading: false,
      photoMenu: null,
      photoTarget: null,
      photoView: {},
      pulledHymns: [],
      pulledReadings: [],
      lookupError: '',
      lookupValue: '',
      saveState: 'idle',
      justDetectedKey: null,
      viewerSig: '',
      mobilePane: 'note',
      chipWrap: { detect: false, viewer: false },
      renderedActiveKey: ''
    }
  };

  let els = {};
  function cacheEls() {
    els = {
      app: $('#app'),
      viewHome: $('#viewHome'), viewDash: $('#viewDash'), viewLibrary: $('#viewLibrary'), viewEditor: $('#viewEditor'),
      homeSearch: $('#homeSearch'), searchClear: $('#searchClear'),
      filterPills: $('#filterPills'), noteGrid: $('#noteGrid'), homeEmpty: $('#homeEmpty'),
      libTitle: $('#libTitle'), libSub: $('#libSub'), libNewBtn: $('#libNewBtn'), libGrid: $('#libGrid'),
      ownerChip: $('#ownerChip'), ownerAvatar: $('#ownerAvatar'), ownerChipName: $('#ownerChipName'), ownerChipSub: $('#ownerChipSub'),
      ownerEyebrow: $('#ownerEyebrow'), ownerEyebrowText: $('#ownerEyebrowText'),
      navCountNotes: $('#navCountNotes'), navCountHymns: $('#navCountHymns'), navCountReadings: $('#navCountReadings'),
      crumbTitle: $('#crumbTitle'), saveState: $('#saveState'),
      split: $('#split'), divider: $('#divider'), noteScroll: $('#noteScroll'),
      noteTitle: $('#noteTitle'), noteDate: $('#noteDate'), noteDateDisplay: $('#noteDateDisplay'), noteTime: $('#noteTime'), noteTimeField: $('#noteTimeField'), noteService: $('#noteService'),
      notePreacher: $('#notePreacher'), noteScripture: $('#noteScripture'),
      noteHymns: $('#noteHymns'), noteReadings: $('#noteReadings'), noteBody: $('#noteBody'),
      detectPills: $('#detectPills'), wordCount: $('#wordCount'),
      tabBible: $('#tabBible'), tabHymn: $('#tabHymn'), tabReading: $('#tabReading'),
      hymnBadge: $('#hymnBadge'), readingBadge: $('#readingBadge'),
      btnFlip: $('#btnFlip'), viewerBody: $('#viewerBody'),
      mobNote: $('#mobNote'), mobViewer: $('#mobViewer'),
      modalRoot: $('#modalRoot'), lightboxRoot: $('#lightboxRoot'), toast: $('#toast'),
      photoCameraInput: $('#photoCameraInput'), photoGalleryInput: $('#photoGalleryInput')
    };
  }

  function savePrefs() { saveJSON(K.prefs, state.prefs); }

  /* ------------------------------------------------------------
     Toast
  ------------------------------------------------------------ */
  function showToast(msg) {
    if (!els.toast) return;
    els.toast.innerHTML = icon('check') + '<span>' + esc(msg) + '</span>';
    els.toast.classList.add('show');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => els.toast.classList.remove('show'), 2400);
  }

  /* ------------------------------------------------------------
     Photos — 찬송가 · 교독문 (IndexedDB, compressed client-side)
  ------------------------------------------------------------ */
  function getPhotos(kind, number) {
    const k = kind === 'reading' ? 'reading' : 'hymn';
    return (state.photos && state.photos[k] && state.photos[k][String(number)]) || [];
  }
  function addPhotoToState(rec) {
    const k = rec.kind === 'reading' ? 'reading' : 'hymn';
    const num = String(rec.number);
    if (!state.photos[k][num]) state.photos[k][num] = [];
    if (!state.photos[k][num].some(p => p.id === rec.id)) state.photos[k][num].push(rec);
  }
  function removePhotoFromState(id) {
    ['hymn', 'reading'].forEach(k => {
      Object.keys(state.photos[k]).forEach(n => {
        const list = state.photos[k][n].filter(p => p.id !== id);
        if (list.length) state.photos[k][n] = list; else delete state.photos[k][n];
      });
    });
  }
  async function loadPhotosFromIdb() {
    state.photos = { hymn: {}, reading: {} };
    try {
      const all = await idbPhotoAll();
      all.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
      all.forEach(p => { if (p && p.id && p.dataUrl) addPhotoToState(p); });
    } catch (e) { /* IndexedDB unavailable — photos simply start empty */ }
  }
  function loadImageFile(file) {
    return new Promise((resolve, reject) => {
      let url;
      try { url = URL.createObjectURL(file); } catch (e) { reject(e); return; }
      const img = new Image();
      img.onload = () => { try { URL.revokeObjectURL(url); } catch (e2) {} resolve(img); };
      img.onerror = () => { try { URL.revokeObjectURL(url); } catch (e2) {} reject(new Error('이미지를 읽을 수 없습니다')); };
      img.src = url;
    });
  }
  function loadImageFromDataUrl(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('이미지를 읽을 수 없습니다'));
      img.src = url;
    });
  }
  function drawPhotoCanvas(img, maxSide, rotation) {
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    if (!iw || !ih) throw new Error('이미지 크기를 읽을 수 없습니다');
    const rot = (((rotation || 0) % 360) + 360) % 360;
    const baseW = (rot === 90 || rot === 270) ? ih : iw;
    const baseH = (rot === 90 || rot === 270) ? iw : ih;
    const scale = Math.min(1, maxSide / Math.max(baseW, baseH));
    const cw = Math.max(1, Math.round(baseW * scale)), ch = Math.max(1, Math.round(baseH * scale));
    const canvas = document.createElement('canvas');
    canvas.width = cw; canvas.height = ch;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, cw, ch);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    if (!rot) {
      ctx.drawImage(img, 0, 0, cw, ch);
    } else {
      const sw = iw * scale, sh = ih * scale;
      ctx.save();
      ctx.translate(cw / 2, ch / 2);
      ctx.rotate(rot * Math.PI / 180);
      ctx.drawImage(img, -sw / 2, -sh / 2, sw, sh);
      ctx.restore();
    }
    return canvas;
  }
  /* ------------------------------------------------------------
     스캔 보정 v6 — 문서 스캐너 느낌 (배경 순백 · 잉크 검정)
     1) 큰 블록 90% 분위로 조명(배경) 지도 추정 → 그림자·누런 조명 제거
     2) 작은 블록의 국소 잉크(8%)·종이(92%) 수준으로 대비 정규화
        → 밝고 띄운(저대비) 사진에서도 글씨가 날아가지 않음
     3) 모드(진하게/부드럽게) × 진하기(0~100)로 문턱 조절 + 먼지 제거
  ------------------------------------------------------------ */
  function scanSmoothstep(a, b, x) {
    if (b <= a) return x >= b ? 1 : 0;
    let t = (x - a) / (b - a);
    if (t < 0) t = 0; else if (t > 1) t = 1;
    return t * t * (3 - 2 * t);
  }
  function scanGridPercentile(lum, cw, ch, B, pct) {
    const gw = Math.max(1, Math.ceil(cw / B)), gh = Math.max(1, Math.ceil(ch / B));
    const grid = new Float32Array(gw * gh);
    const hist = new Uint32Array(256);
    for (let gy = 0; gy < gh; gy++) {
      for (let gx = 0; gx < gw; gx++) {
        hist.fill(0);
        const x0 = gx * B, x1 = Math.min(cw, x0 + B), y0 = gy * B, y1 = Math.min(ch, y0 + B);
        let n = 0;
        for (let y = y0; y < y1; y++) { const row = y * cw; for (let x = x0; x < x1; x++) { hist[lum[row + x] | 0]++; n++; } }
        let acc = 0, val = 255; const target = Math.max(1, Math.round(n * pct));
        for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= target) { val = v; break; } }
        grid[gy * gw + gx] = val;
      }
    }
    return { grid: grid, gw: gw, gh: gh };
  }
  function scanBoxSmooth(grid, gw, gh, passes) {
    let src = grid;
    for (let p = 0; p < passes; p++) {
      const dst = new Float32Array(gw * gh);
      for (let gy = 0; gy < gh; gy++) {
        for (let gx = 0; gx < gw; gx++) {
          let s = 0, n = 0;
          for (let dy = -1; dy <= 1; dy++) {
            const yy = gy + dy; if (yy < 0 || yy >= gh) continue;
            for (let dx = -1; dx <= 1; dx++) {
              const xx = gx + dx; if (xx < 0 || xx >= gw) continue;
              s += src[yy * gw + xx]; n++;
            }
          }
          dst[gy * gw + gx] = s / n;
        }
      }
      src = dst;
    }
    return src;
  }
  function scanWiden(grid, gw, gh, wantMin) {
    const dst = new Float32Array(gw * gh);
    for (let y = 0; y < gh; y++) {
      for (let x = 0; x < gw; x++) {
        let m = wantMin ? 1e9 : -1e9;
        for (let dy = -1; dy <= 1; dy++) {
          const yy = y + dy; if (yy < 0 || yy >= gh) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const xx = x + dx; if (xx < 0 || xx >= gw) continue;
            const v = grid[yy * gw + xx];
            if (wantMin ? v < m : v > m) m = v;
          }
        }
        dst[y * gw + x] = m;
      }
    }
    return dst;
  }

  function scanPhotoCanvas(source, opts) {
    opts = opts || {};
    const mode = opts.mode === 'soft' ? 'soft' : 'strong';
    const strength = clamp(typeof opts.strength === 'number' ? opts.strength : (mode === 'soft' ? 55 : 60), 0, 100) / 100;
    const cw = source.width, ch = source.height;
    if (!cw || !ch) return source;
    const canvas = document.createElement('canvas');
    canvas.width = cw; canvas.height = ch;
    const ctx = canvas.getContext('2d');
    let img;
    try {
      ctx.drawImage(source, 0, 0);
      img = ctx.getImageData(0, 0, cw, ch);
    } catch (e) { return source; }
    const d = img.data, total = cw * ch;
    const lum = new Float32Array(total);
    for (let p = 0, i = 0; p < total; p++, i += 4) lum[p] = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;

    const minDim = Math.min(cw, ch);
    // 1) 조명(배경) 지도 — 큰 블록 90% 분위
    const B1 = clamp(Math.round(minDim / 7), 28, 220);
    const big = scanGridPercentile(lum, cw, ch, B1, 0.90);
    const bgGrid = scanBoxSmooth(big.grid, big.gw, big.gh, 2);
    const gw1 = big.gw, gh1 = big.gh;

    // 2) 배경 대비 비율(ratio) → 작은 블록의 잉크/종이 수준
    const ratio = new Float32Array(total);
    for (let y = 0; y < ch; y++) {
      const gy1 = Math.min(gh1 - 1, Math.floor(y / B1));
      const row = y * cw;
      for (let x = 0; x < cw; x++) {
        const gx1 = Math.min(gw1 - 1, Math.floor(x / B1));
        const b = Math.max(24, bgGrid[gy1 * gw1 + gx1]);
        ratio[row + x] = lum[row + x] / b;
      }
    }
    const B2 = clamp(Math.round(minDim / 42), 9, 40);
    const gw2 = Math.max(1, Math.ceil(cw / B2)), gh2 = Math.max(1, Math.ceil(ch / B2));
    const loG = new Float32Array(gw2 * gh2), hiG = new Float32Array(gw2 * gh2);
    const histR = new Uint32Array(256);
    for (let gy = 0; gy < gh2; gy++) {
      for (let gx = 0; gx < gw2; gx++) {
        histR.fill(0);
        const x0 = gx * B2, x1 = Math.min(cw, x0 + B2), y0 = gy * B2, y1 = Math.min(ch, y0 + B2);
        let n = 0;
        for (let y = y0; y < y1; y++) {
          const row = y * cw;
          for (let x = x0; x < x1; x++) {
            const r = ratio[row + x];
            const idx = r <= 0 ? 0 : (r >= 1.25 ? 255 : (r * 204) | 0);
            histR[idx]++; n++;
          }
        }
        if (!n) { loG[gy * gw2 + gx] = 0.5; hiG[gy * gw2 + gx] = 1.0; continue; }
        let acc = 0, lo = 1, hi = 1, lowDone = false;
        const tLo = Math.max(1, Math.round(n * 0.08)), tHi = Math.max(1, Math.round(n * 0.92));
        for (let v = 0; v < 256; v++) {
          acc += histR[v];
          if (!lowDone && acc >= tLo) { lo = v / 204; lowDone = true; }
          if (acc >= tHi) { hi = v / 204; break; }
        }
        loG[gy * gw2 + gx] = lo; hiG[gy * gw2 + gx] = hi;
      }
    }
    const loW = scanWiden(scanBoxSmooth(loG, gw2, gh2, 2), gw2, gh2, true);
    const hiW = scanWiden(scanBoxSmooth(hiG, gw2, gh2, 2), gw2, gh2, false);

    const BLACK = mode === 'strong' ? 10 : 36;
    const WHITE = mode === 'strong' ? 255 : 252;
    const cMin = mode === 'strong' ? 0.13 : 0.075;
    let center, half;
    if (mode === 'strong') { center = 0.20 + 0.30 * strength; half = 0.04 + 0.09 * strength; }
    else { center = 0.12 + 0.30 * strength; half = 0.40 - 0.18 * strength; }
    const cA = center - half, cB = center + half;
    const outV = new Uint8Array(total);
    for (let y = 0; y < ch; y++) {
      const fy = (y + 0.5) / B2 - 0.5; const y0 = Math.floor(fy), ty = fy - y0;
      const ya = clamp(y0, 0, gh2 - 1), yb = clamp(y0 + 1, 0, gh2 - 1);
      const rowa = ya * gw2, rowb = yb * gw2, row = y * cw;
      for (let x = 0; x < cw; x++) {
        const fx = (x + 0.5) / B2 - 0.5; const x0 = Math.floor(fx), tx = fx - x0;
        const xa = clamp(x0, 0, gw2 - 1), xb = clamp(x0 + 1, 0, gw2 - 1);
        const w00 = (1 - tx) * (1 - ty), w10 = tx * (1 - ty), w01 = (1 - tx) * ty, w11 = tx * ty;
        const lo = loW[rowa + xa] * w00 + loW[rowa + xb] * w10 + loW[rowb + xa] * w01 + loW[rowb + xb] * w11;
        const hi = hiW[rowa + xa] * w00 + hiW[rowa + xb] * w10 + hiW[rowb + xa] * w01 + hiW[rowb + xb] * w11;
        const p = row + x, o = p * 4;
        const c = hi - lo;
        let v;
        if (c < cMin) v = 255;
        else {
          const n = (ratio[p] - lo) / c;
          v = (BLACK + (WHITE - BLACK) * scanSmoothstep(cA, cB, n)) | 0;
        }
        outV[p] = v;
        d[o] = v; d[o + 1] = v; d[o + 2] = v; d[o + 3] = 255;
      }
    }
    // 먼지(고립된 점) 제거 · 작은 구멍 메우기 (진하게 모드)
    if (mode === 'strong' && cw > 2 && ch > 2) {
      for (let y = 1; y < ch - 1; y++) {
        const row = y * cw;
        for (let x = 1; x < cw - 1; x++) {
          const p = row + x;
          const dark = outV[p] < 128;
          let cnt = 0;
          for (let dy = -1; dy <= 1; dy++) {
            const r2 = p + dy * cw;
            if (outV[r2 - 1] < 128) cnt++;
            if (dy !== 0 && outV[r2 + 1] < 128) cnt++;
            if (dy !== 0 && outV[r2] < 128) cnt++;
          }
          let nv = outV[p];
          if (dark && cnt <= 1) nv = 255;
          else if (!dark && cnt >= 7) nv = BLACK;
          if (nv !== outV[p]) { const o = p * 4; d[o] = nv; d[o + 1] = nv; d[o + 2] = nv; outV[p] = nv; }
        }
      }
    }
    ctx.putImageData(img, 0, 0);
    return canvas;
  }

  /* 회전(rot: 0/90/180/270) + 자르기(crop: 회전 후 좌표 기준 0~1) → 캔버스 */
  function transformCanvasCrop(img, rot, crop, maxSide) {
    rot = (((rot || 0) % 360) + 360) % 360;
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    const baseW = (rot === 90 || rot === 270) ? ih : iw;
    const baseH = (rot === 90 || rot === 270) ? iw : ih;
    const cr = crop || { x: 0, y: 0, w: 1, h: 1 };
    const sx = cr.x * baseW, sy = cr.y * baseH, sw = Math.max(1, cr.w * baseW), sh = Math.max(1, cr.h * baseH);
    const scale = Math.min(1, (maxSide || 1600) / Math.max(sw, sh));
    const cw = Math.max(1, Math.round(sw * scale)), ch = Math.max(1, Math.round(sh * scale));
    const canvas = document.createElement('canvas');
    canvas.width = cw; canvas.height = ch;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, cw, ch);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    const fullW = baseW * scale, fullH = baseH * scale;
    ctx.save();
    ctx.translate(-sx * scale, -sy * scale);
    if (!rot) {
      ctx.drawImage(img, 0, 0, fullW, fullH);
    } else {
      ctx.translate(fullW / 2, fullH / 2);
      ctx.rotate(rot * Math.PI / 180);
      ctx.drawImage(img, -iw * scale / 2, -ih * scale / 2, iw * scale, ih * scale);
    }
    ctx.restore();
    return canvas;
  }
  function canvasJpegDataUrl(canvas, quality, maxLen) {
    let q = quality;
    let url = canvas.toDataURL('image/jpeg', q);
    while (url.length > maxLen && q > 0.45) { q -= 0.1; url = canvas.toDataURL('image/jpeg', q); }
    return url;
  }
  /* 사진 파일 → 스캔 보정본(dataUrl) + 원본(origDataUrl)을 함께 만든다. 원본 모드면 원본만 저장. */
  function processPhotoFile(file, useScan, rotation, scanOpts) {
    return loadImageFile(file).then(img => {
      const src = drawPhotoCanvas(img, 1600, rotation || 0);
      const scanOn = useScan !== false;
      let dataUrl, origDataUrl = '', origW = 0, origH = 0;
      if (scanOn) {
        dataUrl = canvasJpegDataUrl(scanPhotoCanvas(src, scanOpts), 0.82, 900000);
        const orig = drawPhotoCanvas(img, 1280, rotation || 0);
        origDataUrl = canvasJpegDataUrl(orig, 0.75, 700000);
        origW = orig.width; origH = orig.height;
      } else {
        dataUrl = canvasJpegDataUrl(src, 0.82, 1400000);
      }
      if (!dataUrl || dataUrl.indexOf('data:image') !== 0) throw new Error('사진을 변환하지 못했습니다');
      const bytes = Math.round(dataUrl.length * 0.75) + (origDataUrl ? Math.round(origDataUrl.length * 0.75) : 0);
      return { dataUrl: dataUrl, origDataUrl: origDataUrl, width: src.width, height: src.height, origWidth: origW, origHeight: origH, bytes: bytes };
    });
  }
  /* 사진 보기 모드 — 스캔 보정(기본) / 원본 */
  function photoViewKey(kind, number) { return (kind === 'reading' ? 'reading' : 'hymn') + ':' + String(number); }
  function photoViewMode(kind, number, photos) {
    const v = state.ui.photoView ? state.ui.photoView[photoViewKey(kind, number)] : null;
    if (v === 'scan' || v === 'orig') return v;
    return (photos || []).some(p => p.origDataUrl) ? 'scan' : 'orig';
  }
  function photoSrc(p, view) {
    if (!p) return '';
    return view === 'orig' ? (p.origDataUrl || p.dataUrl) : p.dataUrl;
  }
  function photoCSSScan(p, view) { return view === 'scan' && p && !p.origDataUrl; }
  function photoViewToggleHTML(kind, number, photos, extraCls) {
    if (!photos || !photos.length) return '';
    if (photos.every(p => p.source === 'score')) return '';
    const view = photoViewMode(kind, number, photos);
    const btn = (v, label, title) => '<button type="button" class="' + (view === v ? 'active' : '') + '" data-action="photo-view" data-view="' + v + '" data-kind="' + kind + '" data-number="' + esc(number) + '" aria-pressed="' + (view === v) + '" title="' + title + '">' + label + '</button>';
    return '<div class="photo-view-toggle' + (extraCls ? ' ' + extraCls : '') + '" role="group" aria-label="사진 보정 보기">' +
      btn('scan', '스캔 보정', '스캔 문서처럼 자동 보정한 모습') +
      btn('orig', '원본', '찍은 원본 그대로 보기') +
    '</div>';
  }
  function photoScanOptionHTML() {
    const on = state.prefs.photoScan !== false;
    return '<label class="scan-opt" title="사진을 스캔 문서처럼 자동 보정합니다"><input type="checkbox" data-scan-opt' + (on ? ' checked' : '') + '><span>스캔 보정</span></label>';
  }
  function deletePhotosOf(kind, number) {
    const k = kind === 'reading' ? 'reading' : 'hymn';
    const num = String(number);
    const list = getPhotos(k, num);
    if (!list.length) return 0;
    list.forEach(p => { idbPhotoDelete(p.id).catch(() => {}); });
    delete state.photos[k][num];
    state.photoVersion++;
    return list.length;
  }
  function reassignPhotos(kind, oldNumber, newNumber) {
    const k = kind === 'reading' ? 'reading' : 'hymn';
    const oldNum = String(oldNumber || ''), newNum = String(newNumber || '');
    if (!oldNum || !newNum || oldNum === newNum) return;
    const map = state.photos[k];
    const list = map[oldNum];
    if (!list || !list.length) return;
    map[newNum] = (map[newNum] || []).concat(list);
    delete map[oldNum];
    list.forEach(p => { p.number = newNum; idbPhotoPut(p).catch(() => {}); });
    state.photoVersion++;
  }
  function renderPhotoGrid(kind, number, photos) {
    if (!photos || !photos.length) return '';
    const label = kind === 'hymn' ? '찬송가' : '교독문';
    const view = photoViewMode(kind, number, photos);
    return '<div class="photo-grid' + (photos.length === 1 ? ' single' : '') + '">' + photos.map((p, i) =>
      '<figure class="photo-thumb">' +
        '<button type="button" class="photo-open" data-action="photo-open" data-kind="' + kind + '" data-number="' + esc(number) + '" data-photo="' + esc(p.id) + '" aria-label="' + label + ' ' + esc(number) + ' 사진 ' + (i + 1) + ' 크게 보기">' +
          '<img src="' + photoSrc(p, view) + '"' + (photoCSSScan(p, view) ? ' class="photo-css-scan"' : '') + ' alt="' + label + ' ' + esc(number) + ' 사진 ' + (i + 1) + '" draggable="false">' +
        '</button>' +
        '<button type="button" class="photo-del" data-action="photo-delete-ask" data-kind="' + kind + '" data-number="' + esc(number) + '" data-photo="' + esc(p.id) + '" title="사진 삭제" aria-label="사진 삭제">' + icon('x') + '</button>' +
      '</figure>'
    ).join('') + '</div>';
  }
  function photoChoiceRowHTML(kind, number) {
    return '<div class="photo-add-row">' +
      '<span class="fine">사진을 어떻게 추가할까요?</span>' +
      '<button type="button" class="btn btn-primary btn-sm" data-action="photo-pick" data-mode="camera" data-kind="' + kind + '" data-number="' + esc(number) + '">' + icon('camera') + ' 카메라로 찍기</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-action="photo-pick" data-mode="gallery" data-kind="' + kind + '" data-number="' + esc(number) + '">' + icon('image') + ' 앨범에서 고르기</button>' +
      '<button type="button" class="icon-btn plain sm" data-action="photo-add-cancel" aria-label="닫기" title="닫기">' + icon('x') + '</button>' +
      '<p class="fine photo-scan-hint">' + photoScanOptionHTML() + '<span>사진을 고르면 자르기·스캔·글자 판독 모달이 먼저 열립니다</span></p>' +
    '</div>';
  }
  function photoFootHTML(kind, number, photos) {
    const menuOpen = state.ui.photoMenu && state.ui.photoMenu.kind === kind && String(state.ui.photoMenu.number) === String(number);
    const toggle = photoViewToggleHTML(kind, number, photos);
    if (menuOpen) return (toggle || '') + photoChoiceRowHTML(kind, number);
    return (toggle || '') + '<button type="button" class="btn btn-soft btn-sm" data-action="photo-add-open" data-kind="' + kind + '" data-number="' + esc(number) + '">' + icon('camera') + ' 사진 찍기 / 올리기</button>';
  }
  function photoEditControlsHTML(kind, number) {
    return '<div class="photo-add-controls">' +
      '<button type="button" class="btn btn-soft btn-sm" data-action="photo-pick" data-mode="camera" data-kind="' + kind + '" data-number="' + esc(number) + '">' + icon('camera') + ' 카메라로 찍기</button>' +
      '<button type="button" class="btn btn-soft btn-sm" data-action="photo-pick" data-mode="gallery" data-kind="' + kind + '" data-number="' + esc(number) + '">' + icon('image') + ' 앨범에서 고르기</button>' +
      '<p class="fine photo-scan-hint">' + photoScanOptionHTML() + '<span>사진을 고르면 자르기·스캔·판독 모달이 먼저 열립니다</span></p>' +
    '</div>';
  }

  /* 사진 파일을 고르면 v6부터는 바로 저장하지 않고, 자르기·회전·스캔·판독 모달을 먼저 띄운다 */
  async function handlePhotoFiles(files, target) {
    if (!target || !target.kind) return;
    const imgs = Array.from(files || []).filter(f => f && ((f.type && f.type.indexOf('image/') === 0) || (!f.type && /\.(png|jpe?g|webp|gif|heic|heif|bmp)$/i.test(f.name || ''))));
    if (!imgs.length) { showToast('이미지 파일을 선택해 주세요'); return; }
    if (target.kind !== 'reading' && !target.inModal && !target.lockNumber && imgs.length >= 2 && imgs.every(f => scoreNumberFromName(f.name))) {
      importScoreFiles(imgs); // 305.JPG처럼 번호 이름 파일 여러 장 → 확인 없이 한 번에 저장
      return;
    }
    if (imgs.length > 8) showToast('한 번에 최대 8장까지 추가됩니다');
    const batch = imgs.slice(0, 8);
    const dest = target.inModal ? 'libform' : (target.dest === 'note' || target.dest === 'library' ? target.dest : 'card');
    if (!target.inModal && dest === 'card' && !target.number) return;
    openScanModal({
      kind: target.kind === 'reading' ? 'reading' : 'hymn',
      dest: dest,
      number: target.number ? String(target.number) : '',
      noteId: state.currentNoteId || '',
      file: batch[0],
      queue: batch.slice(1),
      lockNumber: !!target.lockNumber
    });
  }

  function renderLibPhotoList() {
    const box = $('#libPhotoList');
    if (!box) return;
    const photos = state.modalPhotos || [];
    if (!photos.length) { box.innerHTML = '<span class="fine">아직 사진이 없어요. 사진을 찍거나 앨범에서 골라 보세요.</span>'; return; }
    box.innerHTML = '<div class="photo-grid modal-grid">' + photos.map((p, i) =>
      '<figure class="photo-thumb"><img src="' + p.dataUrl + '" alt="첨부한 사진 ' + (i + 1) + '" style="display:block;width:100%;aspect-ratio:3/4;object-fit:cover"><button type="button" class="photo-del" data-action="modal-photo-remove" data-id="' + esc(p.id) + '" title="사진 빼기" aria-label="사진 빼기">' + icon('x') + '</button></figure>'
    ).join('') + '</div>';
  }

  function askDeletePhoto(kind, number, photoId) {
    const photos = getPhotos(kind, number);
    const idx = photos.findIndex(p => p.id === photoId);
    if (idx < 0) return;
    const label = kind === 'hymn' ? '찬송가' : '교독문';
    openConfirm({
      title: '사진을 삭제할까요?',
      message: label + ' ' + number + '에 연결된 사진' + (photos.length > 1 ? ' (' + (idx + 1) + '/' + photos.length + ')' : '') + '을 삭제합니다. 되돌릴 수 없어요.',
      confirmText: '삭제',
      danger: true,
      onConfirm: () => {
        removePhotoFromState(photoId);
        idbPhotoDelete(photoId).catch(() => {});
        state.photoVersion++;
        if (state.lightbox) { state.lightbox = null; if (els.lightboxRoot) els.lightboxRoot.innerHTML = ''; document.documentElement.classList.remove('lightbox-open'); }
        if (state.view === 'editor') renderViewer(true);
        if (state.view === 'library') renderLibrary();
        showToast('사진을 삭제했습니다');
      }
    });
  }

  /* Lightbox (tap to zoom / navigate / close) */
  function openLightbox(kind, number, photoId) {
    const photos = getPhotos(kind, number);
    if (!photos.some(p => p.id === photoId)) return;
    state.lightbox = { kind: kind === 'reading' ? 'reading' : 'hymn', number: String(number), photoId: photoId };
    renderLightbox();
  }
  function closeLightbox() {
    state.lightbox = null;
    if (els.lightboxRoot) els.lightboxRoot.innerHTML = '';
    document.documentElement.classList.remove('lightbox-open');
  }
  function stepLightbox(dir) {
    const lb = state.lightbox;
    if (!lb) return;
    const photos = getPhotos(lb.kind, lb.number);
    if (!photos.length) { closeLightbox(); return; }
    let idx = photos.findIndex(p => p.id === lb.photoId);
    if (idx < 0) idx = 0;
    idx = (idx + dir + photos.length) % photos.length;
    lb.photoId = photos[idx].id;
    renderLightbox();
  }
  function renderLightbox() {
    if (!els.lightboxRoot) return;
    const lb = state.lightbox;
    if (!lb) { els.lightboxRoot.innerHTML = ''; return; }
    const photos = getPhotos(lb.kind, lb.number);
    const idx = photos.findIndex(p => p.id === lb.photoId);
    if (idx < 0) { closeLightbox(); return; }
    const p = photos[idx];
    const label = lb.kind === 'hymn' ? '찬송가' : '교독문';
    const view = photoViewMode(lb.kind, lb.number, photos);
    els.lightboxRoot.innerHTML =
      '<div class="lightbox" role="dialog" aria-modal="true" aria-label="사진 크게 보기">' +
        '<div class="lightbox-bar">' +
          '<div class="lightbox-title">' + label + ' ' + esc(lb.number) + ' <span>· ' + (idx + 1) + ' / ' + photos.length + '</span></div>' +
          '<div class="lightbox-actions">' +
            photoViewToggleHTML(lb.kind, lb.number, photos, 'light') +
            '<button type="button" class="icon-btn light sm" data-action="photo-edit-open" data-kind="' + lb.kind + '" data-number="' + esc(lb.number) + '" data-photo="' + esc(p.id) + '" title="자르기 · 재보정 · 판독" aria-label="사진 자르기·재보정·판독">' + icon('edit') + '</button>' +
            '<button type="button" class="icon-btn light sm" data-action="photo-rotate" data-kind="' + lb.kind + '" data-number="' + esc(lb.number) + '" data-photo="' + esc(p.id) + '" title="90° 회전" aria-label="사진 90도 회전">' + icon('rotate') + '</button>' +
            '<button type="button" class="icon-btn light sm" data-action="photo-delete-ask" data-kind="' + lb.kind + '" data-number="' + esc(lb.number) + '" data-photo="' + esc(p.id) + '" title="이 사진 삭제" aria-label="이 사진 삭제">' + icon('trash') + '</button>' +
            '<button type="button" class="icon-btn light sm" data-action="lightbox-close" title="닫기 (Esc)" aria-label="사진 닫기">' + icon('x') + '</button>' +
          '</div>' +
        '</div>' +
        (photos.length > 1 ? '<button type="button" class="lightbox-nav prev" data-action="lightbox-step" data-dir="-1" aria-label="이전 사진">' + icon('chevronLeft') + '</button>' : '') +
        '<div class="lightbox-stage" id="lightboxStage"><img class="lightbox-img' + (photoCSSScan(p, view) ? ' lightbox-css-scan' : '') + '" id="lightboxImg" src="' + photoSrc(p, view) + '" alt="' + label + ' ' + esc(lb.number) + ' 사진 ' + (idx + 1) + '" draggable="false"></div>' +
        (photos.length > 1 ? '<button type="button" class="lightbox-nav next" data-action="lightbox-step" data-dir="1" aria-label="다음 사진">' + icon('chevronRight') + '</button>' : '') +
        '<div class="lightbox-hint">사진을 탭하면 확대 · ' + (photos.length > 1 ? '← → 로 넘기기 · ' : '') + '연필=자르기·재보정·판독 · 회전 · 스캔/원본 · Esc 닫기</div>' +
      '</div>';
    const img = $('#lightboxImg');
    if (img) {
      img.addEventListener('click', () => {
        if (img.classList.contains('zoomed')) {
          img.classList.remove('zoomed'); img.style.width = ''; img.style.height = '';
        } else {
          const r = img.getBoundingClientRect();
          img.style.width = Math.round(r.width * 2) + 'px';
          img.style.height = 'auto';
          img.classList.add('zoomed');
        }
      });
    }
    document.documentElement.classList.add('lightbox-open');
  }
  async function rotatePhoto(kind, number, photoId) {
    const photos = getPhotos(kind, number);
    const p = photos.find(x => x.id === photoId);
    if (!p) return;
    showToast('사진을 90° 회전하는 중…');
    try {
      const img = await loadImageFromDataUrl(p.origDataUrl || p.dataUrl);
      const src = drawPhotoCanvas(img, 1600, 90);
      const hasOrig = !!p.origDataUrl;
      p.dataUrl = hasOrig ? canvasJpegDataUrl(scanPhotoCanvas(src, { mode: p.scanMode || 'strong', strength: typeof p.scanStrength === 'number' ? p.scanStrength : 60 }), 0.82, 900000) : canvasJpegDataUrl(src, 0.82, 1400000);
      p.width = src.width; p.height = src.height;
      if (hasOrig) {
        const orig = drawPhotoCanvas(img, 1280, 90);
        p.origDataUrl = canvasJpegDataUrl(orig, 0.75, 700000);
        p.origWidth = orig.width; p.origHeight = orig.height;
      }
      p.bytes = Math.round(p.dataUrl.length * 0.75) + (hasOrig ? Math.round(p.origDataUrl.length * 0.75) : 0);
      p.rotated = ((p.rotated || 0) + 90) % 360;
      try { await idbPhotoPut(p); } catch (e) { /* 저장 불가 시 화면만 반영 */ }
      state.photoVersion++;
      if (state.lightbox) renderLightbox();
      if (state.view === 'editor') renderViewer(true);
      if (state.view === 'library') renderLibrary();
      showToast('사진을 90° 회전했습니다');
    } catch (e) { showToast('사진을 회전하지 못했어요'); }
  }

  /* ------------------------------------------------------------
     Scan modal v6 — 자르기 · 회전 · 스캔 스타일 · 글자 판독(OCR)
     OCR: Tesseract.js v5 (CDN, 필요할 때 지연 로드) — 모든 처리는 기기 안에서만
  ------------------------------------------------------------ */
  function scanKindMax(kind) { return kind === 'reading' ? READING_MAX : HYMN_MAX; }
  function scanKindLabel(kind) { return kind === 'reading' ? '교독문' : '찬송가'; }
  function scanKindPk(kind) { return kind === 'reading' ? 'reading' : 'hymn'; }
  function scanListKey(kind) { return kind === 'reading' ? 'readings' : 'hymns'; }
  function scanKindFromLibKind(libKind) { return libKind === 'readings' ? 'reading' : 'hymn'; }
  function scanDefaultApply(sc) {
    // 번호가 이미 정해진 곳(카드 사진 추가·기존 사진 재보정·보관함 폼)의 기본값은 "사진만 저장" — 기존 내용을 건드리지 않음
    if (sc.lockNumber || (sc.dest !== 'note' && sc.dest !== 'library')) return 'photo';
    const numEl = document.getElementById('scanNumber');
    const liveNum = numEl ? (parseNumList(numEl.value)[0] || '') : '';
    const num = liveNum || (sc.number ? String(sc.number) : '');
    if (num) {
      const store = sc.kind === 'hymn' ? state.hymns : state.readings;
      const item = store[num];
      if (item && (item.lyrics || item.text || item.title)) return 'append';
    }
    return 'write';
  }
  function scanModeBtn(mode, label) {
    const on = state.scan && state.scan.mode === mode;
    return '<button type="button" class="' + (on ? 'active' : '') + '" data-action="scan-mode" data-mode="' + mode + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + label + '</button>';
  }
  function scanRotate() {
    const sc = state.scan; if (!sc) return;
    sc.rot = (sc.rot + 90) % 360;
    const c = sc.crop;
    // 시계 방향 90°: (x, y, w, h) → (1 - y - h, x, h, w)
    sc.crop = { x: clamp(1 - (c.y + c.h), 0, 1), y: clamp(c.x, 0, 1), w: c.h, h: c.w };
    buildScanPreview();
    markScanOcrStale('90° 회전했어요. “다시 판독”을 누르면 새 방향으로 글자를 읽습니다.');
  }
  function scanCropReset() {
    const sc = state.scan; if (!sc) return;
    sc.crop = { x: 0, y: 0, w: 1, h: 1 };
    sc.autoCropped = false;
    layoutScanCrop();
    updateScanTip();
    markScanOcrStale('자르기 영역을 사진 전체로 되돌렸어요. “다시 판독”을 누르면 다시 읽습니다.');
  }
  function scanSetMode(mode) {
    const sc = state.scan; if (!sc) return;
    sc.mode = (mode === 'soft' || mode === 'orig') ? mode : 'strong';
    $$('.scan-seg button').forEach(b => {
      const on = b.dataset.mode === sc.mode;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    const sl = $('#scanStrength'); if (sl) sl.disabled = sc.mode === 'orig';
    scheduleScanPreview();
    markScanOcrStale('스캔 스타일을 바꿨어요. “다시 판독”을 누르면 다시 읽습니다.');
  }

  /* ---------- 페이지 자동 자르기 추정 (밝은 종이 영역의 가장 큰 사각형) ---------- */
  function detectPageCrop(img) {
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    if (!iw || !ih) return null;
    const W = 96, H = Math.max(24, Math.round(96 * ih / iw));
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0, W, H);
    let data;
    try { data = ctx.getImageData(0, 0, W, H).data; } catch (e) { return null; }
    const lum = new Float32Array(W * H);
    for (let i = 0, p = 0; p < W * H; p++, i += 4) lum[p] = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
    const sorted = Array.from(lum).sort((a, b) => a - b);
    const P = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.9))] || 200;
    const thr = Math.max(60, P * 0.62);
    const mask = new Uint8Array(W * H);
    for (let p = 0; p < W * H; p++) mask[p] = lum[p] >= thr ? 1 : 0;
    // 3x3 평활화 — 인쇄물/그림자 점을 완화
    const ms = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let s = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) { const yy = y + dy; if (yy < 0 || yy >= H) continue;
        for (let dx = -1; dx <= 1; dx++) { const xx = x + dx; if (xx < 0 || xx >= W) continue; s += mask[yy * W + xx]; n++; } }
      ms[y * W + x] = (s / n) >= 0.5 ? 1 : 0;
    }
    // 열 방향 밝은 비율 → 연속 구간(옆 페이지 등은 분리)
    const colFrac = new Float32Array(W);
    for (let x = 0; x < W; x++) { let s = 0; for (let y = 0; y < H; y++) s += ms[y * W + x]; colFrac[x] = s / H; }
    const runs = [];
    let start = -1;
    for (let x = 0; x <= W; x++) {
      const on = x < W && colFrac[x] >= 0.30;
      if (on && start < 0) start = x;
      if (!on && start >= 0) { runs.push([start, x]); start = -1; }
    }
    // 작은 틈(1칸)만 이어 붙임 — 옆 페이지와의 책상 틈은 분리 유지
    const merged = [];
    runs.forEach(r => {
      const last = merged[merged.length - 1];
      if (last && r[0] - last[1] <= 1) last[1] = r[1];
      else merged.push([r[0], r[1]]);
    });
    let best = null;
    for (let i = 0; i < merged.length; i++) {
      let x0 = merged[i][0], x1 = merged[i][1];
      if (x1 - x0 < W * 0.18) continue;
      let r0 = -1, r1 = -1;
      for (let y = 0; y < H; y++) {
        let s = 0; for (let x = x0; x < x1; x++) s += ms[y * W + x];
        if (s / (x1 - x0) >= 0.35) { if (r0 < 0) r0 = y; r1 = y + 1; }
      }
      if (r0 < 0 || (r1 - r0) < H * 0.18) continue;
      // 행 범위 안에서 다시 열 범위를 다듬기
      let cx0 = x1, cx1 = x0;
      for (let x = x0; x < x1; x++) {
        let s = 0; for (let y = r0; y < r1; y++) s += ms[y * W + x];
        if (s / (r1 - r0) >= 0.35) { if (x < cx0) cx0 = x; if (x + 1 > cx1) cx1 = x + 1; }
      }
      const area = (cx1 - cx0) * (r1 - r0);
      if (!best || area > best.area) best = { x0: cx0, x1: cx1, y0: r0, y1: r1, area: area };
    }
    if (!best) return null;
    let crop = { x: best.x0 / W, y: best.y0 / H, w: (best.x1 - best.x0) / W, h: (best.y1 - best.y0) / H };
    if (crop.w * crop.h < 0.12 || crop.w * crop.h > 0.93) return null;
    const mx = 0.012, my = 0.012;
    crop = { x: clamp(crop.x + mx, 0, 1), y: clamp(crop.y + my, 0, 1), w: Math.max(0.05, crop.w - 2 * mx), h: Math.max(0.05, crop.h - 2 * my) };
    if (crop.x + crop.w > 1) crop.w = 1 - crop.x;
    if (crop.y + crop.h > 1) crop.h = 1 - crop.y;
    return crop;
  }

  /* 사진 소스 선택(카메라/앨범) 초소형 모달 — 노트·보관함의 “사진으로 바로 올리기/자동 등록” */
  function openScanChooser(kind, dest) {
    const isReading = kind === 'reading';
    const label = scanKindLabel(kind);
    state.modalKind = 'scan-chooser';
    state.modalPhotos = [];
    els.modalRoot.innerHTML = '<div class="modal-backdrop"><div class="modal modal-sm scan-chooser" role="dialog" aria-modal="true" aria-label="사진으로 ' + label + ' 올리기">' +
      '<div class="modal-head"><div><div class="eyebrow">Scan · OCR</div><h2 class="modal-title">사진으로 ' + label + ' 바로 올리기</h2></div>' +
      '<button type="button" class="icon-btn plain sm" data-action="modal-close" aria-label="닫기">' + icon('x') + '</button></div>' +
      '<p class="modal-desc" style="margin-bottom:16px">' + label + ' 페이지를 찍거나 앨범에서 고르면 자르기 · 스캔 보정 · 글자 판독을 한 화면에서 할 수 있어요. 번호와 제목을 자동으로 찾아 ' + label + ' 번호를 직접 입력하지 않아도 됩니다.</p>' +
      '<div class="scan-choose-btns">' +
        '<button type="button" class="btn btn-primary" data-action="scan-src-pick" data-mode="camera" data-kind="' + (isReading ? 'reading' : 'hymn') + '" data-dest="' + esc(dest || 'note') + '">' + icon('camera') + ' 카메라로 찍기</button>' +
        '<button type="button" class="btn btn-ghost" data-action="scan-src-pick" data-mode="gallery" data-kind="' + (isReading ? 'reading' : 'hymn') + '" data-dest="' + esc(dest || 'note') + '">' + icon('image') + ' 앨범에서 고르기</button>' +
        (isReading ? '' : '<button type="button" class="btn btn-soft" data-action="lyrics-import">' + icon('upload') + ' 가사 파일로 한꺼번에 넣기</button>') +
      '</div>' +
    '</div></div>';
  }

  function closeScanCleanup() {
    state.scanActiveRun = 0;
    state.ocr.curRun = 0;
    if (state.scanPreviewTimer) { clearTimeout(state.scanPreviewTimer); state.scanPreviewTimer = null; }
    state.scan = null;
    onScanPointerUp();
    state.libDraft = null;
    state.modalPhotos = [];
    state.modalDeletedPhotoIds = [];
  }

  async function openScanModal(opts) {
    opts = opts || {};
    const kind = opts.kind === 'reading' ? 'reading' : 'hymn';
    let dest = ['note', 'library', 'libform', 'photo', 'card'].indexOf(opts.dest) >= 0 ? opts.dest : 'card';
    const pk = scanKindPk(kind);
    state.scanRunSeq++;
    const runId = state.scanRunSeq;
    state.scanActiveRun = runId;
    const sc = {
      kind: kind, dest: dest, number: opts.number ? String(opts.number) : '',
      noteId: opts.noteId || state.currentNoteId || '',
      existingPhotoId: opts.existingPhotoId || null,
      queue: Array.isArray(opts.queue) ? opts.queue.slice() : [],
      img: null, rot: 0, crop: { x: 0, y: 0, w: 1, h: 1 },
      mode: 'strong', strength: 60,
      ocr: { status: 'loading', msg: '', progress: 0, runId: runId },
      autoNumber: '', autoTitle: '', autoText: '',
      edited: { number: false, title: false, text: false },
      applyAuto: true, ocrStale: false, saving: false,
      lockNumber: !!opts.lockNumber && !!opts.number
    };
    if (opts.existingPhotoId) {
      const p = getPhotos(pk, sc.number).find(x => x.id === opts.existingPhotoId);
      if (p) {
        sc.mode = (p.scanMode === 'soft' || p.scanMode === 'orig' || p.scanMode === 'strong') ? p.scanMode : (p.origDataUrl ? 'strong' : 'orig');
        sc.strength = typeof p.scanStrength === 'number' ? p.scanStrength : 60;
      }
    } else {
      sc.mode = (state.prefs.scanMode === 'soft' || state.prefs.scanMode === 'orig' || state.prefs.scanMode === 'strong') ? state.prefs.scanMode : 'strong';
      sc.strength = typeof state.prefs.scanStrength === 'number' ? state.prefs.scanStrength : 60;
    }
    state.modalKind = 'scan';
    state.scan = sc;
    state.scanDrag = null;
    els.modalRoot.innerHTML = '<div class="modal-backdrop"><div class="modal modal-sm" role="dialog" aria-modal="true" aria-label="사진 준비 중">' +
      '<div class="scan-loading"><span class="ocr-spin" aria-hidden="true"></span><span>사진을 준비하고 있어요…</span></div></div></div>';
    try {
      if (opts.file) sc.img = await loadImageFile(opts.file);
      else if (opts.existingPhotoId) {
        const p = getPhotos(pk, sc.number).find(x => x.id === opts.existingPhotoId);
        if (!p) throw new Error('사진을 찾을 수 없어요');
        sc.img = await loadImageFromDataUrl(p.origDataUrl || p.dataUrl);
      } else if (opts.img) sc.img = opts.img;
      else throw new Error('사진이 없습니다');
    } catch (e) {
      if (state.scan === sc) closeModal();
      showToast('사진을 불러오지 못했어요');
      if (dest === 'libform' && state.libDraft) restoreLibDraftAfterScanCancel();
      return;
    }
    if (state.scan !== sc) return; // 그사이 닫혔음
    // 페이지 부분 자동 자르기 (옆 페이지·책상이 크게 들어온 경우)
    if (dest !== 'photo') {
      try { const auto = detectPageCrop(sc.img); if (auto) { sc.crop = auto; sc.autoCropped = true; } } catch (e) { /* 자동 자르기 실패 시 전체 유지 */ }
    }
    renderScanModal();
    buildScanPreview();
    updateScanTip();
    runScanOcr();
  }

  function updateScanTip() {
    const sc = state.scan; if (!sc) return;
    const tip = document.querySelector('.scan-tip'); if (!tip) return;
    const label = scanKindLabel(sc.kind);
    if (sc.autoCropped) tip.textContent = '페이지 부분을 자동으로 잘라 맞추었어요. 필요하면 모서리·변 핸들을 끌어 조정하거나 “전체 선택”을 누르세요. 자르기·회전·스타일을 바꾸면 미리보기가 바로 바뀝니다.';
    else tip.textContent = '모서리·변 핸들을 끌어 ' + label + ' 부분만 맞추세요. 자르기·회전·스타일·진하기를 바꾸면 미리보기가 바로 바뀝니다.';
  }

  function renderScanModal() {
    const sc = state.scan; if (!sc) return;
    const label = scanKindLabel(sc.kind);
    const isPhotoEdit = sc.dest === 'photo';
    const title = isPhotoEdit ? '사진 자르기 · 재보정 · 판독'
      : (sc.dest === 'note' ? '사진으로 ' + label + ' 바로 올리기'
      : (sc.dest === 'library' ? '사진으로 ' + label + ' 자동 등록'
      : (sc.dest === 'libform' ? '사진 추가 · 스캔 · 판독' : label + ' ' + (sc.number || '') + ' 사진 스캔 · 판독')));
    const textLabel = sc.kind === 'hymn' ? '가사' : '본문';
    els.modalRoot.innerHTML = '<div class="modal-backdrop"><div class="modal scan-modal" role="dialog" aria-modal="true" aria-label="' + esc(title) + '">' +
      '<div class="modal-head scan-modal-head"><div><div class="eyebrow">Scan · Crop · OCR</div><h2 class="modal-title">' + esc(title) + '</h2></div>' +
      '<button type="button" class="icon-btn plain sm" data-action="scan-close" aria-label="닫기">' + icon('x') + '</button></div>' +
      '<div class="scan-body">' +
        '<div class="scan-left">' +
          '<div class="scan-stage" id="scanStage"><canvas id="scanPreview" aria-label="스캔 미리보기"></canvas>' +
            '<div class="scan-crop" id="scanCrop" data-handle="move">' +
              '<span class="crop-handle nw" data-handle="nw"></span><span class="crop-handle n" data-handle="n"></span><span class="crop-handle ne" data-handle="ne"></span>' +
              '<span class="crop-handle w" data-handle="w"></span><span class="crop-handle e" data-handle="e"></span>' +
              '<span class="crop-handle sw" data-handle="sw"></span><span class="crop-handle s" data-handle="s"></span><span class="crop-handle se" data-handle="se"></span>' +
            '</div>' +
          '</div>' +
          '<div class="scan-tools">' +
            '<div class="scan-row">' +
              '<button type="button" class="btn btn-soft btn-sm" data-action="scan-rotate" title="90° 회전">' + icon('rotate') + ' 90° 회전</button>' +
              '<button type="button" class="btn btn-soft btn-sm" data-action="scan-crop-reset" title="자르기 영역을 사진 전체로">전체 선택</button>' +
              '<div class="scan-seg" role="group" aria-label="스캔 스타일">' + scanModeBtn('strong', '스캔(진하게)') + scanModeBtn('soft', '스캔(부드럽게)') + scanModeBtn('orig', '원본(컬러)') + '</div>' +
            '</div>' +
            '<div class="scan-slider-row"><label for="scanStrength">진하기</label><input type="range" id="scanStrength" min="0" max="100" step="1" value="' + Math.round(sc.strength) + '"' + (sc.mode === 'orig' ? ' disabled' : '') + ' aria-label="진하기(대비)"><span class="scan-strength-val" id="scanStrengthVal">' + Math.round(sc.strength) + '</span></div>' +
            '<p class="fine scan-tip">모서리·변 핸들을 끌어 ' + label + ' 부분만 맞추세요. 자르기·회전·스타일·진하기를 바꾸면 미리보기가 바로 바뀝니다.</p>' +
          '</div>' +
        '</div>' +
        '<div class="scan-right">' +
          '<div class="ocr-status" id="ocrStatus" aria-live="polite"></div>' +
          '<div class="scan-fields">' +
            '<label class="field scan-num-field"><span class="field-label">번호 (자동 인식)</span><input class="field-control" id="scanNumber" inputmode="numeric" maxlength="3" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="예: ' + (sc.kind === 'hymn' ? '57' : '13') + '" value="' + esc(sc.number || '') + '"></label>' +
            '<label class="field"><span class="field-label">제목</span><input class="field-control" id="scanTitle" type="text" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="' + (sc.kind === 'hymn' ? '찬송가 제목 (선택)' : '제목 (선택)') + '" value=""></label>' +
          '</div>' +
          '<label class="field"><span class="field-label">' + textLabel + ' 미리보기 (확인·수정)</span><textarea class="field-control scan-textarea" id="scanText" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="글자 판독 결과가 여기에 채워집니다. 직접 입력·수정도 돼요."></textarea></label>' +
          '<p class="fine ocr-warn">악보 오선지 사이 작은 가사는 오타가 날 수 있어요. 번호·제목·가사를 확인한 뒤 저장해 주세요.</p>' +
          '<label class="field scan-apply-field"><span class="field-label">내용 반영</span><select class="field-control" id="scanApply">' +
            '<option value="photo">사진만 저장 (내용은 그대로)</option>' +
            '<option value="write">제목·' + textLabel + ' 저장 (기존 내용 덮어쓰기)</option>' +
            '<option value="append">제목·' + textLabel + '를 기존 내용에 추가</option>' +
          '</select></label>' +
          '<div class="scan-foot">' +
            '<button type="button" class="btn btn-soft btn-sm" data-action="scan-ocr" id="scanOcrBtn">' + icon('search') + ' 다시 판독</button>' +
            '<span class="scan-foot-gap"></span>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-action="scan-close">취소</button>' +
            '<button type="button" class="btn btn-primary btn-sm" data-action="scan-save" id="scanSaveBtn">' + icon('check') + ' 저장</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div></div>';
    const sel = $('#scanApply');
    if (sel) sel.value = scanDefaultApply(sc);
    sc.ocr.status = 'idle';
    setOcrStatus('running', '글자 판독을 준비하고 있어요…', 0);
  }

  /* ---------- 미리보기 · 자르기 프레임 ---------- */
  function buildScanPreview() {
    const sc = state.scan; if (!sc || !sc.img) return;
    const img = sc.img, iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    const rot = sc.rot;
    const baseW = (rot === 90 || rot === 270) ? ih : iw, baseH = (rot === 90 || rot === 270) ? iw : ih;
    const scale = Math.min(1, SCAN_PREVIEW_MAX / Math.max(baseW, baseH));
    const cw = Math.max(1, Math.round(baseW * scale)), ch = Math.max(1, Math.round(baseH * scale));
    const raw = document.createElement('canvas'); raw.width = cw; raw.height = ch;
    const ctx = raw.getContext('2d'); ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, cw, ch);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    if (!rot) ctx.drawImage(img, 0, 0, cw, ch);
    else {
      ctx.save(); ctx.translate(cw / 2, ch / 2); ctx.rotate(rot * Math.PI / 180);
      ctx.drawImage(img, -iw * scale / 2, -ih * scale / 2, iw * scale, ih * scale); ctx.restore();
    }
    const out = sc.mode === 'orig' ? raw : scanPhotoCanvas(raw, { mode: sc.mode, strength: sc.strength });
    const pv = $('#scanPreview'); if (!pv) return;
    pv.width = out.width; pv.height = out.height;
    pv.getContext('2d').drawImage(out, 0, 0);
    layoutScanCrop();
  }
  function scheduleScanPreview() {
    if (state.scanPreviewTimer) return;
    state.scanPreviewTimer = setTimeout(() => { state.scanPreviewTimer = null; buildScanPreview(); }, 70);
  }
  function layoutScanCrop() {
    const sc = state.scan; if (!sc) return;
    const cv = $('#scanPreview'), stage = $('#scanStage'), cropEl = $('#scanCrop');
    if (!cv || !stage || !cropEl) return;
    const r = cv.getBoundingClientRect(), sr = stage.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const c = sc.crop;
    cropEl.style.left = (r.left - sr.left + c.x * r.width) + 'px';
    cropEl.style.top = (r.top - sr.top + c.y * r.height) + 'px';
    cropEl.style.width = Math.max(8, c.w * r.width) + 'px';
    cropEl.style.height = Math.max(8, c.h * r.height) + 'px';
  }
  function onScanPointerDown(e) {
    const sc = state.scan; if (!sc) return;
    const cropEl = e.target && e.target.closest ? e.target.closest('#scanCrop') : null;
    if (!cropEl) return;
    const cv = $('#scanPreview'); if (!cv) return;
    const r = cv.getBoundingClientRect(); if (!r.width || !r.height) return;
    const handle = (e.target.dataset && e.target.dataset.handle) || 'move';
    e.preventDefault();
    state.scanDrag = { handle: handle, x: e.clientX, y: e.clientY, rect: { w: r.width, h: r.height }, crop: Object.assign({}, sc.crop), moved: false };
    window.addEventListener('pointermove', onScanPointerMove, { passive: false });
    window.addEventListener('pointerup', onScanPointerUp);
    window.addEventListener('pointercancel', onScanPointerUp);
  }
  function onScanPointerMove(e) {
    const d = state.scanDrag, sc = state.scan; if (!d || !sc) return;
    if (e.cancelable) e.preventDefault();
    const dx = (e.clientX - d.x) / d.rect.w, dy = (e.clientY - d.y) / d.rect.h;
    if (dx === 0 && dy === 0) return;
    d.moved = true;
    const o = d.crop; let x = o.x, y = o.y, w = o.w, h = o.h;
    const MIN = 0.06;
    if (d.handle === 'move') { x = clamp(o.x + dx, 0, 1 - o.w); y = clamp(o.y + dy, 0, 1 - o.h); }
    else {
      if (d.handle.indexOf('w') >= 0) { const nx = clamp(o.x + dx, 0, o.x + o.w - MIN); w = o.x + o.w - nx; x = nx; }
      if (d.handle.indexOf('e') >= 0) { w = clamp(o.w + dx, MIN, 1 - o.x); }
      if (d.handle.indexOf('n') >= 0) { const ny = clamp(o.y + dy, 0, o.y + o.h - MIN); h = o.y + o.h - ny; y = ny; }
      if (d.handle.indexOf('s') >= 0) { h = clamp(o.h + dy, MIN, 1 - o.y); }
    }
    sc.crop = { x: x, y: y, w: w, h: h };
    layoutScanCrop();
  }
  function onScanPointerUp() {
    const d = state.scanDrag;
    state.scanDrag = null;
    window.removeEventListener('pointermove', onScanPointerMove);
    window.removeEventListener('pointerup', onScanPointerUp);
    window.removeEventListener('pointercancel', onScanPointerUp);
    if (d && d.moved && state.scan && state.scan.ocr && state.scan.ocr.status === 'done') markScanOcrStale('자르기 영역이 바뀌었어요. “다시 판독”을 누르면 새 영역으로 글자를 읽습니다.');
  }
  function markScanOcrStale(msg) {
    const sc = state.scan; if (!sc) return;
    sc.ocrStale = true;
    if (sc.ocr.status === 'done' || sc.ocr.status === 'stale') setOcrStatus('stale', msg || '자르기·회전이 바뀌었어요. “다시 판독”을 누르면 다시 읽습니다.');
  }
  function setOcrStatus(status, msg, progress) {
    const sc = state.scan; if (!sc) return;
    sc.ocr.status = status; sc.ocr.msg = msg || ''; sc.ocr.progress = progress || 0;
    const el = $('#ocrStatus'); if (!el) return;
    el.className = 'ocr-status st-' + status;
    const pct = Math.round((progress || 0) * 100);
    if (status === 'running' || status === 'loading') {
      el.innerHTML = '<span class="ocr-spin" aria-hidden="true"></span><span class="ocr-msg">' + esc(msg) + '</span>' +
        (progress > 0 ? '<span class="ocr-bar"><i style="width:' + pct + '%"></i></span>' : '');
    } else if (status === 'done') {
      el.innerHTML = '<span class="ocr-ic">✓</span><span class="ocr-msg">' + esc(msg) + '</span>';
    } else if (status === 'offline' || status === 'error') {
      el.innerHTML = '<span class="ocr-ic">!</span><span class="ocr-msg">' + esc(msg) + '</span>';
    } else if (status === 'stale') {
      el.innerHTML = '<span class="ocr-ic">↻</span><span class="ocr-msg">' + esc(msg) + '</span>';
    } else {
      el.innerHTML = '<span class="ocr-msg">' + esc(msg) + '</span>';
    }
    const btn = $('#scanOcrBtn');
    if (btn) btn.disabled = (status === 'running' || status === 'loading');
  }

  /* ---------- Tesseract.js (지연 로드) ---------- */
  function loadTesseract() {
    if (window.Tesseract && window.Tesseract.createWorker) return Promise.resolve(window.Tesseract);
    if (state.ocr.loadP) return state.ocr.loadP;
    state.ocr.loadP = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = TESSERACT_URL; s.async = true;
      s.onload = () => (window.Tesseract && window.Tesseract.createWorker) ? resolve(window.Tesseract) : reject(new Error('ocr-load'));
      s.onerror = () => reject(new Error('ocr-load'));
      document.head.appendChild(s);
    });
    state.ocr.loadP.catch(() => { state.ocr.loadP = null; });
    return state.ocr.loadP;
  }
  function getOcrWorker(lang) {
    if (state.ocr.workers[lang]) return Promise.resolve(state.ocr.workers[lang]);
    if (state.ocr.workerP[lang]) return state.ocr.workerP[lang];
    const p = loadTesseract()
      .then(T => T.createWorker(lang, 1, { logger: onOcrLog }))
      .then(w => { state.ocr.workers[lang] = w; return w; });
    state.ocr.workerP[lang] = p;
    p.catch(() => { state.ocr.workerP[lang] = null; });
    return p;
  }
  function onOcrLog(m) {
    const sc = state.scan;
    if (!sc || sc.ocr.runId !== state.ocr.curRun) return;
    const st = (m && m.status) || '';
    const pr = (m && typeof m.progress === 'number') ? m.progress : 0;
    const pct = Math.round(pr * 100);
    if (st === 'recognizing text') {
      setOcrStatus('running', (state.ocr.phase === 'number' ? '번호를 찾는 중… ' : '글자를 읽는 중… ') + pct + '%', pr);
    } else if (st === 'loading language traineddata') {
      setOcrStatus('running', state.ocr.phase === 'number' ? ('숫자 판독 준비 중… ' + pct + '%') : ('처음 한 번 한글 판독 준비 중… ' + pct + '%'), pr);
    } else if (st === 'loading tesseract core' || st === 'initializing tesseract' || st === 'initializing api') {
      setOcrStatus('running', '판독 엔진 준비 중…', 0);
    }
  }
  function isScanRun(runId) {
    const sc = state.scan;
    return !!(sc && sc.ocr && sc.ocr.runId === runId && state.ocr.curRun === runId);
  }
  function scanUpscaleRegion(src, rx, ry, rw, rh, targetH) {
    const w = src.width, h = src.height;
    const sw = Math.max(1, Math.round(w * rw)), sh = Math.max(1, Math.round(h * rh));
    const c = document.createElement('canvas'); c.width = sw; c.height = sh;
    const ctx = c.getContext('2d'); ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, sw, sh);
    ctx.drawImage(src, -Math.round(w * rx), -Math.round(h * ry));
    const scale = Math.max(1, Math.min(4, targetH / sh));
    const up = document.createElement('canvas'); up.width = Math.max(1, Math.round(sw * scale)); up.height = Math.max(1, Math.round(sh * scale));
    const u = up.getContext('2d'); u.imageSmoothingEnabled = true; u.imageSmoothingQuality = 'high';
    u.fillStyle = '#FFFFFF'; u.fillRect(0, 0, up.width, up.height);
    u.drawImage(c, 0, 0, up.width, up.height);
    return up;
  }
  function scanCollectWords(data) {
    const out = [];
    const push = wo => out.push({ t: String(wo.text || '').trim(), c: wo.confidence || 0, h: (wo.bbox && wo.bbox.y1 != null && wo.bbox.y0 != null) ? (wo.bbox.y1 - wo.bbox.y0) : 0 });
    if (data && Array.isArray(data.blocks)) {
      data.blocks.forEach(bl => (bl.paragraphs || []).forEach(pa => (pa.lines || []).forEach(li => (li.words || []).forEach(push))));
    }
    if (!out.length && data && Array.isArray(data.words)) data.words.forEach(push);
    return out;
  }
  async function ocrNumberPass(canvas, maxNum) {
    const eng = await getOcrWorker('eng');
    const cfgs = [
      { rx: 0, ry: 0, rw: 0.30, rh: 0.16, th: 320, psm: 7, bonus: 12 },   // 페이지 왼쪽 위 큰 번호
      { rx: 0, ry: 0, rw: 0.46, rh: 0.20, th: 320, psm: 7, bonus: 10 },
      { rx: 0.50, ry: 0, rw: 0.50, rh: 0.20, th: 320, psm: 7, bonus: 6 },  // 오른쪽 위 번호
      { rx: 0, ry: 0, rw: 1.0, rh: 0.24, th: 340, psm: 11, bonus: 0 }      // 상단 전체(드문 배치 대비)
    ];
    let best = null;
    for (let ci = 0; ci < cfgs.length; ci++) {
      const cfg = cfgs[ci];
      const up = scanUpscaleRegion(canvas, cfg.rx, cfg.ry, cfg.rw, cfg.rh, cfg.th);
      let r;
      try {
        await eng.setParameters({ tessedit_pageseg_mode: cfg.psm, tessedit_char_whitelist: '' });
        r = await eng.recognize(up, {}, { blocks: true });
      } catch (e) { continue; }
      const words = scanCollectWords(r && r.data);
      let maxH = 1; words.forEach(w => { if (w.h > maxH) maxH = w.h; });
      words.forEach(w => {
        const digits = w.t.replace(/[^0-9]/g, '');
        if (!digits || digits.length > 3) return;
        const val = parseInt(digits, 10);
        if (!(val >= 1 && val <= maxNum)) return;
        const pure = /^[0-9]+$/.test(w.t);
        const score = (w.c || 0) + (w.h / maxH) * 25 + cfg.bonus - (pure ? 0 : 18);
        if (!best || score > best.score) best = { number: String(val), score: score, conf: Math.round(w.c || 0), text: w.t };
      });
      if (best && best.score >= 90) break;
    }
    return best || { number: '', score: 0, conf: 0, text: '' };
  }
  function parseOcrText(raw, kind) {
    const lines = String(raw || '').split(/\r?\n/).map(s => s.replace(/[ \t]+/g, ' ').trim()).filter(Boolean);
    const hangulCount = s => (s.match(/[가-힣]/g) || []).length;
    const minHangul = kind === 'reading' ? 2 : 3;
    let titleIdx = -1, title = '';
    for (let i = 0; i < Math.min(lines.length, 3); i++) {
      const ln = lines[i];
      if (hangulCount(ln) < 2) continue;
      if (/^찬송가?\s*\d*\s*장?$/.test(ln) || /^\d+\s*장$/.test(ln)) continue;
      const first = ln.search(/[가-힣]/);
      const cand = first >= 0 ? ln.slice(first).trim() : '';
      if (hangulCount(cand) >= 2 && cand.length <= 40) { titleIdx = i; title = cand; break; }
    }
    const bodyLines = lines.filter((ln, i) => i !== titleIdx && hangulCount(ln) >= minHangul);
    const maxNum = scanKindMax(kind);
    let num = '';
    for (let i = 0; i < Math.min(lines.length, 2); i++) {
      const m = lines[i].match(/(?:^|\s)(\d{1,3})(?=\s|장|번|$)/);
      if (m) { const v = parseInt(m[1], 10); if (v >= 1 && v <= maxNum) { num = String(v); break; } }
    }
    return { lines: lines, title: title, body: bodyLines.join('\n'), number: num };
  }
  async function runScanOcr() {
    const sc = state.scan; if (!sc || !sc.img || sc.saving) return;
    const runId = ++state.scanRunSeq;
    sc.ocr.runId = runId; state.ocr.curRun = runId;
    sc.ocrStale = false;
    try {
      if (navigator.onLine === false) {
        setOcrStatus('offline', '오프라인이라 글자 판독을 건너뛰었어요. 사진만 저장하거나 번호를 직접 입력해 주세요.');
        return;
      }
      setOcrStatus('running', '글자 판독을 준비하고 있어요…', 0);
      state.ocr.phase = 'prepare';
      await loadTesseract();
      if (!isScanRun(runId)) return;
      await getOcrWorker('kor');
      if (!isScanRun(runId)) return;
      // 현재 자르기·회전·스타일 기준의 스캔본 (원본 모드여도 판독용으로는 진하게 보정)
      const cropped = transformCanvasCrop(sc.img, sc.rot, sc.crop, 1400);
      const ocrCanvas = sc.mode === 'orig' ? scanPhotoCanvas(cropped, { mode: 'strong', strength: 60 })
        : scanPhotoCanvas(cropped, { mode: sc.mode, strength: sc.strength });
      if (!isScanRun(runId)) return;
      const maxNum = scanKindMax(sc.kind);
      // 1) 번호 pass (상단 영역, 영어 모델)
      state.ocr.phase = 'number';
      setOcrStatus('running', '번호를 찾는 중…', 0);
      const numPass = await ocrNumberPass(ocrCanvas, maxNum);
      if (!isScanRun(runId)) return;
      // 2) 본문 pass (한글 모델)
      state.ocr.phase = 'text';
      setOcrStatus('running', '글자를 읽는 중…', 0);
      const kor = await getOcrWorker('kor');
      if (!isScanRun(runId)) return;
      const T = window.Tesseract;
      await kor.setParameters({ tessedit_pageseg_mode: (T && T.PSM && T.PSM.AUTO) ? T.PSM.AUTO : 3, tessedit_char_whitelist: '' });
      const r = await kor.recognize(ocrCanvas);
      if (!isScanRun(runId)) return;
      const parsed = parseOcrText(r && r.data ? r.data.text : '', sc.kind);
      const numFound = numPass.number || parsed.number || '';
      const conf = r && r.data ? Math.round(r.data.confidence || 0) : 0;
      applyOcrResults(sc, numFound, parsed.title, parsed.body, conf);
    } catch (e) {
      if (!isScanRun(runId)) return;
      const offline = (navigator.onLine === false) || (e && e.message === 'ocr-load');
      setOcrStatus(offline ? 'offline' : 'error', offline
        ? '오프라인이라 글자 판독을 건너뛰었어요. 사진만 저장하거나 번호를 직접 입력해 주세요.'
        : '글자 판독을 할 수 없어요. 사진만 저장하거나 번호를 직접 입력해 주세요.');
    }
  }
  function applyOcrResults(sc, num, title, body, conf) {
    const numEl = $('#scanNumber'), titleEl = $('#scanTitle'), textEl = $('#scanText');
    if (!numEl || !titleEl || !textEl) return;
    // 번호 자동 입력은 “번호를 먼저 치지 않는” 흐름(노트·보관함 바로 올리기)에서만
    const canSetNum = !sc.lockNumber && (sc.dest === 'note' || sc.dest === 'library');
    let numSetByOcr = false;
    if (!sc.edited.number && num && canSetNum) {
      numEl.value = num; sc.autoNumber = num; numSetByOcr = true;
      const sel = $('#scanApply'); if (sel && sc.applyAuto) sel.value = scanDefaultApply(sc);
    }
    if (!sc.edited.title && title) { titleEl.value = title; sc.autoTitle = title; }
    if (!sc.edited.text && body) { textEl.value = body; sc.autoText = body; }
    const n = numEl.value.trim();
    const t = titleEl.value.trim();
    let msg;
    if (n && (numSetByOcr || !num || num === n)) msg = '자동 인식: 번호 ' + n + (t ? ' · 제목 “' + t + '”' : '') + (conf ? ' (신뢰도 ' + conf + '%)' : '');
    else if (n && num && num !== n) msg = '판독된 번호 ' + num + (t ? ' · 제목 “' + t + '”' : '') + ' — 입력한 번호 ' + n + ' 유지' + (conf ? ' (신뢰도 ' + conf + '%)' : '');
    else msg = '번호를 찾지 못했어요. 번호를 직접 입력해 주세요.' + (t ? ' (제목 “' + t + '” 찾음)' : '') + (conf ? ' · 신뢰도 ' + conf + '%' : '');
    setOcrStatus('done', msg);
  }

  /* ---------- 저장 ---------- */
  function applyScanContent(kind, num, apply, title, text) {
    const isHymn = kind === 'hymn';
    const store = isHymn ? state.hymns : state.readings;
    const key = isHymn ? 'lyrics' : 'text';
    const cur = store[num] || null;
    const newTitle = title || (cur && cur.title) || '';
    let newBody;
    if (apply === 'append' && cur) newBody = [String(cur[key] || '').trim(), text].filter(Boolean).join('\n\n');
    else newBody = text || (cur ? String(cur[key] || '') : '');
    store[num] = { number: String(num), title: newTitle, [key]: newBody, example: false, updatedAt: Date.now() };
    saveJSON(isHymn ? K.hymns : K.readings, store);
    state.libVersion++;
  }
  function flashScanCard(selector, number) {
    if (!els.viewerBody || !number) return;
    let card = null;
    try { card = els.viewerBody.querySelector('.' + selector + '[data-number="' + CSS.escape(String(number)) + '"]'); } catch (e) { card = null; }
    if (!card) return;
    card.classList.add('scan-flash');
    setTimeout(() => { try { card.classList.remove('scan-flash'); } catch (e) {} }, 1900);
  }
  async function saveScanModal() {
    const sc = state.scan; if (!sc || !sc.img || sc.saving) return;
    const kind = sc.kind, pk = scanKindPk(kind), label = scanKindLabel(kind);
    const numEl = $('#scanNumber'), titleEl = $('#scanTitle'), textEl = $('#scanText'), applyEl = $('#scanApply');
    const apply = applyEl ? applyEl.value : 'write';
    const parsed = parseNumList(numEl ? numEl.value : '');
    let num = parsed.length ? parsed[0] : '';
    if (!num && sc.dest === 'photo') num = sc.number;
    if (!num) { showToast(label + ' 번호를 입력해 주세요'); if (numEl) numEl.focus(); return; }
    const maxN = scanKindMax(kind);
    if (parseInt(num, 10) > maxN) { showToast(label + ' 번호는 1~' + maxN + ' 사이로 입력해 주세요'); if (numEl) numEl.focus(); return; }
    const title = (titleEl ? titleEl.value : '').trim();
    const text = (textEl ? textEl.value : '').replace(/\r\n/g, '\n').trim();
    if (apply !== 'photo' && !title && !text) { showToast('판독한 제목·내용이 비어 있어요. 내용을 입력하거나 “사진만 저장”을 선택해 주세요'); return; }
    sc.saving = true;
    const saveBtn = $('#scanSaveBtn'); if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = '저장 중…'; }
    const nextQueue = sc.queue.slice();
    const ctx = { kind: kind, dest: sc.dest, number: sc.number, noteId: sc.noteId, existingPhotoId: sc.existingPhotoId, lockNumber: sc.lockNumber };
    try {
      // 1) 최종 스캔본 (자르기·회전 반영, 전체 해상도)
      const cropped = transformCanvasCrop(sc.img, sc.rot, sc.crop, 1600);
      let dataUrl = '', origDataUrl = '', origW = 0, origH = 0;
      if (sc.mode === 'orig') {
        dataUrl = canvasJpegDataUrl(cropped, 0.82, 1400000);
      } else {
        dataUrl = canvasJpegDataUrl(scanPhotoCanvas(cropped, { mode: sc.mode, strength: sc.strength }), 0.82, 900000);
        const orig = transformCanvasCrop(sc.img, sc.rot, sc.crop, 1280);
        origDataUrl = canvasJpegDataUrl(orig, 0.75, 700000);
        origW = orig.width; origH = orig.height;
      }
      if (!dataUrl || dataUrl.indexOf('data:image') !== 0) throw new Error('사진을 변환하지 못했습니다');
      const width = cropped.width, height = cropped.height;
      const bytes = Math.round(dataUrl.length * 0.75) + (origDataUrl ? Math.round(origDataUrl.length * 0.75) : 0);
      const extra = { dataUrl: dataUrl, origDataUrl: origDataUrl, width: width, height: height, origWidth: origW || width, origHeight: origH || height, bytes: bytes, scanMode: sc.mode, scanStrength: Math.round(sc.strength) };
      const viewMode = (sc.mode === 'orig' && !origDataUrl) ? 'orig' : 'scan';

      // 2) 사진 저장 / 갱신
      let tempPhoto = null;
      if (sc.dest === 'photo' && sc.existingPhotoId) {
        const p = getPhotos(pk, sc.number).find(x => x.id === sc.existingPhotoId);
        if (!p) throw new Error('사진을 찾을 수 없어요');
        Object.assign(p, extra, { updatedAt: Date.now() });
        try { await idbPhotoPut(p); } catch (e) { /* 저장 불가 시 화면만 반영 */ }
        state.photoVersion++;
        state.ui.photoView[photoViewKey(pk, sc.number)] = viewMode;
      } else if (sc.dest === 'libform') {
        tempPhoto = Object.assign({ id: 'tmp_' + uid(), temp: true, kind: pk, number: num, createdAt: Date.now() }, extra);
      } else {
        const rec = Object.assign({ id: 'ph_' + uid(), kind: pk, number: String(num), createdAt: Date.now() }, extra);
        try { await idbPhotoPut(rec); } catch (e) { throw new Error('이 브라우저에서는 사진을 저장할 수 없어요'); }
        addPhotoToState(rec);
        state.photoVersion++;
        state.ui.photoView[photoViewKey(pk, String(num))] = viewMode;
      }

      // 3) 제목·가사 반영
      if (apply !== 'photo' && (title || text)) applyScanContent(kind, num, apply, title, text);

      // 4) 다음에 쓸 스캔 설정 기억
      state.prefs.scanMode = sc.mode; state.prefs.scanStrength = Math.round(sc.strength); state.prefs.photoScan = sc.mode !== 'orig'; savePrefs();
      const dst = sc.dest;

      if (dst === 'libform') {
        const draft = state.libDraft;
        state.libDraft = null;
        closeModal();
        const nextDraft = Object.assign({}, draft || {}, {
          photos: ((draft && draft.photos) ? draft.photos.slice() : []).concat(tempPhoto ? [tempPhoto] : []),
          num: num
        });
        const kindKey = kind === 'hymn' ? 'hymns' : 'readings';
        openLibForm(kindKey, draft && draft.oldNumber ? draft.oldNumber : null, nextDraft, num);
        showToast(label + ' ' + num + ' 사진을 추가했습니다');
        return;
      }
      closeModal();
      if (dst === 'photo') {
        if (state.lightbox) renderLightbox();
        if (state.view === 'editor') renderViewer(true);
        if (state.view === 'library') renderLibrary();
        updateNav();
      } else if (dst === 'note') {
        const note = state.notes.find(n => n.id === ctx.noteId) || curNote();
        if (note) {
          const listKey = scanListKey(kind);
          if (!Array.isArray(note[listKey])) note[listKey] = [];
          if (!note[listKey].includes(num)) note[listKey].push(num);
          note[listKey] = Array.from(new Set(note[listKey]));
          if (note.id === state.currentNoteId) {
            state.ui.tab = kind === 'hymn' ? 'hymn' : 'reading';
            state.ui.editingHymn = null; state.ui.editingReading = null;
            state.ui.addingHymn = false; state.ui.addingReading = false;
            state.ui.photoMenu = null;
            if (kind === 'hymn') syncHymnsInput(); else syncReadingsInput();
            scheduleSave();
            if (isNarrow()) { state.ui.mobilePane = 'viewer'; updateMobilePane(); }
            renderViewer(true);
            const sel = kind === 'hymn' ? 'hymn-card' : 'reading-card';
            requestAnimationFrame(() => { scrollToCard(sel, num); flashScanCard(sel, num); });
          } else {
            saveJSON(K.notes, state.notes);
          }
        }
        updateNav();
      } else if (dst === 'library') {
        state.libraryKind = kind === 'hymn' ? 'hymns' : 'readings';
        if (state.view === 'library') renderLibrary();
        if (state.view === 'editor') renderViewer(true);
        updateNav();
      } else { // card
        if (state.view === 'editor') renderViewer(true);
        if (state.view === 'library') renderLibrary();
        updateNav();
      }
      showToast(label + ' ' + num + (apply === 'photo' ? ' 사진을 저장했습니다' : ' 저장 완료'));
      // 5) 여러 장 고른 경우 다음 사진 이어서
      if (nextQueue.length) {
        openScanModal({ kind: kind, dest: ctx.dest, number: (ctx.dest === 'photo' || ctx.lockNumber) ? ctx.number : '', lockNumber: ctx.lockNumber, noteId: ctx.noteId, file: nextQueue[0], queue: nextQueue.slice(1) });
      }
    } catch (e) {
      sc.saving = false;
      const b = $('#scanSaveBtn'); if (b) { b.disabled = false; b.innerHTML = icon('check') + ' 저장'; }
      showToast(e && e.message ? e.message : '사진을 저장하지 못했습니다');
    }
  }

  /* lib 폼에서 스캔 모달로 갔다가 취소했을 때 원래 폼으로 돌아오기 */
  function restoreLibDraftAfterScanCancel() {
    const draft = state.libDraft; state.libDraft = null;
    if (!draft) return;
    openLibForm(draft.kind, draft.oldNumber || null, draft);
  }

  /* ------------------------------------------------------------
     Bible data
  ------------------------------------------------------------ */
  function normalizeBible(raw) {
    let booksRaw, meta = {};
    if (Array.isArray(raw)) booksRaw = raw;
    else if (raw && Array.isArray(raw.books)) { booksRaw = raw.books; meta = raw.meta || {}; }
    else throw new Error('성경 JSON 형식을 확인해 주세요.');
    if (!booksRaw.length) throw new Error('성경 책 데이터가 비어 있습니다.');

    const books = booksRaw.map((b, i) => {
      if (!b || typeof b !== 'object') throw new Error((i + 1) + '번째 책 데이터가 올바르지 않습니다.');
      const canon = BOOK_META.find(m => m.name === b.name || (b.id && m.id === b.id) || (b.abbr && m.abbr === b.abbr)) || BOOK_META[i];
      const name = b.name || (canon && canon.name) || ('제' + (i + 1) + '서');
      const chsRaw = b.chapters || b.chapter;
      if (!Array.isArray(chsRaw)) throw new Error('"' + name + '"의 장 데이터를 찾을 수 없습니다.');
      const chapters = chsRaw.map(ch => {
        if (Array.isArray(ch)) return ch.map(t => String(t == null ? '' : t).trim());
        if (ch && typeof ch === 'object') return Object.keys(ch).sort((a, c) => Number(a) - Number(c)).map(k => String(ch[k] == null ? '' : ch[k]).trim());
        return [];
      });
      const aliases = Array.isArray(b.aliases) && b.aliases.length ? b.aliases.map(String) : (canon ? canon.aliases.slice() : [name]);
      return {
        id: (canon && canon.id) || b.id || b.abbrev || ('b' + i),
        abbr: (canon && canon.abbr) || b.abbr || b.abbrev || name.slice(0, 1),
        name,
        aliases,
        chapters
      };
    });
    let chapters = 0, verses = 0;
    books.forEach(b => { chapters += b.chapters.length; b.chapters.forEach(c => { verses += c.length; }); });
    if (verses < 50) throw new Error('절 데이터가 너무 적어 성경으로 인식할 수 없습니다.');
    const outMeta = Object.assign({
      translation: '개역한글판 (1961)', translationShort: '개역한글', copyright: '대한성서공회', license: 'Public Domain'
    }, meta, { books: books.length, chapters, verses });
    outMeta.translation = String(outMeta.translation || '개역한글판 (1961)');
    return { meta: outMeta, books };
  }

  function useBible(normalized, source) {
    state.bible = normalized;
    state.bibleSource = source;
    buildLookupTables();
  }

  function buildLookupTables() {
    state.aliasMap = new Map();
    state.bible.books.forEach((b, i) => {
      const keys = new Set([b.name, b.abbr].concat(b.aliases || []));
      keys.forEach(k => { if (k) state.aliasMap.set(String(k).replace(/\s+/g, ''), i); });
    });
    const keys = Array.from(state.aliasMap.keys()).sort((a, b) => b.length - a.length);
    state.aliasPattern = keys.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  }

  function refKey(r) { return r.b + '-' + r.c + '-' + r.v1 + '-' + r.v2 + (r.whole ? 'w' : ''); }

  /**
   * Scan Korean Bible references.
   *  - requireBoundary: only match references that are not attached to Korean letters
   *  - allowWhole: allow "시 23" (chapter only) as well as "시 23:1-6"
   */
  function scanRefs(text, opts) {
    const out = [];
    if (!text || !state.aliasPattern || !state.bible) return out;
    opts = opts || {};
    const allowWhole = !!opts.allowWhole;
    const requireBoundary = opts.requireBoundary !== false;
    const src = (requireBoundary ? '(^|[^가-힣A-Za-z])' : '') + '(' + state.aliasPattern + ')\\s*(\\d{1,3})(?:\\s*[:：]\\s*(\\d{1,3})(?:\\s*[-–—~〜]\\s*(\\d{1,3}))?)?';
    const re = new RegExp(src, 'g');
    const off = requireBoundary ? 1 : 0;
    let m;
    while ((m = re.exec(text)) !== null) {
      if (m[0].length === 0) { re.lastIndex++; continue; }
      const prefix = requireBoundary ? m[1] : '';
      const start = m.index + prefix.length;
      const bookKey = m[1 + off].replace(/\s+/g, '');
      const ch = parseInt(m[2 + off], 10);
      const v1raw = m[3 + off];
      const v2raw = m[4 + off];
      const bi = state.aliasMap.get(bookKey);
      if (bi === undefined) continue;
      const book = state.bible.books[bi];
      if (!(ch >= 1 && ch <= book.chapters.length)) continue;
      const verses = book.chapters[ch - 1];
      const maxV = verses.length;
      if (!maxV) continue;
      let ref;
      if (v1raw === undefined) {
        if (!allowWhole) continue;
        ref = { b: bi, c: ch, v1: 1, v2: maxV, whole: true };
      } else {
        const v1 = parseInt(v1raw, 10);
        let v2 = v2raw === undefined ? v1 : parseInt(v2raw, 10);
        if (!(v1 >= 1 && v1 <= maxV)) continue;
        if (!(v2 >= v1)) v2 = v1;
        if (v2 > maxV) v2 = maxV;
        ref = { b: bi, c: ch, v1: v1, v2: v2, whole: false };
      }
      ref.start = start;
      ref.end = m.index + m[0].length;
      ref.raw = text.slice(start, ref.end);
      ref.key = refKey(ref);
      out.push(ref);
    }
    return out;
  }

  function parseLookup(str) {
    const t = String(str == null ? '' : str).trim();
    if (!t) return null;
    const refs = scanRefs(t, { allowWhole: true, requireBoundary: false });
    for (const r of refs) {
      if (t.slice(0, r.start).trim() === '' && t.slice(r.end).trim() === '') return r;
    }
    return null;
  }
  /* 여러 구절을 한 번에 — 쉼표·슬래시·세미콜론·줄바꿈·공백으로 이어 적어도 순서대로(중복 제거) 모두 뽑는다 */
  function parseLookupAll(str) {
    const t = String(str == null ? '' : str).trim();
    if (!t) return [];
    const out = []; const seen = new Set();
    scanRefs(t, { allowWhole: true, requireBoundary: false }).forEach(r => {
      if (!r || seen.has(r.key)) return;
      seen.add(r.key); out.push(r);
    });
    return out;
  }
  /* 성경 패널에 보여 줄 본문 목록 — 수동 다중 찾기 > 수동 단일 > 노트에서 감지된 모든 구절 순서대로 */
  function bibleRefsToShow(note) {
    if (state.ui.lookupRefs && state.ui.lookupRefs.length) return state.ui.lookupRefs;
    if (state.ui.manualRef) return [state.ui.manualRef];
    const refs = note ? getNoteRefs(note) : [];
    if (refs.length) return refs;
    return state.ui.activeRef ? [state.ui.activeRef] : [];
  }

  function getNoteRefs(note) {
    const out = []; const seen = new Set();
    const add = r => { if (r && !seen.has(r.key)) { seen.add(r.key); out.push(r); } };
    scanRefs(note.scripture || '', { allowWhole: true, requireBoundary: false }).forEach(add);
    scanRefs(note.body || '', { allowWhole: false, requireBoundary: true }).forEach(add);
    return out;
  }

  function refShort(r) {
    const b = state.bible.books[r.b];
    if (r.whole) return b.abbr + ' ' + r.c + '장';
    return b.abbr + ' ' + r.c + ':' + r.v1 + (r.v2 > r.v1 ? '-' + r.v2 : '');
  }
  function refFull(r) {
    const b = state.bible.books[r.b];
    return b.name + ' ' + refNumText(r);
  }
  function refNumText(r) {
    return r.whole ? (r.c + '장') : (r.c + ':' + r.v1 + (r.v2 > r.v1 ? '-' + r.v2 : ''));
  }
  function refAt(b, c, v) {
    return { b: b, c: c, v1: v, v2: v, whole: false, key: refKey({ b: b, c: c, v1: v, v2: v, whole: false }) };
  }
  function refWholeChapter(b, c) {
    const maxV = state.bible.books[b].chapters[c - 1].length;
    return { b: b, c: c, v1: 1, v2: maxV, whole: true, key: refKey({ b: b, c: c, v1: 1, v2: maxV, whole: true }) };
  }

  async function loadBibleFromSource() {
    let custom = null;
    try { custom = await idbGet('customBible'); } catch (e) { custom = null; }
    if (custom) {
      try { useBible(normalizeBible(custom), 'custom'); return; } catch (e) { /* ignore broken cache */ }
    }
    const res = await fetch('data/bible_krv.json', { cache: 'force-cache' });
    if (!res.ok) throw new Error('성경 데이터를 불러오지 못했습니다 (' + res.status + ')');
    useBible(normalizeBible(await res.json()), 'bundled');
  }

  /* ------------------------------------------------------------
     Sample data (first run)
  ------------------------------------------------------------ */
  function buildSampleNotes() {
    const now = Date.now();
    return [
      {
        id: 'sample-note-1',
        title: '야긴과 보아스 — 두 기둥의 이름',
        date: '2026-12-20',
        service: '주일예배',
        preacher: '김은혜 목사',
        scripture: '대하 3:17',
        hymns: ['310', '288'],
        readings: ['13'],
        body: '성전 앞에 세워진 두 놋 기둥은 장식이 아니라 증언이었다.\n\n' +
          '대하 3:17 — "그 두 기둥을 외소 앞에 세웠으니 좌편에 하나요 우편에 하나라 우편 것은 야긴이라 칭하고 좌편 것은 보아스라 칭하였더라"\n\n' +
          '1. 야긴 — \'그가 세우시리라\'\n' +
          '   사람의 손이 시작해도, 끝까지 세워 두시는 분은 하나님이시다.\n' +
          '   여호와께서 친히 세우시고 친히 붙드신다.\n\n' +
          '2. 보아스 — \'그 안에 능력이 있다\'\n' +
          '   기둥의 힘은 기둥 자체가 아니라 기초에 있었다.\n' +
          '   우리의 자랑도 내 능력이 아니라 주의 은혜다.\n\n' +
          '3. 세우신 이유 — 사랑\n' +
          '   하나님이 세상을 이처럼 사랑하사 독생자를 주셨다. (요3:16)\n' +
          '   그 사랑이 우리를 기둥으로 세워 두셨다.\n\n' +
          '푸른 초장으로 — 시 23:1-6\n' +
          '   부족함이 없게 하시는 목자가 계시니, 오늘도 그 뒤를 따라간다.\n\n' +
          '적용\n' +
          '   내 힘으로 버티려 하지 말고, 세우시는 주님을 신뢰하자.\n' +
          '   "주의 인자하심이 생명의 날 동안 나를 따르리로다"',
        createdAt: now - 86400000,
        updatedAt: now - 3600000
      },
      {
        id: 'sample-note-2',
        title: '하나님이 먼저 사랑하셨다',
        date: '2026-12-16',
        service: '수요예배',
        preacher: '박성현 목사',
        scripture: '요 3:16',
        hymns: ['305'],
        readings: ['44'],
        body: '"하나님이 세상을 이처럼 사랑하사 독생자를 주셨으니…" (요3:16)\n\n' +
          '1. 사랑은 반응이 아니라 시작이다\n' +
          '   우리가 먼저 사랑해서가 아니라, 하나님이 먼저 사랑하셨다.\n' +
          '   창1:1-3의 창조도, 시 23:1-6의 인도도 모두 그 사랑에서 나왔다.\n\n' +
          '2. \'이처럼\' 사랑하사\n' +
          '   독생자를 아끼지 않으신 사랑. 아낌없이 주시는 것이 사랑의 본질이다.\n\n' +
          '3. 믿는 자마다\n' +
          '   조건이 아니라 선물이다. 오늘 내 이름을 불러 주신다.\n\n' +
          '적용\n' +
          '   내가 받은 사랑을 오늘 한 사람에게 흘려보내자.',
        createdAt: now - 86400000 * 4,
        updatedAt: now - 86400000 * 3
      }
    ];
  }

  function buildSampleHymns() {
    return {
      '310': {
        number: '310', title: '예시 — 주 앞에 나아갈 때', example: true, updatedAt: Date.now(),
        lyrics: '예시로 적어 둔 가사입니다. 실제 찬송가 가사로 바꾸어 주세요.\n\n1절\n주 앞에 나아갈 때\n내 마음을 비우소서\n은혜의 빛 내려와\n이 길을 비추소서\n\n2절\n작은 손 내밀어도\n붙드실 주님 계셔\n두려움 걷어 내고\n오늘도 걸어가리'
      },
      '288': {
        number: '288', title: '예시 — 빛 되신 주를 따라', example: true, updatedAt: Date.now(),
        lyrics: '예시로 적어 둔 가사입니다. 실제 찬송가 가사로 바꾸어 주세요.\n\n1절\n빛 되신 주를 따라\n오늘을 걸어가니\n작은 발걸음에도\n평안이 함께 하네\n\n2절\n어두운 골짜기 지나\n주 품에 머물 때에\n새 아침 비쳐 오는\n소망을 노래하리'
      }
    };
  }

  /* 교독문 — 새찬송가 부록 표준 번호(1~137) 기준으로 매핑.
     모든 본문은 개역한글(1961) data/bible_krv.json 원문만 그대로 읽어 인도자/회중 교독 형식으로 구성.
     901·902는 표준 1~137에 정확히 대응하는 번호가 없는 본문(시편 42편, 이사야 9:2-7)을 위한 충돌 없는 보조 번호. */
  const READING_SEED = [
    { n: '1', ch: 1, title: '시편 1편 — 복 있는 사람' },
    { n: '5', ch: 8, title: '시편 8편 — 주의 이름이 온 땅에 어찌 그리 아름다운지요' },
    { n: '10', ch: 16, title: '시편 16편 — 하나님이여 나를 보호하소서' },
    { n: '12', ch: 19, title: '시편 19편 — 하늘이 하나님의 영광을 선포하고' },
    { n: '13', ch: 23, title: '시편 23편 — 여호와는 나의 목자시니' },
    { n: '14', ch: 24, title: '시편 24편 — 땅과 거기 충만한 것이' },
    { n: '15', ch: 27, title: '시편 27편 — 여호와는 나의 빛이요' },
    { n: '21', ch: 34, title: '시편 34편 — 내가 여호와를 항상 송축함이여' },
    { n: '24', ch: 46, title: '시편 46편 — 하나님은 우리의 피난처시요' },
    { n: '30', ch: 67, title: '시편 67편 — 하나님은 우리를 긍휼히 여기사' },
    { n: '35', ch: 84, title: '시편 84편 — 만군의 여호와여 주의 장막이' },
    { n: '37', ch: 91, title: '시편 91편 — 지존자의 은밀한 곳에 거하는 자' },
    { n: '39', ch: 95, title: '시편 95편 — 오라 우리가 여호와께 노래하며' },
    { n: '44', ch: 100, title: '시편 100편 — 온 땅이여 여호와께 즐거이 부를찌어다' },
    { n: '45', ch: 103, title: '시편 103편 — 내 영혼아 여호와를 송축하라' },
    { n: '53', ch: 121, title: '시편 121편 — 내가 산을 향하여 눈을 들리라' },
    { n: '57', ch: 130, title: '시편 130편 — 여호와여 내가 깊은데서' },
    { n: '59', ch: 136, title: '시편 136편 (1~9, 25~26절) — 여호와께 감사하라', verses: [1, 2, 3, 4, 5, 6, 7, 8, 9, 25, 26], refrain: true },
    { n: '66', ch: 150, title: '시편 150편 — 할렐루야 그 성소에서 하나님을 찬양하며' },
    { n: '901', ch: 42, supplement: true, title: '시편 42편 (보조) — 사슴이 시냇물을 찾기에 갈급함 같이' },
    { n: '902', book: '이사야', ch: 9, verses: [2, 3, 4, 5, 6, 7], supplement: true, title: '성탄절 (보조 902) — 이사야 9:2-7 · 큰 빛을 보고' }
  ];
  /* 이전 배포본(v3)의 번호 1~21 — 기존 사용자 데이터를 표준 번호로 안전 이관하기 위한 지문 */
  const LEGACY_READING_SEED = [
    { n: '1', ch: 1, title: '시편 1편 — 복 있는 사람' },
    { n: '2', ch: 8, title: '시편 8편 — 주의 이름이 온 땅에 어찌 그리 아름다운지요' },
    { n: '3', ch: 16, title: '시편 16편 — 하나님이여 나를 보호하소서' },
    { n: '4', ch: 19, title: '시편 19편 — 하늘이 하나님의 영광을 선포하고' },
    { n: '5', ch: 23, title: '시편 23편 — 여호와는 나의 목자시니' },
    { n: '6', ch: 24, title: '시편 24편 — 땅과 거기 충만한 것이' },
    { n: '7', ch: 27, title: '시편 27편 — 여호와는 나의 빛이요' },
    { n: '8', ch: 34, title: '시편 34편 — 내가 여호와를 항상 송축함이여' },
    { n: '9', ch: 42, title: '시편 42편 — 사슴이 시냇물을 찾기에 갈급함 같이' },
    { n: '10', ch: 46, title: '시편 46편 — 하나님은 우리의 피난처시요' },
    { n: '11', ch: 67, title: '시편 67편 — 하나님은 우리를 긍휼히 여기사' },
    { n: '12', ch: 84, title: '시편 84편 — 만군의 여호와여 주의 장막이' },
    { n: '13', ch: 91, title: '시편 91편 — 지존자의 은밀한 곳에 거하는 자' },
    { n: '14', ch: 95, title: '시편 95편 — 오라 우리가 여호와께 노래하며' },
    { n: '15', ch: 100, title: '시편 100편 — 온 땅이여 여호와께 즐거이 부를찌어다' },
    { n: '16', ch: 103, title: '시편 103편 — 내 영혼아 여호와를 송축하라' },
    { n: '17', ch: 121, title: '시편 121편 — 내가 산을 향하여 눈을 들리라' },
    { n: '18', ch: 130, title: '시편 130편 — 여호와여 내가 깊은데서' },
    { n: '19', ch: 136, title: '시편 136편 (1~9, 25~26절) — 여호와께 감사하라', verses: [1, 2, 3, 4, 5, 6, 7, 8, 9, 25, 26], refrain: true },
    { n: '20', ch: 150, title: '시편 150편 — 할렐루야 그 성소에서 하나님을 찬양하며' },
    { n: '21', book: '이사야', ch: 9, verses: [2, 3, 4, 5, 6, 7], title: '성탄절 — 이사야 9:2-7 · 큰 빛을 보고' }
  ];
  /* 이전 번호 → 새찬송가 부록 표준 번호 */
  const LEGACY_READING_MAP = {
    '1': '1', '2': '5', '3': '10', '4': '12', '5': '13', '6': '14', '7': '15', '8': '21',
    '9': '901', '10': '24', '11': '30', '12': '35', '13': '37', '14': '39', '15': '44',
    '16': '45', '17': '53', '18': '57', '19': '59', '20': '66', '21': '902'
  };
  const READING_SOURCE = '출처: 개역한글(1961)';

  function buildReadingsFromSeed(seedList) {
    const out = {};
    const now = Date.now();
    const bookCache = {};
    const getBook = name => {
      if (!(name in bookCache)) {
        try { bookCache[name] = state.bible.books.find(b => b.name === name) || null; } catch (e) { bookCache[name] = null; }
      }
      return bookCache[name];
    };
    seedList.forEach(seed => {
      const lines = [];
      let book = seed.book ? getBook(seed.book) : getBook('시편');
      if (!seed.book && !book) { try { book = state.bible.books[18]; } catch (e) { book = null; } }
      if (book) {
        const chapter = book.chapters[seed.ch - 1] || [];
        const verseNums = seed.verses || chapter.map((_, i) => i + 1);
        verseNums.forEach((vn, idx) => {
          const text = chapter[vn - 1] || '';
          if (!text) return;
          const isLast = idx === verseNums.length - 1;
          if (seed.refrain && !isLast) {
            const cut = text.indexOf(' 그 인자하심이');
            if (cut > 0) {
              lines.push('인도자: ' + text.slice(0, cut));
              lines.push('회중: ' + text.slice(cut + 1));
            } else {
              lines.push('인도자: ' + text);
            }
            return;
          }
          lines.push((isLast ? '모두: ' : (idx % 2 === 0 ? '인도자: ' : '회중: ')) + text);
        });
      }
      if (lines.length) lines.push(READING_SOURCE);
      const rec = { number: seed.n, title: seed.title, example: false, updatedAt: now, text: lines.join('\n') };
      if (seed.supplement) rec.supplement = true;
      out[seed.n] = rec;
    });
    return out;
  }

  function buildSampleReadings() { return buildReadingsFromSeed(READING_SEED); }
  function buildLegacyReadings() { return buildReadingsFromSeed(LEGACY_READING_SEED); }

  /* 이전 번호(1~21) → 표준 번호 이관 (prefs.seedReadingsV3 1회 실행).
     - 자동으로 들어 있던 교독문만 옮긴다: example:true 이거나, 예전 시드와 제목·본문이 글자 그대로 같은 항목.
     - 사용자가 고쳤거나 새로 만든 항목(내용이 다르거나 example:false로 바꿔 저장한 항목)은 번호·본문 모두 그대로 둔다.
     - 대상 번호에 사용자 항목이 이미 있으면 덮어쓰지 않고, 옮기지 못한 옛 항목도 지우지 않는다.
     - 옮긴 번호를 가리키던 설교노트 readings도 새 번호로 바꾸고, 비어 있는 표준 번호에는 새 시드를 채운다. */
  function migrateSeedReadingsV3() {
    if (!state.readings || typeof state.readings !== 'object' || Array.isArray(state.readings)) state.readings = {};
    const readings = state.readings;
    const legacy = buildLegacyReadings();
    const seed = buildSampleReadings();
    let changed = false;
    let notesChanged = false;
    const movedMap = {};

    // 0) 아주 예전(v2) 자동 예시 15번(시편 23편, example:true)은 표준 13번(시편 23편)으로 합친다
    const v2Legacy = readings['15'];
    if (v2Legacy && v2Legacy.example === true && (!v2Legacy.title || v2Legacy.title === '시편 23편')) {
      delete readings['15'];
      changed = true;
      movedMap['15'] = '13';
      (Array.isArray(state.notes) ? state.notes : []).forEach(n => {
        if (!n) return;
        const list = Array.isArray(n.readings) ? n.readings.map(String) : parseNumList(n.readings);
        if (list.includes('15')) { n.readings = Array.from(new Set(list.map(x => x === '15' ? '13' : x))); notesChanged = true; }
      });
    }

    // 1) 이전 1~21번 분류: 자동 시드(옮김) / 사용자 항목(보존)
    const moves = {};
    const keepLegacy = {};
    Object.keys(legacy).forEach(oldN => {
      const r = readings[oldN];
      if (!r) return;
      const newN = LEGACY_READING_MAP[oldN];
      if (!newN) return;
      const lg = legacy[oldN];
      const auto = r.example === true || (String(r.title || '') === lg.title && String(r.text || '') === lg.text);
      if (!auto) { keepLegacy[oldN] = true; return; }
      if (newN !== oldN) moves[oldN] = newN;
    });

    // 2) 이동 불가 판별(대상 번호에 사용자 항목이 있거나, 그 번호의 옛 자동 항목이 못 떠나는 경우)
    const blocked = new Set();
    let loop = true;
    while (loop) {
      loop = false;
      Object.keys(moves).forEach(oldN => {
        if (blocked.has(oldN)) return;
        const newN = moves[oldN];
        const occ = readings[newN];
        if (occ && (moves[newN] === undefined || blocked.has(newN))) { blocked.add(oldN); loop = true; }
      });
    }

    // 3) 옮길 자동 항목을 먼저 모두 빼낸 뒤 대상 번호에 놓는다(사슬 이동 안전)
    const moving = {};
    Object.keys(moves).forEach(oldN => {
      if (blocked.has(oldN)) return;
      moving[oldN] = readings[oldN];
      delete readings[oldN];
      changed = true;
    });
    Object.keys(moving).forEach(oldN => {
      const newN = moves[oldN];
      const rec = moving[oldN];
      rec.number = newN;
      readings[newN] = rec;
      movedMap[oldN] = newN;
      changed = true;
    });

    // 4) 옮겨진 번호를 가리키던 노트 readings 이관 (사용자가 고친 옛 항목은 그대로)
    (Array.isArray(state.notes) ? state.notes : []).forEach(n => {
      if (!n) return;
      const list = Array.isArray(n.readings) ? n.readings.map(String) : parseNumList(n.readings);
      if (!list.length) return;
      let touched = false;
      const mapped = list.map(x => { if (movedMap[x] !== undefined) { touched = true; return movedMap[x]; } return x; });
      if (touched) { n.readings = Array.from(new Set(mapped)); notesChanged = true; }
    });

    // 5) 비어 있는 표준 번호에 새 시드 채우기(사용자 항목이 있는 번호는 건너뜀)
    Object.keys(seed).forEach(id => {
      if (!readings[id]) { readings[id] = seed[id]; changed = true; }
    });

    if (notesChanged) saveJSON(K.notes, state.notes);
    if (changed) saveJSON(K.readings, readings);
    return changed || notesChanged;
  }

  function normalizeNote(n) {
    return {
      id: String(n.id),
      title: typeof n.title === 'string' ? n.title : '',
      date: /^\d{4}-\d{2}-\d{2}$/.test(String(n.date || '')) ? n.date : todayISO(),
      time: TIME_RE.test(String(n.time || '')) ? String(n.time) : '',
      service: (typeof n.service === 'string' && n.service.trim()) ? n.service.trim() : '기타',
      serviceManual: !!n.serviceManual,
      preacher: typeof n.preacher === 'string' ? n.preacher : '',
      scripture: typeof n.scripture === 'string' ? n.scripture : '',
      hymns: Array.isArray(n.hymns) ? parseNumList(n.hymns.join(' ')) : parseNumList(n.hymns),
      readings: Array.isArray(n.readings) ? parseNumList(n.readings.join(' ')) : parseNumList(n.readings),
      body: typeof n.body === 'string' ? n.body : '',
      createdAt: Number(n.createdAt) || Date.now(),
      updatedAt: Number(n.updatedAt) || Date.now()
    };
  }

  function sanitizeState() {
    if (!Array.isArray(state.notes)) state.notes = [];
    state.notes = state.notes.filter(n => n && n.id).map(normalizeNote);
    if (!state.hymns || typeof state.hymns !== 'object' || Array.isArray(state.hymns)) state.hymns = {};
    if (!state.readings || typeof state.readings !== 'object' || Array.isArray(state.readings)) state.readings = {};
  }

  function seedIfNeeded() {
    let changed = false;
    if (!Array.isArray(state.notes)) { state.notes = buildSampleNotes().map(normalizeNote); saveJSON(K.notes, state.notes); changed = true; }
    if (!state.hymns || typeof state.hymns !== 'object') { state.hymns = buildSampleHymns(); saveJSON(K.hymns, state.hymns); changed = true; }
    let readingsSeededNow = false;
    if (!state.readings || typeof state.readings !== 'object' || Array.isArray(state.readings)) {
      state.readings = buildSampleReadings();
      saveJSON(K.readings, state.readings);
      changed = true; readingsSeededNow = true;
    }
    if (!state.prefs.seedReadingsV3) {
      if (!readingsSeededNow && migrateSeedReadingsV3()) changed = true;
      state.prefs.seedReadingsV3 = true; savePrefs();
    }
    sanitizeState();
    return changed;
  }

  /* ------------------------------------------------------------
     Theme / prefs UI
  ------------------------------------------------------------ */
  function resolveTheme() {
    const t = state.prefs.theme;
    if (t === 'light' || t === 'dark') return t;
    try { return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; } catch (e) { return 'light'; }
  }
  function applyTheme() {
    const t = resolveTheme();
    document.documentElement.setAttribute('data-theme', t);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'dark' ? '#141517' : '#FAF9F6');
    $$('[data-theme-toggle]').forEach(btn => {
      btn.innerHTML = icon(t === 'dark' ? 'sun' : 'moon');
      const label = t === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환';
      btn.title = label;
      btn.setAttribute('aria-label', label);
    });
  }
  function toggleTheme() {
    state.prefs.theme = resolveTheme() === 'dark' ? 'light' : 'dark';
    savePrefs(); applyTheme();
  }

  /* ------------------------------------------------------------
     Owner name ("{이름} 님의 예배노트")
  ------------------------------------------------------------ */
  function ownerDisplayName() {
    const n = String(state.prefs.ownerName || '').trim();
    return n ? n + ' 님의 예배노트' : '나의 예배노트';
  }
  function updateOwnerUI() {
    if (state.view === 'dash' && els.viewDash && els.viewDash.querySelector('.dash-header')) { const ey = els.viewDash.querySelector('.owner-eyebrow span'); if (ey) ey.textContent = ownerDisplayName(); }
    const name = String(state.prefs.ownerName || '').trim();
    const disp = ownerDisplayName();
    if (els.ownerChipName) els.ownerChipName.textContent = disp;
    if (els.ownerChipSub) els.ownerChipSub.textContent = name ? '예배노트 주인 · 이름 바꾸기' : '이름을 설정해 보세요';
    if (els.ownerAvatar) els.ownerAvatar.textContent = name ? name.slice(0, 1) : '나';
    if (els.ownerEyebrowText) els.ownerEyebrowText.textContent = disp;
    const tip = name ? (name + ' 님의 예배노트 · 이름 바꾸기') : '예배노트 주인 이름 설정하기';
    if (els.ownerEyebrow) { els.ownerEyebrow.title = tip; els.ownerEyebrow.setAttribute('aria-label', tip); }
    if (els.ownerChip) { els.ownerChip.title = tip; els.ownerChip.setAttribute('aria-label', tip); }
  }
  function updateOwnerPreview() {
    const input = $('#ownerNameInput'), prev = $('#ownerPreviewName'), label = $('#ownerPreviewLabel');
    if (!input || !prev) return;
    const name = input.value.trim().replace(/\s+/g, ' ');
    if (name) {
      prev.textContent = name + ' 님의 예배노트';
      prev.classList.remove('is-empty');
      if (label) label.textContent = '미리 보기';
    } else {
      prev.textContent = '홍길동 님의 예배노트';
      prev.classList.add('is-empty');
      if (label) label.textContent = '미리 보기 · 예시';
    }
    const err = $('#ownerError');
    if (err) { err.hidden = true; err.textContent = ''; }
  }
  function openOwnerModal(mode) {
    const isWelcome = mode === 'welcome';
    if (!isWelcome && els.modalRoot.innerHTML.trim() && state.pendingConfirm) state.pendingConfirm = null;
    state.modalKind = isWelcome ? 'welcome' : 'edit';
    const current = String(state.prefs.ownerName || '').trim();
    const brandMark = '<svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="11" fill="var(--brand-bg)"/><path d="M20 12.6c-2.6-1.6-5.6-2.2-9.2-2.2v15.4c3.6 0 6.6.6 9.2 2.2 2.6-1.6 5.6-2.2 9.2-2.2V10.4c-3.6 0-6.6.6-9.2 2.2Z" fill="none" stroke="var(--brand-fg)" stroke-width="2" stroke-linejoin="round"/><path d="M20 12.6v15.4" stroke="var(--brand-fg)" stroke-width="2"/><path d="M14.6 15.6c1.4.1 2.7.4 3.8.9M14.6 19.6c1.4.1 2.7.4 3.8.9" stroke="var(--brand-accent)" stroke-width="1.5" stroke-linecap="round"/></svg>';
    els.modalRoot.innerHTML = '<div class="modal-backdrop"><div class="modal welcome-modal" role="dialog" aria-modal="true" aria-labelledby="ownerModalTitle">' +
      '<div class="welcome-head">' +
        '<div class="welcome-brand"><div class="brand-mark" aria-hidden="true">' + brandMark + '</div><span class="welcome-brand-name">성경말씀노트</span></div>' +
        '<span class="welcome-step">' + (isWelcome ? 'Welcome' : 'Owner') + '</span>' +
      '</div>' +
      '<h2 class="welcome-title" id="ownerModalTitle">' + (isWelcome ? '이 노트는 누구의<br>예배노트인가요?' : '이름을 바꿀까요?') + '</h2>' +
      '<p class="welcome-desc">' + (isWelcome ? '이름을 적어 두면 홈 화면에 나만의 예배 노트로 보여 드려요.<br>나중에 언제든 바꿀 수 있습니다.' : '예배노트 주인 이름을 바꾸면 홈과 사이드바에 바로 반영됩니다.') + '</p>' +
      '<div class="welcome-preview" aria-live="polite">' +
        '<span class="welcome-preview-label" id="ownerPreviewLabel">미리 보기 · 예시</span>' +
        '<div class="welcome-preview-name is-empty" id="ownerPreviewName">홍길동 님의 예배노트</div>' +
        '<div class="welcome-preview-sub">말씀을 기록하고, 본문을 곁에 두세요.</div>' +
      '</div>' +
      '<form id="ownerForm" novalidate>' +
        '<label class="field welcome-field"><span class="field-label">이름</span>' +
          '<input class="field-control welcome-input" id="ownerNameInput" type="text" maxlength="20" autocomplete="name" placeholder="예: 홍길동" value="' + esc(current) + '" aria-label="이름"></label>' +
        '<div class="welcome-error" id="ownerError" hidden></div>' +
        '<p class="welcome-hint">예시 · <b>홍길동 님의 예배노트</b>처럼 표시됩니다.' + (isWelcome ? '' : ' 이름을 비우고 저장하면 ‘나의 예배노트’로 표시됩니다.') + '</p>' +
        '<div class="welcome-actions">' +
          (isWelcome ? '<button type="button" class="btn btn-soft" data-action="welcome-skip">나중에 할게요</button>' : '<button type="button" class="btn btn-soft" data-action="modal-close">취소</button>') +
          '<button type="submit" class="btn btn-primary">' + (isWelcome ? '내 예배노트 시작하기' : '저장') + icon('arrowRight') + '</button>' +
        '</div>' +
      '</form>' +
    '</div></div>';
    const form = $('#ownerForm');
    if (form) form.addEventListener('submit', e => { e.preventDefault(); saveOwnerFromModal(); });
    const input = $('#ownerNameInput');
    if (input) {
      updateOwnerPreview();
      requestAnimationFrame(() => { try { input.focus(); if (current) input.select(); } catch (e) {} });
    }
  }
  function saveOwnerFromModal() {
    const input = $('#ownerNameInput');
    if (!input) return;
    const isWelcome = state.modalKind === 'welcome';
    const name = input.value.trim().replace(/\s+/g, ' ').slice(0, 20);
    if (isWelcome && !name) {
      const err = $('#ownerError');
      if (err) { err.hidden = false; err.textContent = '이름을 입력하거나 ‘나중에 할게요’를 눌러 주세요.'; }
      input.classList.remove('shake'); void input.offsetWidth; input.classList.add('shake');
      input.focus();
      return;
    }
    state.prefs.ownerName = name;
    state.prefs.ownerPrompted = true;
    savePrefs();
    state.modalKind = null;
    closeModal();
    updateOwnerUI();
    showToast(name ? (isWelcome ? name + ' 님, 환영합니다' : '이름을 저장했습니다') : '이름을 비웠습니다');
  }
  function skipWelcome() {
    state.prefs.ownerPrompted = true;
    savePrefs();
    state.modalKind = null;
    closeModal();
    updateOwnerUI();
  }

  function applyVerseSize() {
    const idx = clamp(Number.isFinite(Number(state.prefs.verseSize)) ? Number(state.prefs.verseSize) : 2, 0, VERSE_SIZES.length - 1);
    state.prefs.verseSize = idx;
    document.documentElement.style.setProperty('--verse-size', VERSE_SIZES[idx] + 'px');
    const dec = $('#fontDec'), enc = $('#fontEnc');
    if (dec) dec.disabled = idx <= 0;
    if (enc) enc.disabled = idx >= VERSE_SIZES.length - 1;
  }
  function changeFont(delta) {
    const idx = clamp((Number.isFinite(Number(state.prefs.verseSize)) ? Number(state.prefs.verseSize) : 2) + delta, 0, VERSE_SIZES.length - 1);
    state.prefs.verseSize = idx; savePrefs(); applyVerseSize();
  }

  function applySplitPrefs() {
    const ratio = clamp(Number(state.prefs.noteRatio) || 0.46, 0.3, 0.68);
    state.prefs.noteRatio = ratio;
    if (els.split) els.split.style.setProperty('--note-ratio', ratio);
    if (els.split) els.split.classList.toggle('flipped', !!state.prefs.flipped);
    if (els.btnFlip) els.btnFlip.setAttribute('aria-pressed', state.prefs.flipped ? 'true' : 'false');
    if (els.divider) els.divider.setAttribute('aria-valuenow', Math.round(ratio * 100));
  }
  function toggleFlip() {
    state.prefs.flipped = !state.prefs.flipped;
    savePrefs(); applySplitPrefs();
    showToast(state.prefs.flipped ? '말씀 창을 왼쪽으로 옮겼어요' : '말씀 창을 오른쪽으로 옮겼어요');
  }

  function updateMobilePane() {
    if (!els.viewEditor) return;
    els.viewEditor.dataset.mobile = state.ui.mobilePane;
    if (els.mobNote) els.mobNote.classList.toggle('active', state.ui.mobilePane === 'note');
    if (els.mobViewer) els.mobViewer.classList.toggle('active', state.ui.mobilePane === 'viewer');
  }

  /* ------------------------------------------------------------
     Navigation
  ------------------------------------------------------------ */
  function updateNav() {
    if (!els.navCountNotes) return;
    $$('.side-nav .nav-item').forEach(b => {
      const n = b.dataset.nav;
      const active = (state.view === 'dash' && n === 'dash') || (state.view === 'home' && n === 'notes') || (state.view === 'library' && n === state.libraryKind);
      b.classList.toggle('active', active);
    });
    els.navCountNotes.textContent = state.notes ? state.notes.length : 0;
    els.navCountHymns.textContent = state.hymns ? hymnReadyCount() : 0;
    els.navCountReadings.textContent = state.readings ? Object.keys(state.readings).length : 0;
  }


  /* ------------------------------------------------------------
     메인 대시보드 — 앱을 열면 가장 먼저 보이는 화면
     찬송가·교독문 번호를 넣으면 노트 없이 바로 크게 보기
  ------------------------------------------------------------ */
  function hymnReadyCount() {
    let n = 0;
    for (let i = 1; i <= HYMN_MAX; i++) {
      const k = String(i);
      const h = state.hymns[k];
      if (getPhotos('hymn', k).length || (h && !h.example && (h.lyrics || h.title))) n++;
    }
    return n;
  }
  function readingNumbersAvailable() {
    const set = new Set(Object.keys(state.readings).filter(k => /^\d+$/.test(k)));
    Object.keys(state.photos.reading || {}).forEach(k => { if (getPhotos('reading', k).length) set.add(k); });
    return Array.from(set).sort((a, b) => Number(a) - Number(b));
  }
  function recentList(kind) {
    const key = kind === 'reading' ? 'recentReadings' : 'recentHymns';
    return Array.isArray(state.prefs[key]) ? state.prefs[key].filter(n => /^\d{1,3}$/.test(String(n))).map(String) : [];
  }
  function pushRecent(kind, num) {
    const key = kind === 'reading' ? 'recentReadings' : 'recentHymns';
    state.prefs[key] = [String(num)].concat(recentList(kind).filter(n => n !== String(num))).slice(0, 8);
    savePrefs();
  }
  function dashFindCardHTML(kind) {
    const isHymn = kind === 'hymn';
    const label = isHymn ? '찬송가' : '교독문';
    const recents = recentList(kind);
    const lyricN = lyricsCount();
    const status = isHymn
      ? '가사 ' + lyricN + ' / ' + HYMN_MAX + '장 준비됨'
      : '교독문 ' + readingNumbersAvailable().length + '편 준비됨';
    const q = state.dashQuery && state.dashQuery.kind === kind ? state.dashQuery.q : '';
    const results = q ? dashSearch(kind, q) : null;
    const readingPicks = !isHymn ? readingNumbersAvailable().slice(0, 40).map(n => {
      const r = state.readings[n];
      return '<button type="button" class="dash-chip" data-action="worship-open" data-kind="reading" data-number="' + esc(n) + '"><b>' + esc(n) + '</b>' + (r && r.title ? ' ' + esc(r.title) : '') + '</button>';
    }).join('') : '';
    return '<form class="dash-find-card is-' + kind + '" data-kind="' + kind + '" id="dashFind' + (isHymn ? 'Hymn' : 'Reading') + '">' +
      '<div class="dash-find-head">' +
        '<span class="dash-find-icon">' + icon(isHymn ? 'music' : 'users') + '</span>' +
        '<div><h2>' + label + ' 찾기</h2><p class="fine">' + status + '</p></div>' +
      '</div>' +
      '<div class="dash-find-row">' +
        '<input class="dash-find-input" id="dashInput' + (isHymn ? 'Hymn' : 'Reading') + '" type="search" maxlength="40" autocomplete="off" enterkeyhint="go" value="' + esc(q) + '" placeholder="' + (isHymn ? '번호 또는 가사' : '번호 또는 제목') + '" aria-label="' + label + ' 번호 또는 ' + (isHymn ? '가사' : '제목') + '">' +
        '<button type="submit" class="btn btn-primary dash-find-go">' + icon('arrowRight') + '<span>크게 보기</span></button>' +
      '</div>' +
      (results ? dashResultsHTML(kind, q, results) : '') +
      (isHymn && lyricN < HYMN_MAX ? '<div class="dash-import"><span>' + (lyricN ? '가사가 아직 ' + (HYMN_MAX - lyricN) + '장 비어 있어요.' : '가사 자료 파일을 한 번 불러오면 645장 가사가 이 기기에 들어옵니다.') + '</span><button type="button" class="btn btn-soft btn-sm" data-action="lyrics-import">' + icon('upload') + ' 가사 파일 불러오기</button></div>' : '') +
      (recents.length ? '<div class="dash-recent"><span class="fine">최근</span>' + recents.map(n => '<button type="button" class="dash-chip" data-action="worship-open" data-kind="' + kind + '" data-number="' + esc(n) + '">' + esc(n) + '</button>').join('') + '</div>' : '') +
      (!isHymn && readingPicks ? '<details class="dash-reading-list"><summary>교독문 목록 보기</summary><div class="dash-chips-wrap">' + readingPicks + '</div></details>' : '') +
    '</form>';
  }
  function renderDash() {
    if (!els.viewDash) return;
    const recentNotes = state.notes.slice().sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)).slice(0, 3);
    els.viewDash.querySelector('.view-inner').innerHTML =
      '<header class="home-header dash-header">' +
        '<div class="home-heading">' +
          '<button class="eyebrow owner-eyebrow" data-action="edit-owner" title="예배노트 주인 이름 바꾸기"><span>' + esc(ownerDisplayName()) + '</span></button>' +
          '<h1>오늘의 예배</h1>' +
          '<p>' + esc(fmtDateKR(todayISO())) + '</p>' +
        '</div>' +
        '<div class="home-actions">' +
          '<button class="icon-btn" data-action="app-reload" aria-label="새로고침" title="새로고침">' + icon('reload') + '</button>' +
          '<button class="icon-btn" data-action="toggle-theme" data-theme-toggle aria-label="테마 전환" title="테마 전환">' + icon(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon') + '</button>' +
        '</div>' +
      '</header>' +
      '<div class="dash-find">' + dashFindCardHTML('hymn') + dashFindCardHTML('reading') + '</div>' +
      '<div class="dash-quick">' +
        '<button class="dash-quick-btn" data-action="new-note">' + icon('edit') + '<span>새 설교노트</span></button>' +
        '<button class="dash-quick-btn" data-action="nav-notes">' + icon('book') + '<span>설교노트 전체</span><em>' + state.notes.length + '</em></button>' +
        '<button class="dash-quick-btn" data-action="quick-jump">' + icon('search') + '<span>성경 찾기</span></button>' +
        '<button class="dash-quick-btn" data-action="nav-library" data-kind="hymns">' + icon('music') + '<span>찬송가 보관함</span></button>' +
        '<button class="dash-quick-btn" data-action="nav-library" data-kind="readings">' + icon('users') + '<span>교독문 보관함</span></button>' +
      '</div>' +
      '<section class="dash-notes">' +
        '<div class="dash-sec-head"><h2>최근 설교노트</h2><button class="btn btn-soft btn-sm" data-action="nav-notes">전체 보기 ' + icon('arrowRight') + '</button></div>' +
        (recentNotes.length ? '<div class="note-grid">' + recentNotes.map(noteCardHTML).join('') + '</div>'
          : '<div class="empty-state"><h3>아직 설교노트가 없어요</h3><p>예배가 시작되면 새 설교노트를 열어 보세요.</p></div>') +
      '</section>';
    applyTheme();
  }
  function lyricsCount() {
    let n = 0;
    for (let i = 1; i <= HYMN_MAX; i++) { const h = state.hymns[String(i)]; if (h && !h.example && h.lyrics) n++; }
    return n;
  }
  function normSearch(t) { return String(t || '').replace(/[\s.,!?·'"“”‘’()\-~]/g, '').replace(/\d+절|후렴|아멘/g, '').toLowerCase(); }
  function dashSearch(kind, q) {
    const nq = normSearch(q);
    if (!nq) return [];
    const out = [];
    if (kind === 'hymn') {
      for (let i = 1; i <= HYMN_MAX; i++) {
        const h = state.hymns[String(i)]; if (!h || h.example) continue;
        const inTitle = normSearch(h.title).includes(nq);
        let line = '';
        if (!inTitle) {
          line = String(h.lyrics || '').split('\n').find(l => normSearch(l).includes(nq)) || '';
          if (!line && !normSearch(h.lyrics).includes(nq)) continue;
        }
        out.push({ n: String(i), title: h.title || ('찬송가 ' + i), line: line, rank: inTitle ? 0 : 1 });
      }
    } else {
      readingNumbersAvailable().forEach(n => {
        const r = state.readings[n]; if (!r) return;
        const inTitle = normSearch(r.title).includes(nq);
        let line = '';
        if (!inTitle) {
          line = String(r.text || '').split('\n').find(l => normSearch(l).includes(nq)) || '';
          if (!line) return;
          line = line.replace(/^[가-힣]+\s*[:：]\s*/, '');
        }
        out.push({ n: n, title: r.title || ('교독문 ' + n), line: line, rank: inTitle ? 0 : 1 });
      });
    }
    out.sort((a, b) => a.rank - b.rank || Number(a.n) - Number(b.n));
    return out;
  }
  function dashResultsHTML(kind, q, results) {
    const unit = kind === 'hymn' ? '장' : '번';
    const shown = results.slice(0, 30);
    return '<div class="dash-results">' +
      '<div class="dash-results-head"><span>"' + esc(q) + '" 찾은 결과 <b>' + results.length + '</b>개' + (results.length > shown.length ? ' (앞의 ' + shown.length + '개)' : '') + '</span>' +
      '<button type="button" class="btn btn-soft btn-sm" data-action="dash-search-clear" data-kind="' + kind + '">지우기</button></div>' +
      (shown.length ? shown.map(r =>
        '<button type="button" class="dash-result" data-action="worship-open" data-kind="' + kind + '" data-number="' + esc(r.n) + '">' +
          '<b class="dash-result-num">' + esc(r.n) + unit + '</b>' +
          '<span class="dash-result-text"><span class="dash-result-title">' + esc(r.title) + '</span>' + (r.line ? '<span class="dash-result-line">' + esc(r.line) + '</span>' : '') + '</span>' +
        '</button>').join('') : '<p class="fine dash-results-none">찾은 ' + (kind === 'hymn' ? '찬송가' : '교독문') + '가 없어요. 띄어쓰기 없이 몇 글자만 넣어 보세요.</p>') +
    '</div>';
  }
  function dashSubmit(kind) {
    const inp = $(kind === 'reading' ? '#dashInputReading' : '#dashInputHymn');
    const raw = String(inp ? inp.value : '').trim();
    if (raw && !/^\d{1,3}$/.test(raw)) {
      state.dashQuery = { kind: kind, q: raw.slice(0, 40) };
      renderDash();
      const again = $(kind === 'reading' ? '#dashInputReading' : '#dashInputHymn');
      if (again && !isNarrow()) again.focus();
      return;
    }
    state.dashQuery = null;
    const num = parseNumList(raw)[0] || '';
    if (!num) { showToast('번호나 가사를 입력해 주세요'); if (inp) inp.focus(); return; }
    if (kind === 'hymn' && Number(num) > HYMN_MAX) { showToast('찬송가는 1~' + HYMN_MAX + '장입니다'); return; }
    if (inp) inp.value = '';
    openWorship(kind, num);
  }

  /* ---------- 크게 보기 (예배 화면) ---------- */
  function worshipStepTarget(kind, num, dir) {
    if (kind === 'hymn') {
      const n = clamp(Number(num) + dir, 1, HYMN_MAX);
      return n === Number(num) ? '' : String(n);
    }
    const list = readingNumbersAvailable();
    if (!list.length) return '';
    const cur = Number(num);
    if (dir > 0) { const nx = list.find(n => Number(n) > cur); return nx || ''; }
    const pv = list.filter(n => Number(n) < cur); return pv.length ? pv[pv.length - 1] : '';
  }
  function openWorship(kind, num) {
    kind = kind === 'reading' ? 'reading' : 'hymn';
    num = String(num);
    state.worship = { kind: kind, number: num, fill: !!(state.worship && state.worship.fill) };
    pushRecent(kind, num);
    renderWorship();
    try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e) {}
  }
  function closeWorship() {
    state.worship = null;
    const root = $('#worshipRoot');
    if (root) root.innerHTML = '';
    document.documentElement.classList.remove('worship-open');
    if (state.view === 'dash') renderDash();
  }
  function stepWorship(dir) {
    const w = state.worship; if (!w) return;
    const nx = worshipStepTarget(w.kind, w.number, dir);
    if (!nx) { showToast(dir > 0 ? '마지막 번호예요' : '첫 번호예요'); return; }
    openWorship(w.kind, nx);
  }
  function renderWorship() {
    const w = state.worship; if (!w) return;
    let root = $('#worshipRoot');
    if (!root) { root = document.createElement('div'); root.id = 'worshipRoot'; document.body.appendChild(root); }
    const isHymn = w.kind === 'hymn';
    const label = isHymn ? '찬송가' : '교독문';
    const unit = isHymn ? '장' : '번';
    const num = w.number;
    const item = isHymn ? state.hymns[num] : state.readings[num];
    const photos = getPhotos(w.kind, num);
    const title = item && item.title ? item.title : '';
    let body = '';
    if (photos.length) {
      body += photos.map((p, i) => {
        const ar = (p.width && p.height) ? (p.width / p.height) : 1.2;
        return '<img class="worship-img" src="' + p.dataUrl + '" style="--ar:' + ar.toFixed(4) + '" alt="' + label + ' ' + esc(num) + unit + ' ' + (i + 1) + '" data-action="worship-fill" draggable="false">';
      }).join('');
    }
    if (isHymn && item && item.lyrics && !item.example) body += '<div class="worship-text hymn-lyrics">' + renderLyrics(item.lyrics) + '</div>';
    if (!isHymn && item && item.text) {
      const roleNames = { leader: '인도자', people: '회중', all: '다같이', plain: '' };
      body += '<div class="worship-text worship-reading">' + parseReadingLines(item.text).map(x =>
        '<div class="rr-line ' + x.role + '"><span class="rr-role">' + roleNames[x.role] + '</span><p class="rr-text">' + esc(x.text) + '</p></div>').join('') + '</div>';
    }
    if (!body) {
      body = '<div class="worship-empty"><h3>' + label + ' ' + esc(num) + unit + '은 아직 없어요</h3><p>보관함에서 사진을 찍거나 ' + (isHymn ? '가사' : '본문') + '를 넣어 두면 여기서 바로 볼 수 있어요.</p>' +
        '<button class="btn btn-primary" data-action="worship-fill-empty">' + icon('camera') + ' 사진으로 채우기</button></div>';
    }
    const prev = worshipStepTarget(w.kind, num, -1), next = worshipStepTarget(w.kind, num, 1);
    root.innerHTML = '<div class="worship' + (w.fill ? ' is-fill' : '') + '" role="dialog" aria-modal="true" aria-label="' + label + ' ' + esc(num) + unit + ' 크게 보기">' +
      '<header class="worship-bar">' +
        '<button class="btn btn-soft btn-sm" data-action="worship-close">' + icon('chevronLeft') + ' 닫기</button>' +
        '<button class="icon-btn sm" data-action="worship-home" aria-label="메인화면(홈)으로" title="메인화면">' + icon('home') + '</button>' +
        '<div class="worship-title"><span class="eyebrow">' + label + '</span><b>' + esc(num) + unit + '</b>' + (title ? '<span class="worship-sub">' + esc(title) + '</span>' : '') + '</div>' +
        '<form class="worship-jump" id="worshipJump"><input class="field-control" id="worshipJumpInput" inputmode="numeric" pattern="[0-9]*" maxlength="3" autocomplete="off" enterkeyhint="go" placeholder="번호" aria-label="다른 ' + label + ' 번호"><button type="submit" class="btn btn-soft btn-sm">이동</button></form>' +
        '<div class="worship-steps">' +
          '<button class="icon-btn" data-action="worship-step" data-dir="-1"' + (prev ? '' : ' disabled') + ' aria-label="이전 ' + label + '" title="이전 (←)">' + icon('chevronLeft') + '</button>' +
          '<button class="icon-btn" data-action="worship-step" data-dir="1"' + (next ? '' : ' disabled') + ' aria-label="다음 ' + label + '" title="다음 (→)">' + icon('chevronRight') + '</button>' +
        '</div>' +
      '</header>' +
      '<div class="worship-body" id="worshipBody">' + body + '</div>' +
    '</div>';
    document.documentElement.classList.add('worship-open');
    const b = $('#worshipBody'); if (b) b.scrollTop = 0;
  }

  function setView(view) {
    state.view = view;
    els.app.dataset.view = view;
    els.app.classList.toggle('editor-open', view === 'editor');
    els.viewHome.hidden = view !== 'home';
    if (els.viewDash) els.viewDash.hidden = view !== 'dash';
    els.viewLibrary.hidden = view !== 'library';
    els.viewEditor.hidden = view !== 'editor';
    if (view === 'home') renderHome();
    else if (view === 'library') renderLibrary();
    else if (view === 'dash') renderDash();
    updateNav();
  }

  function goHome() {
    if (state.view === 'editor') flushSave();
    state.currentNoteId = null;
    setView('home');
  }

  function openLibrary(kind) {
    if (state.view === 'editor') flushSave();
    state.libraryKind = kind === 'readings' ? 'readings' : 'hymns';
    setView('library');
    updateNav();
  }

  /* ------------------------------------------------------------
     Home view
  ------------------------------------------------------------ */
  function getFilteredNotes() {
    const q = state.search.trim().toLowerCase();
    const f = state.prefs.homeFilter || '전체';
    return state.notes.filter(n => {
      if (f !== '전체' && n.service !== f) return false;
      if (!q) return true;
      const hay = [
        n.title, n.preacher, n.body, n.scripture, n.service,
        (n.hymns || []).join(' '), '찬송가 ' + (n.hymns || []).join(' '),
        (n.readings || []).join(' '), '교독문 ' + (n.readings || []).join(' ')
      ].join('\n').toLowerCase();
      return hay.includes(q);
    }).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || (b.updatedAt || 0) - (a.updatedAt || 0));
  }

  function noteCardHTML(n) {
    const refs = getNoteRefs(n);
    const pills = refs.slice(0, 4).map(r => '<span class="ref-pill sm">' + icon('book') + esc(refShort(r)) + '</span>').join('') +
      (refs.length > 4 ? '<span class="ref-pill sm">+' + (refs.length - 4) + '</span>' : '');
    const snippet = String(n.body || '').replace(/\s+/g, ' ').trim().slice(0, 170);
    const metaChips =
      ((n.hymns && n.hymns.length) ? '<span class="meta-chip">' + icon('music') + '찬송가 ' + esc(n.hymns.join(' · ')) + '</span>' : '') +
      ((n.readings && n.readings.length) ? '<span class="meta-chip">' + icon('users') + '교독문 ' + esc(n.readings.join(' · ')) + '</span>' : '');
    return '<article class="note-card" data-action="open-note" data-id="' + esc(n.id) + '" data-service="' + esc(n.service || '기타') + '" tabindex="0" role="button" aria-label="' + esc((n.title || '제목 없는 노트') + ' 열기') + '">' +
      '<div class="card-top">' +
        '<div class="card-top-left"><span class="service-badge">' + esc(n.service || '기타') + '</span><span class="card-date">' + esc(fmtDateKR(n.date)) + '</span></div>' +
        '<button class="icon-btn plain card-delete" data-action="delete-note-ask" data-id="' + esc(n.id) + '" aria-label="노트 삭제" title="삭제">' + icon('trash') + '</button>' +
      '</div>' +
      '<h3 class="card-title">' + esc(n.title || '제목 없는 노트') + '</h3>' +
      (n.preacher ? '<p class="card-preacher">' + icon('user') + esc(n.preacher) + '</p>' : '') +
      '<p class="card-snippet">' + esc(snippet || '아직 작성된 내용이 없습니다.') + '</p>' +
      '<div class="card-foot">' +
        (pills ? '<div class="card-refs">' + pills + '</div>' : '') +
        '<div class="card-bottom">' +
          '<div class="card-meta">' + metaChips + '</div>' +
          '<span class="card-go">' + icon('arrowRight') + '</span>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  const ADD_CARD_HTML = '<button class="note-card add-card" data-action="new-note">' +
    '<span class="add-card-icon">' + icon('plus') + '</span>' +
    '<span class="add-card-title">새 설교노트 시작</span>' +
    '<span class="add-card-sub">오늘의 말씀을 기록해 보세요</span>' +
  '</button>';

  function renderHome() {
    if (!state.notes) return;
    const serviceNames = allServiceNames();
    const counts = { '전체': state.notes.length };
    serviceNames.forEach(s => { counts[s] = state.notes.filter(n => n.service === s).length; });
    let curFilter = state.prefs.homeFilter || '전체';
    if (curFilter !== '전체' && !serviceNames.includes(curFilter)) curFilter = '전체';
    els.filterPills.innerHTML = ['전체'].concat(serviceNames).map(s =>
      '<button class="filter-pill' + (curFilter === s ? ' active' : '') + '" data-action="filter" data-service="' + esc(s) + '" role="tab" aria-selected="' + (curFilter === s) + '">' + esc(s) + '<span class="count">' + counts[s] + '</span></button>'
    ).join('');

    if (els.homeSearch.value !== state.search) els.homeSearch.value = state.search;
    els.searchClear.hidden = !state.search;

    const filtered = getFilteredNotes();
    if (state.notes.length === 0) {
      els.noteGrid.innerHTML = '';
      els.homeEmpty.hidden = false;
      els.homeEmpty.innerHTML = '<div class="empty-state"><div class="empty-art">' + icon('book') + '</div><h3>첫 설교노트를 시작해 보세요</h3><p>예배 때 들은 말씀을 기록하고, 본문 구절을 적으면 곁의 말씀 창에 바로 나타납니다.</p><div class="empty-chips"><button class="btn btn-primary" data-action="new-note">' + icon('plus') + ' 새 설교노트</button></div></div>';
    } else if (filtered.length === 0) {
      els.noteGrid.innerHTML = '';
      els.homeEmpty.hidden = false;
      els.homeEmpty.innerHTML = '<div class="empty-state"><div class="empty-art">' + icon('search') + '</div><h3>조건에 맞는 노트가 없어요</h3><p>다른 검색어를 입력하거나 필터를 초기화해 보세요.</p><div class="empty-chips"><button class="btn btn-ghost btn-sm" data-action="clear-filters">검색·필터 초기화</button></div></div>';
    } else {
      els.homeEmpty.hidden = true;
      els.homeEmpty.innerHTML = '';
      const q = state.search.trim();
      let html = filtered.map(noteCardHTML).join('');
      if (!q && curFilter === '전체') html += ADD_CARD_HTML;
      els.noteGrid.innerHTML = html;
    }
  }

  function askDeleteNote(id) {
    const n = state.notes.find(x => x.id === id);
    if (!n) return;
    openConfirm({
      title: '노트를 삭제할까요?',
      message: '"' + (n.title || '제목 없는 노트') + '" 노트를 삭제합니다. 삭제한 노트는 되돌릴 수 없습니다.',
      confirmText: '삭제',
      danger: true,
      onConfirm: () => {
        state.notes = state.notes.filter(x => x.id !== id);
        saveJSON(K.notes, state.notes);
        if (state.currentNoteId === id) state.currentNoteId = null;
        renderHome(); updateNav();
        showToast('노트를 삭제했습니다');
      }
    });
  }

  /* ------------------------------------------------------------
     Editor — open / fill / save
  ------------------------------------------------------------ */
  function curNote() {
    if (!state.currentNoteId || !state.notes) return null;
    return state.notes.find(n => n.id === state.currentNoteId) || null;
  }

  function autoGrow() {
    const ta = els.noteBody;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = Math.max(ta.scrollHeight, 360) + 'px';
  }
  function updateWordCount() {
    if (!els.wordCount || !els.noteBody) return;
    els.wordCount.textContent = els.noteBody.value.trim().length.toLocaleString('ko-KR') + '자';
  }

  function setSaveState(s) {
    state.ui.saveState = s;
    if (!els.saveState) return;
    if (s === 'saving') {
      els.saveState.classList.add('saving');
      els.saveState.innerHTML = icon('reset', 'ic spin') + '<span>저장 중…</span>';
    } else {
      els.saveState.classList.remove('saving');
      els.saveState.innerHTML = icon('check') + '<span>저장됨</span>';
    }
  }
  function scheduleSave() {
    const note = curNote();
    if (!note) return;
    note.updatedAt = Date.now();
    setSaveState('saving');
    clearTimeout(state.saveTimer);
    state.saveTimer = setTimeout(() => {
      state.saveTimer = null;
      saveJSON(K.notes, state.notes);
      if (state.view === 'editor') setSaveState('saved');
    }, 420);
  }
  function flushSave() {
    if (state.saveTimer) { clearTimeout(state.saveTimer); state.saveTimer = null; }
    if (state.notes) saveJSON(K.notes, state.notes);
    if (state.view === 'editor') setSaveState('saved');
  }

  function newNote() {
    flushSave();
    const now = Date.now();
    const d = new Date();
    const nowTime = pad(d.getHours()) + ':' + pad(d.getMinutes());
    const dateStr = todayISO();
    const note = {
      id: uid(), title: '', date: dateStr, time: '',
      service: suggestServiceFromDateTime(dateStr, nowTime) || '주일예배', serviceManual: false,
      preacher: '', scripture: '', hymns: [], readings: [], body: '', createdAt: now, updatedAt: now
    };
    state.notes.push(note);
    saveJSON(K.notes, state.notes);
    openNote(note.id, { focusTitle: true });
    if (note.service !== '주일예배') showToast('날짜·시간에 맞춰 예배 구분을 ' + note.service + '로 선택했어요');
  }

  function openNote(id, opts) {
    opts = opts || {};
    const note = state.notes.find(n => n.id === id);
    if (!note) return;
    if (state.view === 'editor' && state.currentNoteId !== id) flushSave();
    state.currentNoteId = id;
    state.ui.tab = 'bible';
    state.ui.manualRef = null;
    state.ui.lookupRefs = null;
    state.ui.lookupError = ''; state.ui.lookupValue = '';
    state.ui.editingHymn = null; state.ui.editingReading = null;
    state.ui.editDraft = null;
    state.ui.addingHymn = false; state.ui.addingReading = false;
    state.ui.photoMenu = null;
    clearTimeout(state.pullTimers.hymns); clearTimeout(state.pullTimers.readings);
    state.pullTimers.hymns = null; state.pullTimers.readings = null;
    state.ui.pulledHymns = (note.hymns || []).slice();
    state.ui.pulledReadings = (note.readings || []).slice();
    state.ui.mobilePane = 'note';
    state.ui.viewerSig = '';
    state.ui.justDetectedKey = null;
    const refs = getNoteRefs(note);
    state.ui.activeRef = refs[0] || null;
    state.ui.prevBodyKeys = new Set(scanRefs(note.body || '', { allowWhole: false }).map(r => r.key));
    state.ui.prevScriptureKeys = new Set(scanRefs(note.scripture || '', { allowWhole: true, requireBoundary: false }).map(r => r.key));
    state.prefs.lastNoteId = id; savePrefs();
    fillEditorFields(note);
    setSaveState('idle');
    setView('editor');
    applySplitPrefs();
    applyVerseSize();
    updateMobilePane();
    renderDetectBar();
    renderViewer(true);
    if (els.noteScroll) els.noteScroll.scrollTop = 0;
    if (opts.focusTitle) requestAnimationFrame(() => { focusNoteField('noteTitle'); });
  }

  function fillServiceOptions(selected) {
    if (!els.noteService) return;
    const names = allServiceNames();
    if (selected && !names.includes(selected)) names.push(selected);
    els.noteService.innerHTML = names.map(s => '<option value="' + esc(s) + '">' + esc(s) + '</option>').join('');
    els.noteService.value = selected && names.includes(selected) ? selected : '기타';
  }

  /* 날짜·시간으로 예배 구분 추론 (특수일 우선 → 시간대 → 요일) */
  function suggestServiceFromDateTime(dateStr, timeStr) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || ''));
    if (!m) return '';
    const y = Number(m[1]), mo = Number(m[2]), da = Number(m[3]);
    if (mo === 12 && da === 25) return '성탄예배';
    if (mo === 1 && da === 1) return '새해예배';
    const tm = /^(\d{1,2}):(\d{2})/.exec(String(timeStr || ''));
    if (!tm) return '';
    const mins = Number(tm[1]) * 60 + Number(tm[2]);
    const dow = new Date(y, mo - 1, da).getDay();
    if (mins >= 270 && mins <= 450) return '새벽예배'; // 04:30 ~ 07:30
    if (dow === 0) {
      if (mins >= 451 && mins <= 629) return '주일 1부';   // 07:31 ~ 10:29
      if (mins >= 630 && mins <= 779) return '주일 2부';   // 10:30 ~ 12:59
      if (mins >= 780 && mins <= 1079) return '주일 오후'; // 13:00 ~ 17:59
      return '주일예배';
    }
    if (dow === 3) return '수요예배';
    if (dow === 4) return '목요예배';
    if (dow === 5) return '금요예배';
    if (dow === 6) return '토요예배';
    return '특별예배';
  }

  function updateServiceAutoHint(note) {
    const hint = document.getElementById('serviceAutoHint');
    if (!hint) return;
    const show = !!(note && !note.serviceManual && note.date && suggestServiceFromDateTime(note.date, note.time));
    hint.hidden = !show;
    if (show) { hint.textContent = '자동 선택'; hint.title = '날짜·시간으로 예배 구분을 자동 선택했습니다 (예배 구분을 직접 고르면 더 이상 바뀌지 않아요)'; }
  }

  /* 날짜·시간 변경 시 — 사용자가 직접 고른 적 없는 노트(serviceManual:false)만 자동 반영 */
  function applyAutoService(announce) {
    const note = curNote();
    if (!note || note.serviceManual) { updateServiceAutoHint(note); return false; }
    const guess = suggestServiceFromDateTime(note.date, note.time);
    updateServiceAutoHint(note);
    if (!guess) return false;
    if (note.service !== guess) {
      note.service = guess;
      if (els.noteService) { fillServiceOptions(guess); els.noteService.value = guess; }
      if (announce) showToast('날짜·시간에 맞춰 예배 구분을 ' + guess + '로 선택했어요');
      return true;
    }
    return false;
  }

  function syncTimePlaceholder() {
    if (!els.noteTimeField) return;
    const has = TIME_RE.test(String(els.noteTime ? els.noteTime.value : ''));
    els.noteTimeField.classList.toggle('has-value', has);
  }

  function fillEditorFields(note) {
    els.noteTitle.value = note.title || '';
    els.noteDate.value = note.date || todayISO();
    if (els.noteDateDisplay) els.noteDateDisplay.textContent = fmtDateShort(els.noteDate.value);
    if (els.noteTime) els.noteTime.value = TIME_RE.test(String(note.time || '')) ? note.time : '';
    syncTimePlaceholder();
    fillServiceOptions(note.service);
    updateServiceAutoHint(note);
    els.notePreacher.value = note.preacher || '';
    els.noteScripture.value = note.scripture || '';
    els.noteHymns.value = (note.hymns || []).join(', ');
    els.noteReadings.value = (note.readings || []).join(', ');
    els.noteBody.value = note.body || '';
    els.crumbTitle.textContent = note.title || '새 노트';
    updateWordCount();
    requestAnimationFrame(() => { autoGrow(); });
  }

  /* ------------------------------------------------------------
     Editor — live verse detection
  ------------------------------------------------------------ */
  function renderDetectBar() {
    const note = curNote();
    if (!note || !els.detectPills) return;
    const refs = getNoteRefs(note);
    const activeKey = state.ui.activeRef && state.ui.activeRef.key;
    if (!refs.length) {
      els.detectPills.innerHTML = '<span class="detect-empty">본문 구절을 적으면 여기에 나타납니다 · 예: 요3:16, 대하 3:17</span>';
      updateDetectToggle(0);
      return;
    }
    els.detectPills.innerHTML = refs.map(r => {
      const cls = 'ref-pill' + (r.key === activeKey ? ' active' : '') + (r.key === state.ui.justDetectedKey ? ' just-new' : '');
      return '<button class="' + cls + '" data-action="select-ref" data-key="' + esc(r.key) + '" title="' + esc(refFull(r)) + '">' + icon('book') + esc(refShort(r)) + '</button>';
    }).join('');
    updateDetectToggle(refs.length);
    // 새로 감지된 칩이 1줄 스크롤 범위 밖이면 가로 방향으로만 보이게 함 (v5)
    if (state.ui.justDetectedKey && !state.ui.chipWrap.detect) {
      const just = els.detectPills.querySelector('.just-new');
      if (just) {
        const c = just.getBoundingClientRect(), p = els.detectPills.getBoundingClientRect();
        if (c.right > p.right) els.detectPills.scrollLeft += c.right - p.right + 8;
        else if (c.left < p.left) els.detectPills.scrollLeft -= p.left - c.left + 8;
      }
    }
    state.ui.justDetectedKey = null;
  }

  /* 감지된 말씀 바 — 기본 1줄 가로 스크롤, 칩이 많을 때만 펼치기/접기 토글 (v5) */
  function updateDetectToggle(count) {
    const btn = document.getElementById('detectToggle');
    const open = !!state.ui.chipWrap.detect;
    if (els.detectPills) els.detectPills.classList.toggle('expanded', open && count > 0);
    if (!btn) return;
    btn.hidden = count <= 3;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.setAttribute('aria-label', (open ? '감지된 말씀 접기' : '감지된 말씀 펼치기') + ' (구절 ' + count + '개)');
    btn.innerHTML = (open ? '접기 ▴' : '펼치기 ▾') + ' <span class="chip-count">' + count + '</span>';
  }

  function pickRefNearCursor(refs, pos) {
    let before = null;
    for (const r of refs) { if (r.end <= pos + 1) before = r; }
    return before || refs[0] || null;
  }

  function onBodyInput() {
    const note = curNote();
    if (!note) return;
    note.body = els.noteBody.value;
    const bodyRefs = scanRefs(note.body, { allowWhole: false });
    const prevKeys = state.ui.prevBodyKeys || new Set();
    const newly = bodyRefs.filter(r => !prevKeys.has(r.key));
    const allRefs = getNoteRefs(note);

    if (newly.length) {
      const target = newly[newly.length - 1];
      state.ui.manualRef = null;
      state.ui.lookupRefs = null;
      state.ui.activeRef = target;
      state.ui.justDetectedKey = target.key;
      state.ui.tab = 'bible';
      state.ui.lookupError = '';
    } else if (!state.ui.manualRef) {
      const curKey = state.ui.activeRef && state.ui.activeRef.key;
      if (!allRefs.some(r => r.key === curKey)) {
        state.ui.activeRef = pickRefNearCursor(bodyRefs, els.noteBody.selectionStart || 0) || allRefs[0] || null;
      }
    }
    state.ui.prevBodyKeys = new Set(bodyRefs.map(r => r.key));
    autoGrow();
    updateWordCount();
    renderDetectBar();
    scheduleSave();
    renderViewer();
  }

  function onScriptureInput() {
    const note = curNote();
    if (!note) return;
    note.scripture = els.noteScripture.value;
    const sRefs = scanRefs(note.scripture, { allowWhole: true, requireBoundary: false });
    const prev = state.ui.prevScriptureKeys || new Set();
    const newly = sRefs.filter(r => !prev.has(r.key));
    const allRefs = getNoteRefs(note);
    if (newly.length) {
      const target = newly[0];
      state.ui.activeRef = target;
      state.ui.manualRef = null;
      state.ui.lookupRefs = null;
      state.ui.tab = 'bible';
      state.ui.lookupError = '';
      state.ui.justDetectedKey = target.key;
    } else if (!state.ui.manualRef) {
      const curKey = state.ui.activeRef && state.ui.activeRef.key;
      if (!allRefs.some(r => r.key === curKey)) state.ui.activeRef = sRefs[0] || allRefs[0] || null;
    }
    state.ui.prevScriptureKeys = new Set(sRefs.map(r => r.key));
    renderDetectBar();
    scheduleSave();
    renderViewer();
  }

  function onHymnsInput() {
    const note = curNote();
    if (!note) return;
    note.hymns = parseNumList(els.noteHymns.value);
    if (state.ui.editingHymn && !note.hymns.includes(state.ui.editingHymn)) { state.ui.editingHymn = null; state.ui.editDraft = null; }
    scheduleSave();
    renderViewer();
    scheduleAutoPull('hymns');
  }
  function onReadingsInput() {
    const note = curNote();
    if (!note) return;
    note.readings = parseNumList(els.noteReadings.value);
    if (state.ui.editingReading && !note.readings.includes(state.ui.editingReading)) { state.ui.editingReading = null; state.ui.editDraft = null; }
    scheduleSave();
    renderViewer();
    scheduleAutoPull('readings');
  }
  function scheduleAutoPull(kind) {
    const noteId = state.currentNoteId;
    clearTimeout(state.pullTimers[kind]);
    state.pullTimers[kind] = setTimeout(() => {
      state.pullTimers[kind] = null;
      if (state.view !== 'editor' || state.currentNoteId !== noteId) return;
      const note = curNote();
      if (!note) return;
      const cur = note[kind] || [];
      const pulledKey = kind === 'hymns' ? 'pulledHymns' : 'pulledReadings';
      const pulled = state.ui[pulledKey] || [];
      const newly = cur.filter(n => !pulled.includes(n));
      state.ui[pulledKey] = cur.slice();
      if (!newly.length) return;
      const num = newly[newly.length - 1];
      state.ui.tab = kind === 'hymns' ? 'hymn' : 'reading';
      state.ui.addingHymn = false; state.ui.addingReading = false;
      state.ui.editingHymn = null; state.ui.editingReading = null; state.ui.editDraft = null;
      state.ui.photoMenu = null;
      renderViewer(true);
      requestAnimationFrame(() => scrollToCard(kind === 'hymns' ? 'hymn-card' : 'reading-card', num));
    }, 430);
  }
  function syncHymnsInput() {
    const note = curNote();
    if (note && els.noteHymns) {
      els.noteHymns.value = (note.hymns || []).join(', ');
      state.ui.pulledHymns = (note.hymns || []).slice();
    }
  }
  function syncReadingsInput() {
    const note = curNote();
    if (note && els.noteReadings) {
      els.noteReadings.value = (note.readings || []).join(', ');
      state.ui.pulledReadings = (note.readings || []).slice();
    }
  }

  function setTab(tab) {
    if (!['bible', 'hymn', 'reading'].includes(tab)) return;
    if (tab !== state.ui.tab) {
      state.ui.editingHymn = null; state.ui.editingReading = null;
      state.ui.editDraft = null;
      state.ui.addingHymn = false; state.ui.addingReading = false;
      state.ui.photoMenu = null;
    }
    state.ui.tab = tab;
    state.ui.lookupError = '';
    renderViewer();
  }

  function selectRefByKey(key) {
    const note = curNote();
    if (!note) return;
    const all = getNoteRefs(note);
    const ref = all.find(r => r.key === key);
    if (!ref) return;
    state.ui.activeRef = ref;
    state.ui.manualRef = ref;
    if (state.ui.lookupRefs && !state.ui.lookupRefs.some(r => r.key === key)) state.ui.lookupRefs = null;
    state.ui.tab = 'bible';
    state.ui.lookupError = '';
    state.ui.lookupValue = '';
    if (isNarrow()) state.ui.mobilePane = 'viewer';
    updateMobilePane();
    renderDetectBar();
    renderViewer(true);
  }

  function applyRef(ref) {
    if (!ref) return;
    state.ui.activeRef = ref;
    state.ui.manualRef = ref;
    if (state.ui.lookupRefs && !state.ui.lookupRefs.some(r => r.key === ref.key)) state.ui.lookupRefs = null;
    state.ui.tab = 'bible';
    state.ui.lookupError = '';
    state.ui.lookupValue = '';
    if (isNarrow()) state.ui.mobilePane = 'viewer';
    updateMobilePane();
    renderDetectBar();
    renderViewer(true);
  }

  function applyLookup() {
    const input = $('#lookupInput');
    const val = (input ? input.value : state.ui.lookupValue) || '';
    const refs = parseLookupAll(val);
    if (!refs.length) {
      state.ui.lookupValue = val;
      state.ui.lookupError = val.trim()
        ? '구절을 찾을 수 없어요. 예: 요 3:16 · 시 23:1-6 · 요 3:16, 롬 8:28'
        : '성경 구절을 입력해 주세요. 예: 요 3:16';
      renderViewer(true);
      const again = $('#lookupInput');
      if (again) again.focus();
      return;
    }
    if (refs.length === 1) { state.ui.lookupRefs = null; applyRef(refs[0]); return; }
    state.ui.lookupRefs = refs;
    state.ui.manualRef = null;
    state.ui.activeRef = refs[0];
    state.ui.tab = 'bible';
    state.ui.lookupError = '';
    state.ui.lookupValue = '';
    if (isNarrow()) state.ui.mobilePane = 'viewer';
    updateMobilePane();
    renderDetectBar();
    renderViewer(true);
  }
  function showAllBibleRefs() {
    const note = curNote();
    state.ui.manualRef = null;
    state.ui.lookupRefs = null;
    const refs = note ? getNoteRefs(note) : [];
    state.ui.activeRef = refs[0] || null;
    state.ui.tab = 'bible';
    renderDetectBar();
    renderViewer(true);
  }
  function focusBibleKey(key) {
    const note = curNote();
    const list = bibleRefsToShow(note);
    const ref = list.find(r => r.key === key) || (note ? getNoteRefs(note).find(r => r.key === key) : null);
    if (ref) applyRef(ref);
  }

  function chapterStep(dir) {
    const ref = state.ui.activeRef;
    if (!ref || !state.bible) return;
    const book = state.bible.books[ref.b];
    const nc = ref.c + dir;
    if (nc < 1 || nc > book.chapters.length) return;
    applyRef(refWholeChapter(ref.b, nc));
  }
  function pickVerse(b, c, v) {
    if (!state.bible || !state.bible.books[b]) return;
    const ch = state.bible.books[b].chapters[c - 1];
    if (!ch || !ch[v - 1]) return;
    applyRef(refAt(b, c, v));
  }

  /* ------------------------------------------------------------
     Editor — viewer rendering
  ------------------------------------------------------------ */
  function renderViewer(force) {
    const note = curNote();
    if (!note || !els.viewerBody) return;

    const tabMap = { bible: els.tabBible, hymn: els.tabHymn, reading: els.tabReading };
    Object.keys(tabMap).forEach(k => {
      const b = tabMap[k]; if (!b) return;
      const on = state.ui.tab === k;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    if (els.hymnBadge) { els.hymnBadge.hidden = !(note.hymns && note.hymns.length); els.hymnBadge.textContent = (note.hymns || []).length; }
    if (els.readingBadge) { els.readingBadge.hidden = !(note.readings && note.readings.length); els.readingBadge.textContent = (note.readings || []).length; }

    const tab = state.ui.tab;
    const sigParts = [note.id, tab, state.ui.activeRef && state.ui.activeRef.key, state.ui.manualRef && state.ui.manualRef.key, state.ui.lookupError, state.bibleVersion];
    if (tab === 'bible') {
      sigParts.push(getNoteRefs(note).map(r => r.key).join('|'));
      sigParts.push((state.ui.lookupRefs || []).map(r => r.key).join('|'));
      sigParts.push(state.ui.chipWrap.viewer ? 'wrap1' : 'wrap0');
    }
    if (tab !== 'bible') {
      sigParts.push(note.hymns, note.readings, state.libVersion, state.photoVersion, state.ui.editingHymn, state.ui.editingReading, state.ui.addingHymn, state.ui.addingReading, state.ui.photoMenu, state.ui.editDraft);
    }
    const sig = JSON.stringify(sigParts);
    if (!force && sig === state.ui.viewerSig) return;
    state.ui.viewerSig = sig;

    let html = '';
    if (state.ui.tab === 'bible') html = bibleTabHTML(note);
    else if (state.ui.tab === 'hymn') html = hymnTabHTML(note);
    else html = readingTabHTML(note);
    els.viewerBody.innerHTML = html;
    els.viewerBody.scrollTop = 0;
    const ak = state.ui.activeRef && state.ui.activeRef.key;
    // 새로 감지된 구절(또는 머리에서 고른 구절)이 바뀌면 오른쪽 패널 안에서만 그 본문/칩으로 이동 (v5)
    if (state.ui.tab === 'bible' && ak) {
      if (!state.ui.chipWrap.viewer) {
        const row = els.viewerBody.querySelector('.bible-chip-row');
        const act = row ? (row.querySelector('.ref-pill.current') || row.querySelector('.ref-pill.active')) : null;
        if (row && act) {
          const ar = act.getBoundingClientRect(), rr = row.getBoundingClientRect();
          if (ar.right > rr.right) row.scrollLeft += ar.right - rr.right + 8;
          else if (ar.left < rr.left) row.scrollLeft -= rr.left - ar.left + 8;
        }
      }
      const multi = !state.ui.manualRef && !(state.ui.lookupRefs && state.ui.lookupRefs.length);
      if (multi && ak !== state.ui.renderedActiveKey) {
        let blk = null;
        try { blk = els.viewerBody.querySelector('.bible-block[data-key="' + CSS.escape(ak) + '"]'); } catch (e) { blk = null; }
        if (blk) {
          const vb = els.viewerBody;
          const top = blk.getBoundingClientRect().top - vb.getBoundingClientRect().top + vb.scrollTop - 8;
          vb.scrollTop = Math.max(0, top);
        }
      }
    }
    state.ui.renderedActiveKey = ak || '';
    applyVerseSize();
  }

  function bibleChipRowHTML(list, viewKey) {
    const open = !!state.ui.chipWrap.viewer;
    let html = '<div class="bible-chips">';
    html += '<div class="bible-chip-row' + (open ? ' expanded' : '') + '" role="group" aria-label="감지된 본문">';
    html += '<button type="button" class="ref-pill all-pill' + (viewKey === '__all__' ? ' active' : '') + '" data-action="bible-show-all" aria-pressed="' + (viewKey === '__all__') + '">전체 보기</button>';
    const curKey = state.ui.activeRef && state.ui.activeRef.key;
    html += list.map(r => {
      const focused = viewKey === r.key;
      const isCurrent = !focused && viewKey === '__all__' && curKey === r.key;
      return '<button type="button" class="ref-pill' + (focused ? ' active' : '') + (isCurrent ? ' current' : '') + '" data-action="bible-focus" data-key="' + esc(r.key) + '" title="' + esc(refFull(r)) + '로 집중해서 보기" aria-pressed="' + focused + '"' + (isCurrent ? ' aria-current="true"' : '') + '>' + icon('book') + esc(refShort(r)) + '</button>';
    }).join('');
    html += '</div>';
    if (list.length > 3) {
      html += '<button type="button" class="chip-toggle" data-action="toggle-chip-wrap" data-where="viewer" aria-expanded="' + (open ? 'true' : 'false') + '" aria-label="' + (open ? '본문 칩 접기' : '본문 칩 펼치기') + ' (구절 ' + list.length + '개)">' +
        (open ? '접기 ▴' : '펼치기 ▾') + ' <span class="chip-count">' + list.length + '</span></button>';
    }
    html += '</div>';
    return html;
  }
  function focusVersesOf(ref) {
    const book = state.bible.books[ref.b];
    const chVerses = book.chapters[ref.c - 1] || [];
    const out = [];
    if (ref.whole) chVerses.forEach((t, i) => out.push({ n: i + 1, t: t }));
    else for (let v = ref.v1; v <= ref.v2; v++) { if (chVerses[v - 1] != null) out.push({ n: v, t: chVerses[v - 1] }); }
    return out;
  }

  function bibleTabHTML(note) {
    const meta = state.bible.meta;
    const lookup = '<div class="lookup-wrap">' +
      '<div class="lookup-field">' + icon('search') +
        '<input id="lookupInput" type="text" inputmode="search" enterkeyhint="search" autocomplete="off" spellcheck="false" placeholder="성경 찾기 · 예: 요 3:16, 롬 8:28" value="' + esc(state.ui.lookupValue || '') + '" aria-label="성경 구절 찾기">' +
        '<span class="lookup-hint">↵</span>' +
      '</div>' +
      (state.ui.lookupError ? '<div class="lookup-error">' + esc(state.ui.lookupError) + '</div>' : '') +
    '</div>';

    const list = bibleRefsToShow(note);
    if (!list.length) {
      return lookup +
        '<div class="empty-state">' +
          '<div class="empty-art">' + icon('book') + '</div>' +
          '<h3>본문 구절을 곁에 두세요</h3>' +
          '<p>노트에 성경 구절을 적으면(예: <b>요3:16</b>, <b>대하 3:17</b>, <b>시 23:1-6</b>) 이곳에 바로 나타납니다.<br>여러 구절을 적으면(예: <b>마1:21-23, 요1:1-14</b>) 차례대로 모두 보여 드려요.</p>' +
          '<div class="empty-chips">' +
            '<button class="ref-pill" data-action="example-ref" data-ref="요 3:16">요 3:16</button>' +
            '<button class="ref-pill" data-action="example-ref" data-ref="시 23:1-6">시 23:1-6</button>' +
            '<button class="ref-pill" data-action="example-ref" data-ref="대하 3:17">대하 3:17</button>' +
            '<button class="ref-pill" data-action="example-ref" data-ref="창 1:1-3">창 1:1-3</button>' +
          '</div>' +
        '</div>';
    }

    const idx = clamp(Number(state.prefs.verseSize) || 0, 0, VERSE_SIZES.length - 1);
    const fontCtrl = '<div class="font-ctrl" role="group" aria-label="본문 글자 크기">' +
          '<button id="fontDec" data-action="font-dec" aria-label="글자 작게"' + (idx <= 0 ? ' disabled' : '') + '>A−</button>' +
          '<button id="fontEnc" data-action="font-enc" aria-label="글자 크게"' + (idx >= VERSE_SIZES.length - 1 ? ' disabled' : '') + '>A+</button>' +
        '</div>';
    const lic = state.bibleSource === 'custom' ? (meta.license || '가져온 성경 데이터') : '퍼블릭 도메인';
    const credit = [meta.translation, meta.copyright, lic].filter(Boolean).join(' · ');
    const creditHTML = '<div class="bible-credit"><span>' + esc(credit) + '</span><span>' + (state.bibleSource === 'custom' ? '내 기기에 저장된 성경' : '성경전서 개역한글판') + '</span></div>';

    // 노트에 감지된 구절이 2개 이상이면 — 전체 보기 + 구절 칩을 상단에 둔다
    const noteRefs = getNoteRefs(note);
    const chipSource = (state.ui.lookupRefs && state.ui.lookupRefs.length) ? state.ui.lookupRefs : noteRefs;
    const showChips = chipSource.length > 1;
    const chipViewKey = list.length > 1 ? '__all__' : ((state.ui.manualRef && state.ui.manualRef.key) || '__all__');
    const chips = showChips ? bibleChipRowHTML(chipSource, chipViewKey) : '';

    // 기본: 감지된 본문을 위에서 아래로 차례대로(구분선 카드)
    if (list.length > 1) {
      let multi = lookup + chips +
        '<div class="verse-head">' +
          '<div><div class="eyebrow">성경 · ' + esc(meta.translation || '개역한글판 (1961)') + ' · 본문 ' + list.length + '개</div><h2 class="ref-title">감지된 본문 <span class="ref-num">' + list.length + '</span></h2></div>' +
          fontCtrl +
        '</div>';
      list.forEach(r => {
        const book = state.bible.books[r.b];
        const focusVerses = focusVersesOf(r);
        const titleHTML = esc(book.name) + ' <span class="ref-num">' + esc(r.whole ? r.c + '장' : refNumText(r)) + '</span>';
        multi += '<section class="bible-block" id="bible-ref-' + esc(r.key) + '" data-key="' + esc(r.key) + '">' +
          '<div class="bible-block-head">' +
            '<h3 class="ref-title">' + titleHTML + '</h3>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-action="bible-focus" data-key="' + esc(r.key) + '" title="이 본문만 집중해서 보기">' + icon('book') + ' 자세히</button>' +
          '</div>' +
          '<div class="focus-verse">' + focusVerses.map(v => '<p class="verse-text"><span class="vnum">' + v.n + '</span>' + esc(v.t) + '</p>').join('') + '</div>' +
        '</section>';
      });
      multi += creditHTML;
      return multi;
    }

    const ref = list[0];
    const book = state.bible.books[ref.b];
    const chVerses = book.chapters[ref.c - 1] || [];
    const titleHTML = esc(book.name) + ' <span class="ref-num">' + esc(ref.whole ? ref.c + '장' : refNumText(ref)) + '</span>';

    const focusVerses = focusVersesOf(ref);

    const hasContext = !ref.whole && chVerses.length > (ref.v2 - ref.v1 + 1);
    const showNav = book.chapters.length > 1;

    let html = lookup + chips +
      '<div class="verse-head">' +
        '<div><div class="eyebrow">성경 · ' + esc(meta.translation || '개역한글판 (1961)') + '</div><h2 class="ref-title">' + titleHTML + '</h2></div>' +
        fontCtrl +
      '</div>' +
      '<div class="focus-verse">' + focusVerses.map(v => '<p class="verse-text"><span class="vnum">' + v.n + '</span>' + esc(v.t) + '</p>').join('') + '</div>';

    if (showNav) {
      html += '<div class="context-head">' +
        '<span class="context-title">' + esc(hasContext ? book.name + ' ' + ref.c + '장 전체' : '다른 장 보기') + '</span>' +
        '<div class="chapter-nav">' +
          '<button data-action="chapter-step" data-dir="-1"' + (ref.c <= 1 ? ' disabled' : '') + '>← ' + (ref.c - 1) + '장</button>' +
          '<button data-action="chapter-step" data-dir="1"' + (ref.c >= book.chapters.length ? ' disabled' : '') + '>' + (ref.c + 1) + '장 →</button>' +
        '</div>' +
      '</div>';
      if (hasContext) {
        html += '<ol class="chapter-list">' + chVerses.map((t, i) => {
          const v = i + 1;
          const active = v >= ref.v1 && v <= ref.v2;
          return '<li class="' + (active ? 'active' : '') + '"><button data-action="pick-verse" data-b="' + ref.b + '" data-c="' + ref.c + '" data-v="' + v + '"><span class="vnum">' + v + '</span><span>' + esc(t) + '</span></button></li>';
        }).join('') + '</ol>';
      }
    }
    html += creditHTML;
    return html;
  }

  function renderLyrics(text) {
    const t = String(text || '').trim();
    if (!t) return '';
    return t.split(/\n\s*\n+/).map(stanza => {
      const lines = stanza.split('\n').map(l => l.trim()).filter(Boolean);
      let label = '';
      if (lines.length > 1 && /^(\d{1,2}\s*절|후렴)$/.test(lines[0])) label = lines.shift();
      return '<p class="stanza">' + (label ? '<span class="stanza-label">' + esc(label) + '</span>' : '') + lines.map(esc).join('<br>') + '</p>';
    }).join('');
  }

  function hymnCardHTML(num) {
    const h = state.hymns[num];
    const photos = getPhotos('hymn', num);
    const draft = (state.ui.editDraft && state.ui.editDraft.kind === 'hymn' && state.ui.editDraft.number === num) ? state.ui.editDraft : null;
    if (state.ui.editingHymn === num) {
      const e = h || {};
      const dNum = draft ? draft.numberInput : (e.number || num);
      const dTitle = draft ? draft.title : (e.title || '');
      const dBody = draft ? draft.body : (e.lyrics || '');
      return '<div class="content-card edit-card" data-number="' + esc(num) + '">' +
        (h && h.example ? '<p class="fine edit-guide">예시로 들어 있는 가사입니다. 실제 찬송가 가사로 바꾼 뒤 저장해 주세요.</p>' : '') +
        '<div class="edit-grid">' +
          '<label class="field"><span class="field-label">번호</span><input class="field-control" id="editHymnNumber" inputmode="numeric" maxlength="3" autocomplete="off" value="' + esc(dNum) + '"></label>' +
          '<label class="field"><span class="field-label">제목</span><input class="field-control" id="editHymnTitle" type="text" autocomplete="off" placeholder="찬송가 제목 (선택)" value="' + esc(dTitle) + '"></label>' +
        '</div>' +
        '<label class="field"><span class="field-label">가사</span><textarea class="field-control edit-textarea" id="editHymnLyrics" placeholder="찬송가 가사를 여기에 붙여 넣으세요.&#10;빈 줄로 절을 구분합니다.">' + esc(dBody) + '</textarea></label>' +
        '<div class="edit-photo-sec"><span class="field-label">사진</span>' +
          renderPhotoGrid('hymn', num, photos) +
          photoEditControlsHTML('hymn', num) +
        '</div>' +
        '<div class="edit-actions"><button class="btn btn-soft btn-sm" data-action="hymn-edit-cancel">취소</button><button class="btn btn-primary btn-sm" data-action="hymn-save" data-number="' + esc(num) + '">' + icon('check') + ' 저장</button></div>' +
      '</div>';
    }
    const photoHTML = renderPhotoGrid('hymn', num, photos);
    const foot = '<div class="card-media-foot">' + photoFootHTML('hymn', num, photos) + '</div>';
    if ((h && (h.lyrics || h.title)) || photos.length) {
      const title = (h && h.title) || ('찬송가 ' + num);
      const subBits = (h && h.example ? '<span class="tag gold">예시</span>' : '') + '<span>찬송가 ' + esc(num) + '번</span>' + (photos.length ? ' <span class="photo-count-badge">' + icon('camera') + ' 사진 ' + photos.length + '장</span>' : '');
      return '<article class="hymn-card" data-number="' + esc(num) + '">' +
        '<div class="hymn-head">' +
          '<div class="num-badge">' + esc(num) + '</div>' +
          '<div class="hymn-head-text">' +
            '<h3 class="hymn-title">' + esc(title) + '</h3>' +
            '<div class="hymn-sub">' + subBits + '</div>' +
          '</div>' +
          '<div class="card-actions">' +
            '<button class="icon-btn plain sm" data-action="worship-open" data-kind="hymn" data-number="' + esc(num) + '" title="크게 보기" aria-label="찬송가 ' + esc(num) + ' 크게 보기">' + icon('image') + '</button>' +
            '<button class="icon-btn plain sm" data-action="hymn-edit" data-number="' + esc(num) + '" title="가사·사진 편집" aria-label="찬송가 ' + esc(num) + ' 편집">' + icon('edit') + '</button>' +
            '<button class="icon-btn plain sm" data-action="hymn-remove" data-number="' + esc(num) + '" title="이 노트에서 빼기" aria-label="찬송가 ' + esc(num) + ' 빼기">' + icon('x') + '</button>' +
          '</div>' +
        '</div>' +
        photoHTML +
        (h && h.lyrics ? '<div class="hymn-lyrics">' + renderLyrics(h.lyrics) + '</div>' : '') +
        foot +
      '</article>';
    }
    const menuOpen = state.ui.photoMenu && state.ui.photoMenu.kind === 'hymn' && String(state.ui.photoMenu.number) === String(num);
    return '<article class="hymn-card" data-number="' + esc(num) + '">' +
      '<div class="hymn-head">' +
        '<div class="num-badge">' + esc(num) + '</div>' +
        '<div class="hymn-head-text"><h3 class="hymn-title">찬송가 ' + esc(num) + '</h3><div class="hymn-sub"><span>아직 가사와 사진이 없어요</span></div></div>' +
        '<div class="card-actions"><button class="icon-btn plain sm" data-action="hymn-remove" data-number="' + esc(num) + '" title="이 노트에서 빼기" aria-label="찬송가 ' + esc(num) + ' 빼기">' + icon('x') + '</button></div>' +
      '</div>' +
      '<div class="empty-paste"><p>찬송가 사진을 찍어 두거나 가사를 붙여 넣으면 예배 때 바로 볼 수 있어요.</p>' +
        '<div class="empty-actions">' +
          '<button class="btn btn-primary btn-sm" data-action="photo-add-open" data-kind="hymn" data-number="' + esc(num) + '">' + icon('camera') + ' 사진 찍기 / 올리기</button>' +
          '<button class="btn btn-soft btn-sm" data-action="hymn-edit" data-number="' + esc(num) + '">' + icon('edit') + ' 가사 붙여넣기</button>' +
        '</div>' +
        (menuOpen ? '<div style="margin-top:10px;text-align:left">' + photoChoiceRowHTML('hymn', num) + '</div>' : '') +
      '</div>' +
    '</article>';
  }

  function hymnTabHTML(note) {
    const nums = note.hymns || [];
    let html = '<div class="tab-find">' +
      '<input id="newHymnInput" class="field-control tab-find-input" inputmode="numeric" pattern="[0-9]*" maxlength="3" enterkeyhint="go" placeholder="찬송가 번호 입력 (예: 305)" autocomplete="off" aria-label="찬송가 번호">' +
      '<button class="btn btn-primary btn-sm" data-action="hymn-add-submit">' + icon('plus') + ' 넣기</button>' +
      '<button class="icon-btn sm" data-action="quick-scan" data-dest="note" data-kind="hymn" title="사진으로 찬송가 바로 올리기" aria-label="사진으로 찬송가 바로 올리기">' + icon('camera') + '</button>' +
      '</div>';
    if (!nums.length) {
      {
        html += '<div class="empty-state"><div class="empty-art">' + icon('music') + '</div><h3>찬송가 번호를 위 칸에 넣어 보세요</h3><p>번호를 넣고 [넣기]를 누르면 악보가 바로 나옵니다. 위쪽 노트의 찬송가 칸에 적어도 됩니다.</p></div>';
      }
      return html;
    }
    html += '<div class="chip-row">' + nums.map(n => '<button class="num-chip" data-action="hymn-chip" data-number="' + esc(n) + '">찬송가 ' + esc(n) + '</button>').join('') + '</div>';
    nums.forEach(num => { html += hymnCardHTML(num); });
    return html;
  }

  function roleFromLabel(label) {
    const l = String(label || '').trim();
    if (/^(인도자|인도|집례|설교자|진행|L)$/i.test(l)) return 'leader';
    if (/^(회중|응답|R)$/i.test(l)) return 'people';
    if (/^(모두|다같이|다함께|함께)$/.test(l)) return 'all';
    return null;
  }

  function parseReadingLines(text) {
    const lines = String(text || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    if (!lines.length) return [];
    const prefixRe = /^([가-힣A-Za-z]+)\s*[:：]\s*(.*)$/;
    const hasPrefix = lines.some(l => { const m = l.match(prefixRe); return !!(m && roleFromLabel(m[1])); });
    const out = []; let toggle = 0;
    for (const line of lines) {
      const m = line.match(prefixRe);
      const role = m ? roleFromLabel(m[1]) : null;
      if (m && role) { out.push({ role: role, text: m[2] }); continue; }
      if (!hasPrefix) { out.push({ role: toggle % 2 === 0 ? 'leader' : 'people', text: line }); toggle++; }
      else out.push({ role: 'plain', text: line });
    }
    return out;
  }

  function readingCardHTML(num) {
    const r = state.readings[num];
    const photos = getPhotos('reading', num);
    const draft = (state.ui.editDraft && state.ui.editDraft.kind === 'reading' && state.ui.editDraft.number === num) ? state.ui.editDraft : null;
    if (state.ui.editingReading === num) {
      const e = r || {};
      const dNum = draft ? draft.numberInput : (e.number || num);
      const dTitle = draft ? draft.title : (e.title || '');
      const dBody = draft ? draft.body : (e.text || '');
      return '<div class="content-card edit-card" data-number="' + esc(num) + '">' +
        (r && r.example ? '<p class="fine edit-guide">예시로 들어 있는 교독문입니다. 내 교독문으로 바꾼 뒤 저장해 주세요.</p>' : '') +
        '<div class="edit-grid">' +
          '<label class="field"><span class="field-label">번호</span><input class="field-control" id="editReadingNumber" inputmode="numeric" maxlength="3" autocomplete="off" value="' + esc(dNum) + '"></label>' +
          '<label class="field"><span class="field-label">제목</span><input class="field-control" id="editReadingTitle" type="text" autocomplete="off" placeholder="예: 시편 23편" value="' + esc(dTitle) + '"></label>' +
        '</div>' +
        '<p class="fine edit-guide">줄마다 <b>인도자:</b> · <b>회중:</b> · <b>모두:</b> 로 시작하면 역할별로 나뉘어 표시됩니다. 표시가 없으면 인도자와 회중이 번갈아 읽습니다.</p>' +
        '<label class="field"><span class="field-label">본문</span><textarea class="field-control edit-textarea" id="editReadingText" placeholder="인도자: ...&#10;회중: ...&#10;모두: 아멘.">' + esc(dBody) + '</textarea></label>' +
        '<div class="edit-photo-sec"><span class="field-label">사진</span>' +
          renderPhotoGrid('reading', num, photos) +
          photoEditControlsHTML('reading', num) +
        '</div>' +
        '<div class="edit-actions"><button class="btn btn-soft btn-sm" data-action="reading-edit-cancel">취소</button><button class="btn btn-primary btn-sm" data-action="reading-save" data-number="' + esc(num) + '">' + icon('check') + ' 저장</button></div>' +
      '</div>';
    }
    const roleNames = { leader: '인도자', people: '회중', all: '다같이', plain: '' };
    const photoHTML = renderPhotoGrid('reading', num, photos);
    const foot = '<div class="card-media-foot">' + photoFootHTML('reading', num, photos) + '</div>';
    if ((r && (r.text || r.title)) || photos.length) {
      const rows = r && r.text ? parseReadingLines(r.text).map(x =>
        '<div class="rr-line ' + x.role + '"><span class="rr-role">' + roleNames[x.role] + '</span><p class="rr-text">' + esc(x.text) + '</p></div>'
      ).join('') : '';
      const subBits = (r && r.example ? '<span class="tag gold">예시</span>' : '') + (r && r.supplement ? '<span class="tag gold">보조 번호</span>' : '') + '<span>교독문 ' + esc(num) + '번</span>' + (photos.length ? ' <span class="photo-count-badge">' + icon('camera') + ' 사진 ' + photos.length + '장</span>' : '');
      return '<article class="reading-card" data-number="' + esc(num) + '">' +
        '<div class="reading-head">' +
          '<div class="num-badge gold">' + esc(num) + '</div>' +
          '<div class="reading-head-text">' +
            '<h3 class="reading-title">' + esc((r && r.title) || ('교독문 ' + num)) + '</h3>' +
            '<div class="reading-sub">' + subBits + '</div>' +
          '</div>' +
          '<div class="card-actions">' +
            '<button class="icon-btn plain sm" data-action="worship-open" data-kind="reading" data-number="' + esc(num) + '" title="크게 보기" aria-label="교독문 ' + esc(num) + ' 크게 보기">' + icon('image') + '</button>' +
            '<button class="icon-btn plain sm" data-action="reading-edit" data-number="' + esc(num) + '" title="본문·사진 편집" aria-label="교독문 ' + esc(num) + ' 편집">' + icon('edit') + '</button>' +
            '<button class="icon-btn plain sm" data-action="reading-remove" data-number="' + esc(num) + '" title="이 노트에서 빼기" aria-label="교독문 ' + esc(num) + ' 빼기">' + icon('x') + '</button>' +
          '</div>' +
        '</div>' +
        photoHTML +
        (rows ? '<div class="reading-body">' + rows + '</div>' : '') +
        foot +
      '</article>';
    }
    const menuOpen = state.ui.photoMenu && state.ui.photoMenu.kind === 'reading' && String(state.ui.photoMenu.number) === String(num);
    return '<article class="reading-card" data-number="' + esc(num) + '">' +
      '<div class="reading-head">' +
        '<div class="num-badge gold">' + esc(num) + '</div>' +
        '<div class="reading-head-text"><h3 class="reading-title">교독문 ' + esc(num) + '</h3><div class="reading-sub"><span>아직 본문과 사진이 없어요</span></div></div>' +
        '<div class="card-actions"><button class="icon-btn plain sm" data-action="reading-remove" data-number="' + esc(num) + '" title="이 노트에서 빼기" aria-label="교독문 ' + esc(num) + ' 빼기">' + icon('x') + '</button></div>' +
      '</div>' +
      '<div class="empty-paste"><p>교독문 사진을 찍어 두거나 본문을 붙여 넣으면 인도자와 회중의 차례대로 보여 드려요.</p>' +
        '<div class="empty-actions">' +
          '<button class="btn btn-primary btn-sm" data-action="photo-add-open" data-kind="reading" data-number="' + esc(num) + '">' + icon('camera') + ' 사진 찍기 / 올리기</button>' +
          '<button class="btn btn-soft btn-sm" data-action="reading-edit" data-number="' + esc(num) + '">' + icon('edit') + ' 본문 붙여넣기</button>' +
        '</div>' +
        (menuOpen ? '<div style="margin-top:10px;text-align:left">' + photoChoiceRowHTML('reading', num) + '</div>' : '') +
      '</div>' +
    '</article>';
  }

  function readingTabHTML(note) {
    const nums = note.readings || [];
    let html = '<div class="tab-find">' +
      '<input id="newReadingInput" class="field-control tab-find-input" inputmode="numeric" pattern="[0-9]*" maxlength="3" enterkeyhint="go" placeholder="교독문 번호 입력 (예: 13)" autocomplete="off" aria-label="교독문 번호">' +
      '<button class="btn btn-primary btn-sm" data-action="reading-add-submit">' + icon('plus') + ' 넣기</button>' +
      '<button class="icon-btn sm" data-action="quick-scan" data-dest="note" data-kind="reading" title="사진으로 교독문 바로 올리기" aria-label="사진으로 교독문 바로 올리기">' + icon('camera') + '</button>' +
      '</div>';
    if (!nums.length) {
      {
        html += '<div class="empty-state"><div class="empty-art">' + icon('users') + '</div><h3>교독문 번호를 위 칸에 넣어 보세요</h3><p>번호를 넣고 [넣기]를 누르면 본문이 바로 나옵니다.</p></div>';
      }
      return html;
    }
    html += '<div class="chip-row">' + nums.map(n => '<button class="num-chip" data-action="reading-chip" data-number="' + esc(n) + '">교독문 ' + esc(n) + '</button>').join('') + '</div>';
    nums.forEach(num => { html += readingCardHTML(num); });
    return html;
  }

  /* ------------------------------------------------------------
     Hymns / readings — note level actions
  ------------------------------------------------------------ */
  function addHymnFromInput() {
    const note = curNote(); if (!note) return;
    const input = $('#newHymnInput');
    const nums = parseNumList(input ? input.value : '');
    if (!nums.length) { showToast('찬송가 번호를 숫자로 입력해 주세요'); if (input) input.focus(); return; }
    const num = nums[0];
    if (input) input.value = '';
    if (note.hymns.includes(num)) { requestAnimationFrame(() => { scrollToCard('hymn-card', num); flashScanCard('hymn-card', num); }); return; }
    note.hymns.push(num);
    state.ui.addingHymn = false;
    state.ui.editingHymn = (state.hymns[num] || getPhotos('hymn', num).length) ? null : num;
    state.ui.editDraft = state.ui.editingHymn ? { kind: 'hymn', number: num, numberInput: num, title: '', body: '' } : null;
    syncHymnsInput(); scheduleSave(); renderViewer(true);
    requestAnimationFrame(() => { scrollToCard('hymn-card', num); const fi = $('#newHymnInput'); if (fi && !isNarrow()) fi.focus(); });
  }

  function saveHymnFromForm(oldNum) {
    const note = curNote(); if (!note) return;
    const numInput = $('#editHymnNumber'), titleInput = $('#editHymnTitle'), lyricsInput = $('#editHymnLyrics');
    const parsed = parseNumList(numInput ? numInput.value : oldNum);
    const newNum = parsed[0] || oldNum;
    const title = (titleInput ? titleInput.value : '').trim();
    const lyrics = (lyricsInput ? lyricsInput.value : '').replace(/\r\n/g, '\n').trim();
    const photos = getPhotos('hymn', oldNum);
    if (!lyrics && !title && !photos.length) { showToast('제목이나 가사를 입력하거나 사진을 추가해 주세요'); return; }
    if (newNum !== oldNum) {
      const idx = note.hymns.indexOf(oldNum);
      if (idx >= 0) note.hymns[idx] = newNum;
      note.hymns = Array.from(new Set(note.hymns));
      if (state.hymns[oldNum]) delete state.hymns[oldNum];
      reassignPhotos('hymn', oldNum, newNum);
    }
    state.hymns[newNum] = { number: newNum, title: title, lyrics: lyrics, example: false, updatedAt: Date.now() };
    state.libVersion++;
    state.ui.editingHymn = null;
    state.ui.editDraft = null;
    syncHymnsInput();
    saveJSON(K.hymns, state.hymns);
    scheduleSave();
    renderViewer(true);
    updateNav();
    showToast('찬송가 ' + newNum + '을 저장했습니다');
  }

  function removeHymn(num) {
    const note = curNote(); if (!note) return;
    note.hymns = note.hymns.filter(x => x !== num);
    if (state.ui.editingHymn === num) { state.ui.editingHymn = null; state.ui.editDraft = null; }
    syncHymnsInput(); scheduleSave(); renderViewer(true);
    showToast('찬송가 ' + num + '을 이 노트에서 뺐습니다');
  }

  function addReadingFromInput() {
    const note = curNote(); if (!note) return;
    const input = $('#newReadingInput');
    const nums = parseNumList(input ? input.value : '');
    if (!nums.length) { showToast('교독문 번호를 숫자로 입력해 주세요'); if (input) input.focus(); return; }
    const num = nums[0];
    if (input) input.value = '';
    if (note.readings.includes(num)) { requestAnimationFrame(() => { scrollToCard('reading-card', num); flashScanCard('reading-card', num); }); return; }
    note.readings.push(num);
    state.ui.addingReading = false;
    state.ui.editingReading = (state.readings[num] || getPhotos('reading', num).length) ? null : num;
    state.ui.editDraft = state.ui.editingReading ? { kind: 'reading', number: num, numberInput: num, title: '', body: '' } : null;
    syncReadingsInput(); scheduleSave(); renderViewer(true);
    requestAnimationFrame(() => { scrollToCard('reading-card', num); const fi = $('#newReadingInput'); if (fi && !isNarrow()) fi.focus(); });
  }

  function saveReadingFromForm(oldNum) {
    const note = curNote(); if (!note) return;
    const numInput = $('#editReadingNumber'), titleInput = $('#editReadingTitle'), textInput = $('#editReadingText');
    const parsed = parseNumList(numInput ? numInput.value : oldNum);
    const newNum = parsed[0] || oldNum;
    const title = (titleInput ? titleInput.value : '').trim();
    const textVal = (textInput ? textInput.value : '').replace(/\r\n/g, '\n').trim();
    const photos = getPhotos('reading', oldNum);
    if (!textVal && !photos.length) { showToast('본문을 입력하거나 사진을 추가해 주세요'); return; }
    if (newNum !== oldNum) {
      const idx = note.readings.indexOf(oldNum);
      if (idx >= 0) note.readings[idx] = newNum;
      note.readings = Array.from(new Set(note.readings));
      if (state.readings[oldNum]) delete state.readings[oldNum];
      reassignPhotos('reading', oldNum, newNum);
    }
    state.readings[newNum] = { number: newNum, title: title, text: textVal, example: false, updatedAt: Date.now() };
    state.libVersion++;
    state.ui.editingReading = null;
    state.ui.editDraft = null;
    syncReadingsInput();
    saveJSON(K.readings, state.readings);
    scheduleSave();
    renderViewer(true);
    updateNav();
    showToast('교독문 ' + newNum + '을 저장했습니다');
  }

  function removeReading(num) {
    const note = curNote(); if (!note) return;
    note.readings = note.readings.filter(x => x !== num);
    if (state.ui.editingReading === num) { state.ui.editingReading = null; state.ui.editDraft = null; }
    syncReadingsInput(); scheduleSave(); renderViewer(true);
    showToast('교독문 ' + num + '을 이 노트에서 뺐습니다');
  }

  /* ------------------------------------------------------------
     Library view (hymns / readings manager)
  ------------------------------------------------------------ */
  function libThumbRowHTML(kind, number, photos) {
    if (!photos || !photos.length) return '';
    const p0 = photos[0];
    return '<div class="lib-thumb-row">' +
      '<button type="button" class="lib-thumb-btn" data-action="photo-open" data-kind="' + kind + '" data-number="' + esc(number) + '" data-photo="' + esc(p0.id) + '" title="사진 크게 보기" aria-label="' + esc(number) + ' 사진 크게 보기"><img src="' + p0.dataUrl + '" alt=""></button>' +
      '<span class="lib-photo-chip">' + icon('camera') + ' 사진 ' + photos.length + '장</span>' +
    '</div>';
  }

  function renderLibrary() {
    const kind = state.libraryKind;
    const isHymn = kind === 'hymns';
    const pk = isHymn ? 'hymn' : 'reading';
    els.libTitle.textContent = isHymn ? '찬송가 보관함' : '교독문 보관함';
    els.libSub.textContent = isHymn
      ? '예배 때 부른 찬송가 가사와 사진을 직접 모아 두세요. 사진은 이 기기에만 저장됩니다.'
      : '새찬송가 부록 표준 번호(1~137) 기준으로 교독문 본문과 사진을 모아 두세요. 사진은 이 기기에만 저장됩니다.';
    els.libNewBtn.querySelector('span').textContent = isHymn ? '새 찬송가' : '새 교독문';
    $$('.lib-tab').forEach(b => b.classList.toggle('active', b.dataset.kind === kind));

    $$('.lib-view-tab').forEach(b => b.classList.toggle('active', b.dataset.view === (state.prefs.libView === 'cards' ? 'cards' : 'board')));
    if (state.prefs.libView !== 'cards') { els.libGrid.innerHTML = libBoardHTML(kind); return; }
    const store = isHymn ? state.hymns : state.readings;
    const photoNums = Object.keys(state.photos[pk] || {}).filter(n => !store[n] && getPhotos(pk, n).length);
    const items = Object.values(store).concat(photoNums.map(n => ({ number: n, title: '', photoOnly: true })))
      .sort((a, b) => String(a.number).localeCompare(String(b.number), 'ko', { numeric: true }));
    if (!items.length) {
      els.libGrid.innerHTML = '<div style="grid-column:1/-1"><div class="empty-state"><div class="empty-art">' + icon(isHymn ? 'music' : 'users') + '</div><h3>' + (isHymn ? '아직 저장된 찬송가가 없어요' : '아직 저장된 교독문이 없어요') + '</h3><p>' + (isHymn ? '찬송가 사진을 찍어 두거나 가사를 붙여 넣어 보세요. 노트에서 번호로 불러올 수 있어요.' : '교독문 사진을 찍어 두거나 본문을 붙여 넣어 보세요. 노트에서 번호로 불러올 수 있어요.') + '</p><div class="empty-chips"><button class="btn btn-primary btn-sm" data-action="lib-new">' + icon('plus') + (isHymn ? ' 새 찬송가' : ' 새 교독문') + '</button></div></div></div>';
      return;
    }
    let html = items.map(item => {
      const isExample = !!item.example;
      const photos = getPhotos(pk, item.number);
      if (isHymn) {
        const preview = String(item.lyrics || '').replace(/\n+/g, ' ').slice(0, 130) || (photos.length ? '' : '가사가 비어 있습니다.');
        return '<article class="lib-card">' +
          '<div class="lib-card-top"><div class="num-badge">' + esc(item.number) + '</div>' +
            '<div class="lib-foot-actions">' +
              '<button class="icon-btn plain sm" data-action="lib-edit" data-kind="hymns" data-number="' + esc(item.number) + '" title="편집" aria-label="찬송가 ' + esc(item.number) + ' 편집">' + icon('edit') + '</button>' +
              '<button class="icon-btn plain sm" data-action="lib-delete-ask" data-kind="hymns" data-number="' + esc(item.number) + '" title="삭제" aria-label="찬송가 ' + esc(item.number) + ' 삭제">' + icon('trash') + '</button>' +
            '</div>' +
          '</div>' +
          '<h3>' + esc(item.title || ('찬송가 ' + item.number)) + '</h3>' +
          (preview ? '<p class="lib-preview">' + esc(preview) + '</p>' : '<div style="flex-grow:1"></div>') +
          libThumbRowHTML('hymn', item.number, photos) +
          '<div class="lib-foot"><span>' + (isExample ? '<span class="tag gold">예시</span>' : '찬송가 ' + esc(item.number) + '번') + '</span><span class="fine">' + (item.lyrics ? '가사 있음' : (photos.length ? '사진만 있음' : '가사 없음')) + '</span></div>' +
        '</article>';
      }
      const preview = String(item.text || '').replace(/\n+/g, ' ').slice(0, 130) || (photos.length ? '' : '본문이 비어 있습니다.');
      return '<article class="lib-card">' +
        '<div class="lib-card-top"><div class="num-badge gold">' + esc(item.number) + '</div>' +
          '<div class="lib-foot-actions">' +
            '<button class="icon-btn plain sm" data-action="lib-edit" data-kind="readings" data-number="' + esc(item.number) + '" title="편집" aria-label="교독문 ' + esc(item.number) + ' 편집">' + icon('edit') + '</button>' +
            '<button class="icon-btn plain sm" data-action="lib-delete-ask" data-kind="readings" data-number="' + esc(item.number) + '" title="삭제" aria-label="교독문 ' + esc(item.number) + ' 삭제">' + icon('trash') + '</button>' +
          '</div>' +
        '</div>' +
        '<h3>' + esc(item.title || ('교독문 ' + item.number)) + '</h3>' +
        (preview ? '<p class="lib-preview">' + esc(preview) + '</p>' : '<div style="flex-grow:1"></div>') +
        libThumbRowHTML('reading', item.number, photos) +
        '<div class="lib-foot"><span>' + (isExample ? '<span class="tag gold">예시</span>' : '교독문 ' + esc(item.number) + '번') + '</span><span class="fine">' + (item.text ? '본문 있음' : (photos.length ? '사진만 있음' : '본문 없음')) + '</span></div>' +
      '</article>';
    }).join('');
    html += '<button class="lib-card add-card note-card" data-action="lib-new" style="align-items:center;justify-content:center;gap:10px;border-style:dashed;background:transparent;box-shadow:none;cursor:pointer">' +
      '<span class="add-card-icon">' + icon('plus') + '</span><span class="add-card-title">' + (isHymn ? '새 찬송가 추가' : '새 교독문 추가') + '</span></button>';
    els.libGrid.innerHTML = html;
  }


  /* ------------------------------------------------------------
     번호판 — 1~645(찬송가) / 1~137(교독문) 채움 현황
  ------------------------------------------------------------ */
  const BOARD_READING_STD = 137;
  function boardStatus(pk, num) {
    const store = pk === 'hymn' ? state.hymns : state.readings;
    const item = store[num];
    const hasPhoto = getPhotos(pk, num).length > 0;
    const hasText = !!(item && !item.example && ((pk === 'hymn' ? item.lyrics : item.text) || item.title));
    if (hasPhoto) return 'photo';
    if (hasText) return 'text';
    if (item && item.example) return 'example';
    return 'empty';
  }
  function boardNumbers(pk) {
    const max = pk === 'hymn' ? HYMN_MAX : BOARD_READING_STD;
    const list = [];
    for (let i = 1; i <= max; i++) list.push(String(i));
    if (pk === 'reading') {
      const extra = new Set(Object.keys(state.readings).concat(Object.keys(state.photos.reading || {}).filter(n => getPhotos('reading', n).length)));
      Array.from(extra).filter(n => /^\d+$/.test(n) && Number(n) > max).sort((a, b) => Number(a) - Number(b)).forEach(n => list.push(n));
    }
    return list;
  }
  function libBoardHTML(kind) {
    const pk = kind === 'readings' ? 'reading' : 'hymn';
    const label = pk === 'hymn' ? '찬송가' : '교독문';
    const unit = pk === 'hymn' ? '장' : '번';
    const nums = boardNumbers(pk);
    const stdMax = pk === 'hymn' ? HYMN_MAX : BOARD_READING_STD;
    let filled = 0, photoCnt = 0;
    const cells = nums.map(n => {
      const st = boardStatus(pk, n);
      if (Number(n) <= stdMax && (st === 'photo' || st === 'text')) filled++;
      if (st === 'photo') photoCnt++;
      const stLabel = st === 'photo' ? '사진 있음' : st === 'text' ? '글만 있음' : st === 'example' ? '예시' : '비어 있음';
      return '<button type="button" class="board-cell is-' + st + '" data-action="board-cell" data-number="' + esc(n) + '" data-status="' + st + '" aria-label="' + label + ' ' + esc(n) + unit + ' · ' + stLabel + '">' + esc(n) + '</button>';
    }).join('');
    const pct = Math.round(filled / stdMax * 1000) / 10;
    return '<div class="board-wrap">' +
      '<div class="board-head">' +
        '<div class="board-progress">' +
          '<div class="board-count"><b>' + filled + '</b><span> / ' + stdMax + unit + ' 채움</span><span class="fine"> · ' + pct + '%</span></div>' +
          '<div class="board-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + stdMax + '" aria-valuenow="' + filled + '"><i style="width:' + Math.min(100, pct) + '%"></i></div>' +
        '</div>' +
        '<form class="board-jump" id="boardJump"><input class="field-control" id="boardJumpInput" inputmode="numeric" maxlength="3" autocomplete="off" placeholder="번호로 찾기 (예: ' + (pk === 'hymn' ? '305' : '13') + ')" aria-label="' + label + ' 번호로 찾기"><button type="submit" class="btn btn-soft btn-sm">이동</button></form>' +
      '</div>' +
      (pk === 'hymn' && filled < stdMax ? '<div class="board-tip">' + icon('upload') + '<span><b>"예배 노트 링크용"</b> 가사 파일을 고르면 645장 가사가 한 번에 들어와요.</span><button type="button" class="btn btn-primary btn-sm" data-action="lyrics-import">가사 파일 불러오기</button></div>' : '') +
      '<div class="board-legend">' +
        '<span><i class="lg is-photo"></i>사진 있음</span><span><i class="lg is-text"></i>글만 있음</span><span><i class="lg is-empty"></i>비어 있음</span>' +
        '<span class="fine">빈 번호를 누르면 바로 사진을 찍어 그 번호로 저장합니다.</span>' +
      '</div>' +
      '<div class="board-grid" role="list">' + cells + '</div>' +
    '</div>';
  }
  function openBoardCell(pk, num) {
    const kindKey = pk === 'hymn' ? 'hymns' : 'readings';
    const st = boardStatus(pk, num);
    if (st === 'photo' || st === 'text' || st === 'example') { openLibForm(kindKey, num); return; }
    const label = pk === 'hymn' ? '찬송가' : '교독문';
    const unit = pk === 'hymn' ? '장' : '번';
    state.modalKind = 'board-chooser';
    els.modalRoot.innerHTML = '<div class="modal-backdrop"><div class="modal modal-sm scan-chooser" role="dialog" aria-modal="true" aria-label="' + label + ' ' + esc(num) + unit + ' 채우기">' +
      '<div class="modal-head"><div><div class="eyebrow">' + label + '</div><h2 class="modal-title">' + label + ' ' + esc(num) + unit + ' 채우기</h2></div>' +
      '<button type="button" class="icon-btn plain sm" data-action="modal-close" aria-label="닫기">' + icon('x') + '</button></div>' +
      '<p class="modal-desc" style="margin-bottom:16px">' + label + '책의 ' + esc(num) + unit + ' 쪽을 찍으면 번호를 다시 입력하지 않아도 ' + esc(num) + unit + '으로 저장됩니다. 여러 쪽이면 앨범에서 여러 장을 고르세요.</p>' +
      '<div class="scan-choose-btns">' +
        '<button type="button" class="btn btn-primary" data-action="board-pick" data-mode="camera" data-kind="' + pk + '" data-number="' + esc(num) + '">' + icon('camera') + ' 카메라로 찍기</button>' +
        '<button type="button" class="btn btn-ghost" data-action="board-pick" data-mode="gallery" data-kind="' + pk + '" data-number="' + esc(num) + '">' + icon('image') + ' 앨범에서 고르기</button>' +
        '<button type="button" class="btn btn-soft" data-action="board-type" data-kind="' + pk + '" data-number="' + esc(num) + '">' + icon('edit') + ' ' + (pk === 'hymn' ? '가사' : '본문') + ' 직접 입력</button>' +
      '</div>' +
    '</div></div>';
  }
  function boardJump(value) {
    const num = parseNumList(value)[0] || '';
    const cell = num ? document.querySelector('.board-cell[data-number="' + num + '"]') : null;
    if (!cell) { showToast('번호판에 없는 번호예요'); return; }
    cell.scrollIntoView({ block: 'center', behavior: 'smooth' });
    cell.classList.remove('flash'); void cell.offsetWidth; cell.classList.add('flash');
    cell.focus({ preventScroll: true });
  }

  /* ------------------------------------------------------------
     악보 묶음 불러오기 — ZIP 또는 이미지 여러 장 → 이 기기 IndexedDB에만 저장
     파일 이름의 번호(예: 305.JPG)로 찬송가 번호를 정합니다. 서버로 보내지 않습니다.
  ------------------------------------------------------------ */
  function scoreNumberFromName(name) {
    const base = String(name || '').split(/[\\/]/).pop();
    if (!/\.(jpe?g|png|webp)$/i.test(base)) return '';
    const m = base.match(/^\s*(\d{1,3})(?!\d)/) || base.match(/(\d{1,3})\s*장/);
    if (!m) return '';
    const n = parseInt(m[1], 10);
    return (n >= 1 && n <= HYMN_MAX) ? String(n) : '';
  }
  function scoreMime(name) {
    return /\.png$/i.test(name) ? 'image/png' : /\.webp$/i.test(name) ? 'image/webp' : 'image/jpeg';
  }
  async function unzipImageEntries(file) {
    const buf = await file.arrayBuffer();
    const dv = new DataView(buf);
    const len = buf.byteLength;
    let eocd = -1;
    for (let i = len - 22; i >= Math.max(0, len - 65557); i--) { if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; } }
    if (eocd < 0) throw new Error('ZIP 파일을 읽을 수 없어요');
    const count = dv.getUint16(eocd + 10, true);
    let off = dv.getUint32(eocd + 16, true);
    const out = [];
    const latin = new TextDecoder('latin1');
    for (let k = 0; k < count; k++) {
      if (off + 46 > len || dv.getUint32(off, true) !== 0x02014b50) break;
      const method = dv.getUint16(off + 10, true);
      const csize = dv.getUint32(off + 20, true);
      const nlen = dv.getUint16(off + 28, true), xlen = dv.getUint16(off + 30, true), clen = dv.getUint16(off + 32, true);
      const lho = dv.getUint32(off + 42, true);
      const name = latin.decode(new Uint8Array(buf, off + 46, nlen));
      off += 46 + nlen + xlen + clen;
      const num = scoreNumberFromName(name);
      if (!num) continue;
      if (lho + 30 > len || dv.getUint32(lho, true) !== 0x04034b50) continue;
      const start = lho + 30 + dv.getUint16(lho + 26, true) + dv.getUint16(lho + 28, true);
      if (start + csize > len) continue;
      out.push({ name: name, number: num, method: method, data: new Uint8Array(buf, start, csize) });
    }
    return out;
  }
  async function zipEntryBlob(ent) {
    const type = scoreMime(ent.name);
    if (ent.method === 0) return new Blob([ent.data], { type: type });
    if (ent.method !== 8) throw new Error('지원하지 않는 압축 방식');
    if (typeof DecompressionStream === 'undefined') throw new Error('이 브라우저는 ZIP 풀기를 지원하지 않아요. 압축을 푼 사진 파일을 골라 주세요.');
    const raw = await new Response(new Blob([ent.data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
    return new Blob([raw], { type: type });
  }
  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = () => reject(r.error); r.readAsDataURL(blob); });
  }
  function scoreProgressHTML(done, total, msg) {
    const pct = total ? Math.round(done / total * 100) : 0;
    return '<div class="modal-backdrop"><div class="modal modal-sm" role="dialog" aria-modal="true" aria-label="악보 불러오는 중">' +
      '<div class="modal-head"><div><div class="eyebrow">Hymn Scores</div><h2 class="modal-title">악보 불러오는 중</h2></div></div>' +
      '<p class="modal-desc">' + esc(msg || '') + '</p>' +
      '<div class="board-bar" style="margin:14px 0 6px"><i style="width:' + pct + '%"></i></div>' +
      '<p class="fine">' + done + ' / ' + total + '장 · 이 기기에만 저장됩니다</p>' +
    '</div></div>';
  }
  async function importScoreFiles(files) {
    files = Array.from(files || []);
    if (!files.length) return;
    state.modalKind = 'score-import';
    els.modalRoot.innerHTML = scoreProgressHTML(0, 0, '파일을 살펴보고 있어요…');
    const items = [];
    const failed = [];
    for (const f of files) {
      if (/\.zip$/i.test(f.name || '') || f.type === 'application/zip' || f.type === 'application/x-zip-compressed') {
        try { (await unzipImageEntries(f)).forEach(ent => items.push({ name: ent.name, number: ent.number, getBlob: () => zipEntryBlob(ent) })); }
        catch (e) { failed.push(f.name + ': ' + (e && e.message ? e.message : '읽기 실패')); }
      } else {
        const num = scoreNumberFromName(f.name);
        if (num) items.push({ name: f.name, number: num, getBlob: () => Promise.resolve(f) });
      }
    }
    if (!items.length) {
      closeModal();
      showToast(failed[0] || '번호로 된 악보 사진(예: 305.JPG)을 찾지 못했어요');
      return;
    }
    const byNum = new Map(); items.forEach(it => byNum.set(it.number, it));
    const list = Array.from(byNum.values()).sort((a, b) => Number(a.number) - Number(b.number));
    let done = 0, saved = 0, batch = [];
    const flush = async () => {
      if (!batch.length) return;
      await idbPhotoPutMany(batch);
      batch.forEach(rec => {
        const cur = state.photos.hymn[rec.number] || [];
        state.photos.hymn[rec.number] = cur.filter(p => p.id !== rec.id).concat(rec);
      });
      saved += batch.length; batch = [];
    };
    try {
      for (const it of list) {
        try {
          const blob = await it.getBlob();
          const dataUrl = await blobToDataUrl(blob);
          let w = 0, h = 0;
          const img = await loadImageFromDataUrl(dataUrl);
          w = img.naturalWidth || img.width; h = img.naturalHeight || img.height;
          if (!w || !h) throw new Error('그림 파일이 아님');
          batch.push({ id: 'score_hymn_' + it.number, kind: 'hymn', number: it.number, source: 'score', dataUrl: dataUrl, origDataUrl: '', width: w, height: h, origWidth: w, origHeight: h, bytes: blob.size, scanMode: 'orig', scanStrength: 0, createdAt: Date.now() });
        } catch (e) { failed.push(it.name); }
        done++;
        if (batch.length >= 20) await flush();
        if (done % 5 === 0 || done === list.length) els.modalRoot.innerHTML = scoreProgressHTML(done, list.length, '찬송가 ' + it.number + '장 저장 중…');
      }
      await flush();
    } catch (e) {
      closeModal();
      state.photoVersion++;
      if (state.view === 'library') renderLibrary();
      if (state.view === 'editor') renderViewer(true);
      showToast('저장 공간이 부족해 ' + saved + '장까지만 저장했어요');
      return;
    }
    state.photoVersion++;
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
    const missing = [];
    for (let i = 1; i <= HYMN_MAX; i++) if (!getPhotos('hymn', String(i)).length) missing.push(i);
    const ranges = [];
    missing.forEach(n => { const r = ranges[ranges.length - 1]; if (r && r[1] === n - 1) r[1] = n; else ranges.push([n, n]); });
    const missTxt = ranges.slice(0, 6).map(r => r[0] === r[1] ? r[0] + '장' : r[0] + '~' + r[1] + '장').join(', ') + (ranges.length > 6 ? ' 외' : '');
    openConfirm({
      title: '악보 ' + saved + '장을 저장했어요',
      message: '이 기기에만 저장되었습니다. 노트의 찬송가 칸에 번호를 적으면 악보가 바로 나옵니다.' +
        (missing.length ? ' 아직 없는 번호: ' + missTxt + '.' : ' 645장 모두 있어요.') +
        (failed.length ? ' 읽지 못한 파일 ' + failed.length + '개.' : ''),
      confirmText: '확인', cancelText: '닫기',
      onConfirm: () => {}
    });
    if (state.view === 'library') renderLibrary();
    if (state.view === 'editor') renderViewer(true);
    updateNav();
  }
  /* ---------- 가사·교독문 자료 파일 (이 기기에만 저장) ---------- */
  function b64ToText(b64) {
    const bin = atob(b64);
    const u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return new TextDecoder('utf-8').decode(u8);
  }
  function parseLyricsPack(text) {
    const found = { hymns: null, readings: null };
    const take = obj => {
      if (!obj || typeof obj !== 'object') return;
      if (Array.isArray(obj.hymns) && !found.hymns) found.hymns = obj.hymns;
      if (Array.isArray(obj.readings) && !found.readings) found.readings = obj.readings;
    };
    const trimmed = String(text || '').trim();
    if (trimmed.charAt(0) === '{') { try { take(JSON.parse(trimmed)); } catch (e) {} }
    const re = /data:application\/json;base64,([A-Za-z0-9+\/=]+)/g;
    let m;
    while ((m = re.exec(text))) {
      const b = m[1];
      let head = '';
      try { head = atob(b.slice(0, 24)); } catch (e) { continue; }
      if (!/^\s*\{\s*"(hymns|readings)"/.test(head)) continue;
      try { take(JSON.parse(b64ToText(b))); } catch (e) {}
    }
    return found;
  }
  function packHymnRecord(x) {
    const n = Number(x && x.number);
    if (!Number.isInteger(n) || n < 1 || n > HYMN_MAX || !Array.isArray(x.stanzas)) return null;
    const parts = [];
    x.stanzas.forEach(st => {
      if (!st || !Array.isArray(st.lines)) return;
      const lines = st.lines.map(l => String(l == null ? '' : l).trim()).filter(Boolean).map(l => l.slice(0, 300));
      if (!lines.length) return;
      const label = st.label && /^(\d{1,2}\s*절|후렴)$/.test(String(st.label).trim()) ? String(st.label).trim() : '';
      parts.push((label ? label + '\n' : '') + lines.join('\n'));
    });
    if (!parts.length) return null;
    return { number: String(n), title: String(x.title || '').trim().slice(0, 80), lyrics: parts.join('\n\n'), example: false, source: 'pack', updatedAt: Date.now() };
  }
  function packReadingRecord(x) {
    const n = Number(x && x.number);
    if (!Number.isInteger(n) || n < 1 || n > 999 || !Array.isArray(x.lines)) return null;
    const lines = x.lines.map(l => {
      if (!l) return '';
      const t = String(l.text == null ? '' : l.text).trim().slice(0, 600);
      if (!t) return '';
      const sp = String(l.speaker || '').trim();
      const role = roleFromLabel(sp);
      return (role === 'leader' ? '인도자: ' : role === 'people' ? '회중: ' : role === 'all' ? '다같이: ' : '') + t;
    }).filter(Boolean);
    if (!lines.length) return null;
    return { number: String(n), title: String(x.title || '').trim().slice(0, 80), text: lines.join('\n'), example: false, source: 'pack', updatedAt: Date.now() };
  }
  function replaceableHymn(h) { return !h || h.example || h.source === 'pack' || !(h.lyrics || '').trim(); }
  function replaceableReading(r) { return !r || r.example || r.source === 'pack' || !(r.text || '').trim() || String(r.text).indexOf(READING_SOURCE) !== -1; }
  async function importLyricsFile(file) {
    if (!file) return;
    if (file.size > 40 * 1024 * 1024) { showToast('파일이 너무 커요 (40MB 이하)'); return; }
    showToast('가사 파일을 읽는 중…');
    let text = '';
    try { text = await file.text(); } catch (e) { showToast('파일을 읽지 못했어요'); return; }
    const pack = parseLyricsPack(text);
    const hymnRecs = (pack.hymns || []).map(packHymnRecord).filter(Boolean);
    const readRecs = (pack.readings || []).map(packReadingRecord).filter(Boolean);
    if (!hymnRecs.length && !readRecs.length) {
      openConfirm({ title: '가사를 찾지 못했어요', message: '이 파일에는 찬송가 가사나 교독문이 들어 있지 않아요. "예배 노트 링크용" 파일을 골라 주세요.', confirmText: '확인', onConfirm: () => {} });
      return;
    }
    const nextHymns = Object.assign({}, state.hymns);
    const nextReadings = Object.assign({}, state.readings);
    let hAdd = 0, hKeep = 0, rAdd = 0, rKeep = 0;
    hymnRecs.forEach(rec => { if (replaceableHymn(nextHymns[rec.number])) { nextHymns[rec.number] = rec; hAdd++; } else hKeep++; });
    readRecs.forEach(rec => { if (replaceableReading(nextReadings[rec.number])) { nextReadings[rec.number] = rec; rAdd++; } else rKeep++; });
    Object.keys(nextHymns).forEach(k => { if (nextHymns[k] && nextHymns[k].example) delete nextHymns[k]; });
    if (readRecs.length) Object.keys(nextReadings).forEach(k => { const r = nextReadings[k]; if (r && r.supplement && replaceableReading(r)) delete nextReadings[k]; });
    if (!saveJSON(K.hymns, nextHymns) || !saveJSON(K.readings, nextReadings)) { saveJSON(K.hymns, state.hymns); saveJSON(K.readings, state.readings); return; }
    state.hymns = nextHymns; state.readings = nextReadings;
    const scores = scoreTotal();
    if (scores) await deleteAllScores(true);
    if (els.toast) els.toast.classList.remove('show');
    if (state.view === 'dash') renderDash();
    if (state.view === 'library') renderLibrary();
    if (state.view === 'editor') renderViewer(true);
    updateNav();
    const bits = [];
    if (hymnRecs.length) bits.push('찬송가 가사 ' + hAdd + '장' + (hKeep ? ' (직접 고친 ' + hKeep + '장은 그대로 둠)' : ''));
    if (readRecs.length) bits.push('교독문 ' + rAdd + '편' + (rKeep ? ' (직접 고친 ' + rKeep + '편은 그대로 둠)' : ''));
    openConfirm({
      title: '가사를 넣었어요',
      message: bits.join(', ') + '을 이 기기에 저장했어요.' + (scores ? ' 필요 없어진 악보 사진 ' + scores + '장은 지워서 저장 공간을 비웠어요.' : '') + ' 인터넷이나 GitHub로는 보내지 않습니다.',
      confirmText: '확인', cancelText: '닫기', onConfirm: () => {}
    });
  }

  function scoreTotal() {
    return Object.keys(state.photos.hymn || {}).filter(n => getPhotos('hymn', n).some(p => p.source === 'score')).length;
  }
  async function deleteAllScores(quiet) {
    const ids = [];
    Object.keys(state.photos.hymn || {}).forEach(n => {
      const list = getPhotos('hymn', n);
      list.filter(p => p.source === 'score').forEach(p => ids.push(p.id));
      const rest = list.filter(p => p.source !== 'score');
      if (rest.length) state.photos.hymn[n] = rest; else delete state.photos.hymn[n];
    });
    for (const id of ids) { try { await idbPhotoDelete(id); } catch (e) {} }
    state.photoVersion++;
    if (state.view === 'library') renderLibrary();
    if (state.view === 'editor') renderViewer(true);
    updateNav();
    if (!quiet) showToast('악보 ' + ids.length + '장을 지웠어요');
  }

  /* ------------------------------------------------------------
     꾸러미 — 찬송가·교독문(사진 포함)을 파일 하나로 주고받기
  ------------------------------------------------------------ */
  const PHOTO_DATA_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
  function exportPack(pk) {
    const isHymn = pk === 'hymn';
    const label = isHymn ? '찬송가' : '교독문';
    const store = isHymn ? state.hymns : state.readings;
    const entries = {};
    Object.keys(store).forEach(k => { const v = store[k]; if (v && !v.example) entries[k] = v; });
    const photos = [];
    Object.keys(state.photos[pk] || {}).forEach(n => getPhotos(pk, n).forEach(p => { if (!p.temp && p.dataUrl && p.source !== 'score') photos.push(p); }));
    if (!Object.keys(entries).length && !photos.length) { showToast('내보낼 ' + label + '가 아직 없어요'); return; }
    const head = { app: '성경말씀노트', type: 'pack', version: 1, kind: pk, exportedAt: new Date().toISOString(), owner: String(state.prefs.ownerName || '').trim(), notes: [] };
    head[isHymn ? 'hymns' : 'readings'] = entries;
    const headJson = JSON.stringify(head);
    const parts = [headJson.slice(0, -1) + ',"photos":['];
    photos.forEach((p, i) => {
      const rec = { id: p.id, kind: pk, number: String(p.number), dataUrl: p.dataUrl, width: p.width, height: p.height, bytes: Math.round(p.dataUrl.length * 0.75), scanMode: p.scanMode, scanStrength: p.scanStrength, createdAt: p.createdAt };
      parts.push((i ? ',' : '') + JSON.stringify(rec));
    });
    parts.push(']}');
    try {
      const blob = new Blob(parts, { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = '성경말씀노트-' + label + '꾸러미-' + todayISO() + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      showToast(label + ' 꾸러미를 내보냈습니다 (사진 ' + photos.length + '장 · ' + (blob.size / 1048576).toFixed(1) + 'MB)');
    } catch (e) { showToast('내보내지 못했습니다'); }
  }
  function cleanImportPhotos(list) {
    if (!Array.isArray(list)) return [];
    return list.filter(p => p && (p.kind === 'hymn' || p.kind === 'reading') && /^\d{1,3}$/.test(String(p.number)) && typeof p.dataUrl === 'string' && PHOTO_DATA_RE.test(p.dataUrl))
      .map(p => ({
        id: (typeof p.id === 'string' && /^[\w-]{1,40}$/.test(p.id)) ? p.id : 'ph_' + uid(),
        kind: p.kind, number: String(Number(p.number)), dataUrl: p.dataUrl,
        origDataUrl: (typeof p.origDataUrl === 'string' && PHOTO_DATA_RE.test(p.origDataUrl)) ? p.origDataUrl : '',
        width: Number(p.width) || 0, height: Number(p.height) || 0,
        origWidth: Number(p.origWidth || p.width) || 0, origHeight: Number(p.origHeight || p.height) || 0,
        bytes: Math.round(p.dataUrl.length * 0.75),
        scanMode: (p.scanMode === 'soft' || p.scanMode === 'orig' || p.scanMode === 'strong') ? p.scanMode : 'strong',
        scanStrength: typeof p.scanStrength === 'number' ? p.scanStrength : 60,
        createdAt: Number(p.createdAt) || Date.now()
      }));
  }
  function photoAlreadyHave(rec) {
    const list = getPhotos(rec.kind, rec.number);
    return list.some(p => p.id === rec.id || p.dataUrl === rec.dataUrl);
  }

  function openLibForm(kind, number, draft, forcedNumber) {
    state.modalKind = 'libform';
    const isHymn = kind === 'hymns';
    const pk = isHymn ? 'hymn' : 'reading';
    const store = isHymn ? state.hymns : state.readings;
    const item = number ? store[number] : null;
    const editing = !!number;
    state.modalPhotos = draft ? (draft.photos || []).slice() : (number ? getPhotos(pk, number).map(p => Object.assign({}, p)) : []);
    state.modalDeletedPhotoIds = draft ? (draft.deleted || []).slice() : [];
    const dNum = draft ? String(forcedNumber || draft.num || '') : (item ? item.number : (number || ''));
    const dTitle = draft ? (draft.title || '') : (item ? item.title : '');
    const dText = draft ? (draft.text || '') : (item ? (isHymn ? item.lyrics : item.text) : '');
    const title = isHymn ? (editing ? '찬송가 편집' : '새 찬송가') : (editing ? '교독문 편집' : '새 교독문');
    const photoSection =
      '<div class="field"><span class="field-label">사진 (선택) · 찍거나 앨범에서 고르기</span>' +
        '<div id="libPhotoList" class="modal-photo-list"></div>' +
        '<div class="photo-add-controls">' +
          '<button type="button" class="btn btn-soft btn-sm" data-action="photo-pick" data-mode="camera" data-kind="' + pk + '" data-number="">' + icon('camera') + ' 카메라로 찍기</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-action="photo-pick" data-mode="gallery" data-kind="' + pk + '" data-number="">' + icon('image') + ' 앨범에서 고르기</button>' +
          '<p class="fine photo-scan-hint"><span>사진을 고르면 자르기·스캔 보정·글자 판독 화면이 먼저 열립니다</span></p>' +
        '</div>' +
      '</div>';
    let fields;
    if (isHymn) {
      fields =
        '<div class="edit-grid">' +
          '<label class="field"><span class="field-label">번호</span><input class="field-control" id="libNum" inputmode="numeric" maxlength="3" autocomplete="off" value="' + esc(dNum) + '"' + (editing ? ' readonly' : '') + '></label>' +
          '<label class="field"><span class="field-label">제목</span><input class="field-control" id="libTitleInput" type="text" autocomplete="off" placeholder="찬송가 제목 (선택)" value="' + esc(dTitle) + '"></label>' +
        '</div>' +
        '<label class="field"><span class="field-label">가사</span><textarea class="field-control" id="libText" placeholder="찬송가 가사를 붙여 넣으세요.&#10;빈 줄로 절을 구분합니다.">' + esc(dText) + '</textarea></label>' +
        photoSection;
    } else {
      fields =
        '<div class="edit-grid">' +
          '<label class="field"><span class="field-label">번호</span><input class="field-control" id="libNum" inputmode="numeric" maxlength="3" autocomplete="off" value="' + esc(dNum) + '"' + (editing ? ' readonly' : '') + '></label>' +
          '<label class="field"><span class="field-label">제목</span><input class="field-control" id="libTitleInput" type="text" autocomplete="off" placeholder="예: 시편 23편" value="' + esc(dTitle) + '"></label>' +
        '</div>' +
        '<p class="fine edit-guide">줄마다 <b>인도자:</b> · <b>회중:</b> · <b>모두:</b> 로 시작하면 역할별로 나뉘어 표시됩니다. 표시가 없으면 인도자와 회중이 번갈아 읽습니다.</p>' +
        '<label class="field"><span class="field-label">본문</span><textarea class="field-control" id="libText" placeholder="인도자: ...&#10;회중: ...&#10;모두: 아멘.">' + esc(dText) + '</textarea></label>' +
        photoSection;
    }
    els.modalRoot.innerHTML = '<div class="modal-backdrop"><div class="modal" role="dialog" aria-modal="true" aria-label="' + esc(title) + '">' +
      '<div class="modal-head"><div><div class="eyebrow">' + (isHymn ? 'Hymn' : 'Responsive Reading') + '</div><h2 class="modal-title">' + esc(title) + '</h2></div>' +
      '<button class="icon-btn plain sm" data-action="modal-close" aria-label="닫기">' + icon('x') + '</button></div>' +
      '<form id="libForm" data-kind="' + kind + '" data-old="' + esc(number || '') + '">' + fields +
        (item && item.example ? '<p class="fine" style="margin-bottom:12px">예시로 들어 있는 내용입니다. 내 자료로 바꾼 뒤 저장해 주세요.</p>' : '') +
        '<div class="modal-foot"><button type="button" class="btn btn-soft" data-action="modal-close">취소</button><button type="submit" class="btn btn-primary">' + icon('check') + ' 저장</button></div>' +
      '</form>' +
    '</div></div>';
    const form = els.modalRoot.querySelector('#libForm');
    if (form) form.addEventListener('submit', e => { e.preventDefault(); saveLibForm(kind, number); });
    renderLibPhotoList();
    const focusEl = editing ? $('#libTitleInput') : $('#libNum');
    if (focusEl) focusEl.focus();
  }

  function applyModalPhotos(kind, number) {
    const deleted = state.modalDeletedPhotoIds || [];
    deleted.forEach(id => { removePhotoFromState(id); idbPhotoDelete(id).catch(() => {}); });
    const temps = (state.modalPhotos || []).filter(p => p.temp);
    temps.forEach(p => {
      const rec = { id: 'ph_' + uid(), kind: kind, number: String(number), dataUrl: p.dataUrl, origDataUrl: p.origDataUrl || '', width: p.width, height: p.height, origWidth: p.origWidth || p.width, origHeight: p.origHeight || p.height, bytes: p.bytes, createdAt: Date.now() };
      if (p.scanMode) rec.scanMode = p.scanMode;
      if (typeof p.scanStrength === 'number') rec.scanStrength = p.scanStrength;
      addPhotoToState(rec);
      idbPhotoPut(rec).catch(() => {});
    });
    state.modalPhotos = [];
    state.modalDeletedPhotoIds = [];
    if (deleted.length || temps.length) state.photoVersion++;
  }

  function saveLibForm(kind, oldNumber) {
    const isHymn = kind === 'hymns';
    const pk = isHymn ? 'hymn' : 'reading';
    const parsed = parseNumList($('#libNum') ? $('#libNum').value : '');
    const num = parsed[0] || oldNumber;
    const title = ($('#libTitleInput') ? $('#libTitleInput').value : '').trim();
    const textVal = ($('#libText') ? $('#libText').value : '').replace(/\r\n/g, '\n').trim();
    const photosToSave = (state.modalPhotos || []).length;
    if (!num) { showToast('번호를 숫자로 입력해 주세요'); return; }
    if (!textVal && !title && !photosToSave) { showToast(isHymn ? '가사를 입력하거나 사진을 추가해 주세요' : '본문을 입력하거나 사진을 추가해 주세요'); return; }
    const store = isHymn ? state.hymns : state.readings;
    if (oldNumber && oldNumber !== num) {
      delete store[oldNumber];
      reassignPhotos(pk, oldNumber, num);
      let notesChanged = false;
      state.notes.forEach(n => {
        if (isHymn && n.hymns.includes(oldNumber)) { n.hymns = Array.from(new Set(n.hymns.map(x => x === oldNumber ? num : x))); notesChanged = true; }
        if (!isHymn && n.readings.includes(oldNumber)) { n.readings = Array.from(new Set(n.readings.map(x => x === oldNumber ? num : x))); notesChanged = true; }
      });
      if (notesChanged) saveJSON(K.notes, state.notes);
    }
    store[num] = isHymn
      ? { number: num, title: title, lyrics: textVal, example: false, updatedAt: Date.now() }
      : { number: num, title: title, text: textVal, example: false, updatedAt: Date.now() };
    saveJSON(isHymn ? K.hymns : K.readings, store);
    applyModalPhotos(pk, num);
    state.libVersion++;
    closeModal();
    updateNav();
    if (state.view === 'library') renderLibrary();
    if (state.view === 'editor') { syncHymnsInput(); syncReadingsInput(); renderViewer(true); }
    showToast('저장했습니다');
  }

  function askDeleteLib(kind, number) {
    const isHymn = kind === 'hymns';
    const pk = isHymn ? 'hymn' : 'reading';
    const store = isHymn ? state.hymns : state.readings;
    const item = store[number];
    const photosN = getPhotos(pk, number).length;
    if (!item && !photosN) return;
    const name = (item && item.title) || ((isHymn ? '찬송가 ' : '교독문 ') + number);
    const extra = photosN ? ' 연결된 사진 ' + photosN + '장도 함께 지워집니다.' : '';
    openConfirm({
      title: '보관함에서 삭제할까요?',
      message: '"' + name + '" 내용을 보관함에서 지웁니다.' + extra + ' 노트에 연결된 번호는 그대로 남습니다.',
      confirmText: '삭제',
      danger: true,
      onConfirm: () => {
        if (store[number]) { delete store[number]; saveJSON(isHymn ? K.hymns : K.readings, store); }
        deletePhotosOf(pk, number);
        state.libVersion++;
        updateNav();
        if (state.view === 'library') renderLibrary();
        if (state.view === 'editor') renderViewer(true);
        showToast('보관함에서 삭제했습니다');
      }
    });
  }

  /* ------------------------------------------------------------
     Modals — confirm / backup / quick jump
  ------------------------------------------------------------ */
  function closeModal() {
    if (!els.modalRoot) return;
    if (state.modalKind === 'welcome' && !state.prefs.ownerPrompted) {
      state.prefs.ownerPrompted = true;
      savePrefs();
      updateOwnerUI();
    }
    if (state.modalKind === 'libform') { state.modalPhotos = []; state.modalDeletedPhotoIds = []; }
    const wasScan = state.modalKind === 'scan';
    const libDraft = wasScan ? state.libDraft : null;
    if (wasScan) closeScanCleanup();
    if (state.modalKind === 'scan-chooser') state.modalKind = null;
    els.modalRoot.innerHTML = '';
    state.pendingConfirm = null;
    state.modalKind = null;
    // lib 폼에서 “사진 찍기”로 스캔 모달을 열었다가 닫은 경우: 원래 작성 중이던 폼으로 돌아감
    if (wasScan && libDraft) {
      state.libDraft = null;
      openLibForm(libDraft.kind, libDraft.oldNumber || null, libDraft);
    }
  }

  function openConfirm(opts) {
    state.modalKind = null;
    state.pendingConfirm = opts.onConfirm || null;
    els.modalRoot.innerHTML = '<div class="modal-backdrop"><div class="modal modal-sm" role="alertdialog" aria-modal="true" aria-label="' + esc(opts.title) + '">' +
      '<div class="modal-head"><div><div class="eyebrow">' + (opts.danger ? 'Delete' : 'Confirm') + '</div><h2 class="modal-title">' + esc(opts.title) + '</h2></div>' +
      '<button class="icon-btn plain sm" data-action="modal-close" aria-label="닫기">' + icon('x') + '</button></div>' +
      '<p class="modal-desc" style="margin-bottom:20px">' + esc(opts.message) + '</p>' +
      '<div class="modal-foot"><button class="btn btn-soft" data-action="modal-close">' + esc(opts.cancelText || '취소') + '</button>' +
      '<button class="btn ' + (opts.danger ? 'btn-danger' : 'btn-primary') + '" data-action="confirm-ok">' + esc(opts.confirmText || '확인') + '</button></div>' +
    '</div></div>';
    const ok = els.modalRoot.querySelector('[data-action="confirm-ok"]');
    if (ok) ok.focus();
  }

  function openBackupModal() {
    state.modalKind = null;
    const meta = state.bible.meta;
    const noteCount = state.notes.length;
    const hymnCount = Object.keys(state.hymns).length;
    const readCount = Object.keys(state.readings).length;
    els.modalRoot.innerHTML = '<div class="modal-backdrop"><div class="modal" role="dialog" aria-modal="true" aria-label="백업 및 가져오기">' +
      '<div class="modal-head"><div><div class="eyebrow">Backup &amp; Data</div><h2 class="modal-title">백업 · 가져오기</h2></div>' +
      '<button class="icon-btn plain sm" data-action="modal-close" aria-label="닫기">' + icon('x') + '</button></div>' +

      '<section class="modal-sec">' +
        '<h3>' + icon('user') + ' 예배노트 주인</h3>' +
        '<p>지금은 <b>' + esc(ownerDisplayName()) + '</b>으로 되어 있어요.</p>' +
        '<div class="modal-actions"><button class="btn btn-ghost btn-sm" data-action="edit-owner">' + icon('edit') + ' 이름 바꾸기</button></div>' +
      '</section>' +

      '<section class="modal-sec">' +
        '<h3>' + icon('download') + ' 내 노트 백업</h3>' +
        '<p>설교노트 <b>' + noteCount + '개</b>, 찬송가 <b>' + hymnCount + '개</b>, 교독문 <b>' + readCount + '개</b>를 하나의 JSON 파일로 내보냅니다. 새 기기에서 가져오기로 복원할 수 있어요.</p>' +
        '<div class="modal-actions">' +
          '<button class="btn btn-primary btn-sm" data-action="export-json">' + icon('download') + ' JSON 내보내기</button>' +
          '<button class="btn btn-ghost btn-sm" data-action="import-json-trigger">' + icon('upload') + ' JSON 가져오기</button>' +
        '</div>' +
      '</section>' +

      '<section class="modal-sec">' +
        '<h3>' + icon('music') + ' 찬송가 가사 · 교독문 자료 파일</h3>' +
        '<p>"예배 노트 링크용" 파일을 고르면 새찬송가 가사 645장과 교독문 137편이 <b>이 기기 안에만</b> 저장됩니다(인터넷·GitHub로 보내지 않음). 직접 고친 가사는 덮어쓰지 않아요.</p>' +
        '<p class="fine">지금 가사 ' + lyricsCount() + ' / ' + HYMN_MAX + '장, 교독문 ' + readingNumbersAvailable().length + '편' + (scoreTotal() ? ', 악보 사진 ' + scoreTotal() + '장' : '') + '이 있어요.</p>' +
        '<div class="modal-actions">' +
          '<button class="btn btn-primary btn-sm" data-action="lyrics-import">' + icon('upload') + ' 가사 파일 불러오기</button>' +
          (scoreTotal() ? '<button class="btn btn-soft btn-sm" data-action="score-delete-ask">' + icon('trash') + ' 불러온 악보 모두 지우기</button>' : '') +
        '</div>' +
      '</section>' +

      '<section class="modal-sec">' +
        '<h3>' + icon('users') + ' 찬송가·교독문 꾸러미 나누기</h3>' +
        '<p>한 분이 직접 찍어 둔 찬송가·교독문 <b>사진과 글</b>을 파일 하나로 내보내 다른 분께 보낼 수 있어요(에어드롭·카카오톡·메일). 받은 분은 아래 <b>JSON 가져오기</b>로 열면 됩니다. 이미 있는 번호의 글은 덮어쓰지 않고, 같은 사진은 두 번 들어가지 않습니다. 불러온 악보 묶음은 꾸러미에 넣지 않으니 각자 ZIP으로 불러오세요.</p>' +
        '<p class="fine">찬송가 사진 ' + photoTotal('hymn') + '장 · 교독문 사진 ' + photoTotal('reading') + '장이 이 기기에 있어요. 사진 1장은 대략 0.2~0.4MB입니다.</p>' +
        '<div class="modal-actions">' +
          '<button class="btn btn-primary btn-sm" data-action="export-pack" data-kind="hymn">' + icon('download') + ' 찬송가 꾸러미 내보내기</button>' +
          '<button class="btn btn-ghost btn-sm" data-action="export-pack" data-kind="reading">' + icon('download') + ' 교독문 꾸러미 내보내기</button>' +
        '</div>' +
      '</section>' +

      '<section class="modal-sec">' +
        '<h3>' + icon('book') + ' 성경 데이터</h3>' +
        '<p>현재 <b>' + esc(meta.translation || '개역한글판 (1961)') + '</b> · ' + meta.books + '권 · ' + Number(meta.chapters).toLocaleString('ko-KR') + '장 · ' + Number(meta.verses).toLocaleString('ko-KR') + '절 ' +
          (state.bibleSource === 'bundled' ? '<span class="tag">기본 내장</span>' : '<span class="tag gold">가져온 성경</span>') + '</p>' +
        '<p class="fine">기본 성경은 개역한글판(1961, 대한성서공회 · 퍼블릭 도메인)입니다. 다른 성경 JSON 파일도 이 기기에 불러와 쓸 수 있습니다.</p>' +
        '<div class="code-note"><code>{"books":[{"name":"창세기","abbr":"창","chapters":[["태초에…", …], …]}, …]}</code><br>또는 thiagobodruk/bible 형식의 배열 <code>[{"abbrev":"gn","name":"창세기","chapters":[[…]]}, …]</code></div>' +
        '<div class="modal-actions">' +
          '<button class="btn btn-ghost btn-sm" data-action="import-bible-trigger">' + icon('upload') + ' 성경 JSON 가져오기</button>' +
          (state.bibleSource === 'custom' ? '<button class="btn btn-soft btn-sm" data-action="reset-bible">' + icon('reset') + ' 기본 성경으로 되돌리기</button>' : '') +
        '</div>' +
      '</section>' +

      '<section class="modal-sec">' +
        '<h3>' + icon('info') + ' 안내</h3>' +
        '<p>모든 노트와 보관함은 이 브라우저(기기)에만 저장됩니다. 찬송가·교독문 사진은 이 기기의 IndexedDB에만 압축 저장되며 서버로 전송되지 않습니다(노트 JSON 백업에는 포함되지 않고, 꾸러미에 담겨요). 다른 기기로 옮기거나 브라우저 데이터를 지우기 전에는 꼭 JSON으로 백업해 두세요.</p>' +
      '</section>' +
      '<input type="file" id="fileBackup" accept="application/json,.json" hidden>' +
      '<input type="file" id="fileBible" accept="application/json,.json" hidden>' +
    '</div></div>';
    const form = els.modalRoot.querySelector('.modal');
    if (form) form.focus && form.focus();
  }

  function photoTotal(pk) {
    return Object.keys(state.photos[pk] || {}).reduce((a, n) => a + getPhotos(pk, n).length, 0);
  }

  function exportAll() {
    const payload = {
      app: '성경말씀노트', version: 1, exportedAt: new Date().toISOString(),
      notes: state.notes, hymns: state.hymns, readings: state.readings
    };
    try {
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = '성경말씀노트-백업-' + todayISO() + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
      showToast('백업 파일을 내보냈습니다');
    } catch (e) { showToast('내보내지 못했습니다'); }
  }

  async function handleBackupFile(file) {
    try {
      const text = await file.text();
      let data;
      try { data = JSON.parse(text); } catch (e) { throw new Error('JSON 파일을 읽을 수 없습니다.'); }
      const isPack = !!(data && data.type === 'pack');
      if (!data || (!Array.isArray(data.notes) && !isPack)) throw new Error('성경말씀노트 백업 파일이 아닙니다.');
      const impNotes = (Array.isArray(data.notes) ? data.notes : []).filter(n => n && n.id).map(normalizeNote);
      const impPhotos = cleanImportPhotos(data.photos).filter(p => !photoAlreadyHave(p));
      const impHymns = (data.hymns && typeof data.hymns === 'object' && !Array.isArray(data.hymns)) ? data.hymns : {};
      const impReadings = (data.readings && typeof data.readings === 'object' && !Array.isArray(data.readings)) ? data.readings : {};
      openConfirm({
        title: isPack ? ((data.owner ? String(data.owner).slice(0, 20) + ' 님의 ' : '') + (data.kind === 'reading' ? '교독문' : '찬송가') + ' 꾸러미를 가져올까요?') : '백업 파일을 가져올까요?',
        message: isPack
          ? ('찬송가 ' + Object.keys(impHymns).length + '개 · 교독문 ' + Object.keys(impReadings).length + '개 · 새 사진 ' + impPhotos.length + '장을 가져옵니다. 내가 이미 적어 둔 번호의 글은 그대로 둡니다.')
          : ('노트 ' + impNotes.length + '개 · 찬송가 ' + Object.keys(impHymns).length + '개 · 교독문 ' + Object.keys(impReadings).length + '개' + (impPhotos.length ? ' · 사진 ' + impPhotos.length + '장' : '') + '를 가져옵니다. 기존 데이터에 합쳐지며 같은 노트는 덮어씁니다.'),
        confirmText: '가져오기',
        onConfirm: async () => {
          const map = new Map(state.notes.map(n => [n.id, n]));
          impNotes.forEach(n => map.set(n.id, n));
          state.notes = Array.from(map.values());
          const keepMine = (store, k, field) => isPack && store[k] && !store[k].example && (store[k][field] || store[k].title);
          Object.keys(impHymns).forEach(k => {
            const v = impHymns[k];
            if (keepMine(state.hymns, k, 'lyrics')) return;
            if (typeof v === 'string') state.hymns[k] = { number: k, title: '', lyrics: v, example: false, updatedAt: Date.now() };
            else if (v && typeof v === 'object') state.hymns[k] = Object.assign({ number: k, title: '', lyrics: v.lyrics || (v.text || ''), example: !!v.example }, v, { number: k });
          });
          Object.keys(impReadings).forEach(k => {
            const v = impReadings[k];
            if (keepMine(state.readings, k, 'text')) return;
            if (typeof v === 'string') state.readings[k] = { number: k, title: '', text: v, example: false, updatedAt: Date.now() };
            else if (v && typeof v === 'object') state.readings[k] = Object.assign({ number: k, title: '', text: v.text || (v.lyrics || ''), example: !!v.example }, v, { number: k });
          });
          saveJSON(K.notes, state.notes); saveJSON(K.hymns, state.hymns); saveJSON(K.readings, state.readings);
          state.libVersion++;
          let savedPhotos = 0;
          for (const rec of impPhotos) {
            try { await idbPhotoPut(rec); addPhotoToState(rec); savedPhotos++; } catch (e) { /* 저장 공간 부족 등 */ }
          }
          if (savedPhotos) state.photoVersion++;
          updateNav();
          if (state.view === 'home') renderHome();
          else if (state.view === 'library') renderLibrary();
          else if (state.view === 'editor' && curNote()) {
            const n = curNote();
            fillEditorFields(n);
            const refs = getNoteRefs(n);
            state.ui.activeRef = refs[0] || null;
            state.ui.manualRef = null;
            state.ui.prevBodyKeys = new Set(scanRefs(n.body || '', { allowWhole: false }).map(r => r.key));
            state.ui.prevScriptureKeys = new Set(scanRefs(n.scripture || '', { allowWhole: true, requireBoundary: false }).map(r => r.key));
            renderDetectBar(); renderViewer(true);
          }
          showToast((isPack ? '꾸러미를' : '백업을') + ' 가져왔습니다' + (impPhotos.length ? ' (사진 ' + savedPhotos + '장)' : ''));
        }
      });
    } catch (err) {
      showToast(err && err.message ? err.message : '가져오지 못했습니다');
    }
  }

  async function handleBibleFile(file) {
    try {
      const text = await file.text();
      let raw;
      try { raw = JSON.parse(text); } catch (e) { throw new Error('JSON 파일을 읽을 수 없습니다.'); }
      const normalized = normalizeBible(raw);
      let saved = true;
      try { await idbSet('customBible', normalized); } catch (e) { saved = false; }
      useBible(normalized, 'custom');
      state.bibleVersion++;
      refreshRefsAfterBibleChange();
      closeModal();
      showToast('성경 데이터를 불러왔습니다 · ' + normalized.meta.books + '권 ' + Number(normalized.meta.verses).toLocaleString('ko-KR') + '절' + (saved ? '' : ' (이 세션에서만 사용)'));
    } catch (err) {
      showToast(err && err.message ? err.message : '성경 데이터를 불러오지 못했습니다');
    }
  }

  function refreshRefsAfterBibleChange() {
    if (state.view === 'editor' && curNote()) {
      const note = curNote();
      const refs = getNoteRefs(note);
      state.ui.activeRef = refs[0] || null;
      state.ui.manualRef = null;
      state.ui.lookupError = '';
      state.ui.prevBodyKeys = new Set(scanRefs(note.body || '', { allowWhole: false }).map(r => r.key));
      state.ui.prevScriptureKeys = new Set(scanRefs(note.scripture || '', { allowWhole: true, requireBoundary: false }).map(r => r.key));
      renderDetectBar();
      renderViewer(true);
    } else if (state.view === 'home') {
      renderHome();
    }
  }

  function resetBibleAsk() {
    openConfirm({
      title: '기본 성경으로 되돌릴까요?',
      message: '가져와 저장한 성경 데이터를 지우고, 내장된 개역한글판(1961)으로 되돌립니다. 노트 내용은 그대로 남습니다.',
      confirmText: '되돌리기',
      onConfirm: async () => {
        try {
          try { await idbDel('customBible'); } catch (e) {}
          const res = await fetch('data/bible_krv.json', { cache: 'force-cache' });
          if (!res.ok) throw new Error('성경 데이터를 불러오지 못했습니다');
          useBible(normalizeBible(await res.json()), 'bundled');
          state.bibleVersion++;
          refreshRefsAfterBibleChange();
          showToast('기본 성경(개역한글판 1961)으로 되돌렸습니다');
        } catch (err) { showToast('되돌리지 못했습니다'); }
      }
    });
  }

  function openQuickModal() {
    if (state.view !== 'editor') return;
    state.modalKind = null;
    els.modalRoot.innerHTML = '<div class="modal-backdrop"><div class="modal modal-sm" role="dialog" aria-modal="true" aria-label="말씀 빠른 이동">' +
      '<div class="modal-head"><div><div class="eyebrow">Quick Jump</div><h2 class="modal-title">말씀 빠른 이동</h2></div>' +
      '<button class="icon-btn plain sm" data-action="modal-close" aria-label="닫기">' + icon('x') + '</button></div>' +
      '<div class="quick-field">' + icon('search') + '<input id="quickInput" type="text" autocomplete="off" spellcheck="false" placeholder="책 장:절 · 예: 요 3:16, 시 23:1-6, 대하 3:17"></div>' +
      '<div class="quick-preview" id="quickPreview"><div class="quick-err" style="color:var(--faint)">구절을 입력하면 미리 보여 드립니다.</div></div>' +
      '<div class="quick-hint"><kbd>Enter</kbd> 이동 · <kbd>Esc</kbd> 닫기</div>' +
    '</div></div>';
    const input = $('#quickInput');
    if (input) input.focus();
  }

  function updateQuickPreview() {
    const input = $('#quickInput');
    const out = $('#quickPreview');
    if (!input || !out) return;
    const val = input.value.trim();
    if (!val) {
      out.innerHTML = '<div class="quick-err" style="color:var(--faint)">책 이름과 장:절을 입력해 주세요. 예: 요 3:16</div>';
      return;
    }
    const ref = parseLookup(val);
    if (!ref) {
      out.innerHTML = '<div class="quick-err">구절을 찾을 수 없어요. 예: 요 3:16 · 시 23:1-6 · 대하 3:17</div>';
      return;
    }
    const book = state.bible.books[ref.b];
    const ch = book.chapters[ref.c - 1];
    const parts = [];
    if (ref.whole) ch.forEach((t, i) => parts.push('<span class="vnum">' + (i + 1) + '</span>' + esc(t)));
    else for (let v = ref.v1; v <= ref.v2; v++) parts.push('<span class="vnum">' + v + '</span>' + esc(ch[v - 1]));
    out.innerHTML = '<div class="quick-result"><div class="qref">' + esc(book.name) + ' <span style="color:var(--accent)">' + esc(refNumText(ref)) + '</span></div><p class="qtext">' + parts.join(' ') + '</p></div>';
  }

  function applyQuickJump() {
    const input = $('#quickInput');
    if (!input) return;
    const ref = parseLookup(input.value);
    if (!ref) { updateQuickPreview(); return; }
    closeModal();
    applyRef(ref);
  }

  /* ------------------------------------------------------------
     Actions
  ------------------------------------------------------------ */
  function handleAction(action, el, e) {
    switch (action) {
      case 'toggle-theme': toggleTheme(); break;
      case 'edit-owner': openOwnerModal('edit'); break;
      case 'welcome-skip': skipWelcome(); break;
      case 'nav-notes': goHome(); break;
      case 'nav-dash':
        if (state.view === 'editor') flushSave();
        state.currentNoteId = null;
        setView('dash'); break;
      case 'save-now':
        flushSave();
        showToast(saveJSON(K.notes, state.notes) ? '저장했습니다 · 이 기기에 보관됨' : '저장하지 못했어요');
        break;
      case 'app-reload':
        if (state.view === 'editor') flushSave();
        try { sessionStorage.setItem('bmn.reloadView', JSON.stringify({ view: state.view, noteId: state.currentNoteId || '', lib: state.libraryKind })); } catch (e) {}
        location.reload();
        break;
      case 'worship-open': openWorship(el.dataset.kind, el.dataset.number); break;
      case 'worship-close': closeWorship(); break;
      case 'worship-home':
        closeWorship();
        if (state.view === 'editor') flushSave();
        state.currentNoteId = null;
        setView('dash'); break;
      case 'worship-step': stepWorship(Number(el.dataset.dir) || 1); break;
      case 'worship-fill':
        if (state.worship) { state.worship.fill = !state.worship.fill; const wv = $('.worship'); if (wv) wv.classList.toggle('is-fill', state.worship.fill); }
        break;
      case 'worship-fill-empty': {
        const w = state.worship; if (!w) break;
        closeWorship();
        state.libraryKind = w.kind === 'reading' ? 'readings' : 'hymns';
        setView('library');
        openBoardCell(w.kind, w.number);
        break;
      }
      case 'nav-library': openLibrary(el.dataset.kind); break;
      case 'open-backup': openBackupModal(); break;
      case 'new-note': newNote(); break;
      case 'open-note': openNote(el.dataset.id); break;
      case 'delete-note-ask': askDeleteNote(el.dataset.id); break;
      case 'clear-search':
        state.search = ''; els.homeSearch.value = ''; renderHome(); break;
      case 'clear-filters':
        state.search = ''; els.homeSearch.value = ''; state.prefs.homeFilter = '전체'; savePrefs(); renderHome(); break;
      case 'filter':
        state.prefs.homeFilter = el.dataset.service || '전체'; savePrefs(); renderHome(); break;
      case 'back-home': goHome(); break;
      case 'set-tab': setTab(el.dataset.tab); break;
      case 'flip-panes': toggleFlip(); break;
      case 'select-ref': selectRefByKey(el.dataset.key); break;
      case 'bible-show-all': showAllBibleRefs(); break;
      case 'bible-focus': focusBibleKey(el.dataset.key); break;
      case 'example-ref': applyRef(parseLookup(el.dataset.ref || '')); break;
      case 'font-dec': changeFont(-1); break;
      case 'font-enc': changeFont(1); break;
      case 'chapter-step': chapterStep(Number(el.dataset.dir) || 0); break;
      case 'pick-verse': pickVerse(Number(el.dataset.b), Number(el.dataset.c), Number(el.dataset.v)); break;
      case 'mobile-pane': state.ui.mobilePane = el.dataset.pane === 'viewer' ? 'viewer' : 'note'; updateMobilePane(); break;
      case 'toggle-chip-wrap': {
        const where = el.dataset.where === 'detect' ? 'detect' : 'viewer';
        state.ui.chipWrap[where] = !state.ui.chipWrap[where];
        if (where === 'detect') renderDetectBar();
        else renderViewer(true);
        break;
      }

      case 'hymn-add-open':
        state.ui.addingHymn = true; state.ui.addingReading = false;
        renderViewer(true);
        requestAnimationFrame(() => { const i = $('#newHymnInput'); if (i) i.focus(); });
        break;
      case 'hymn-add-cancel': state.ui.addingHymn = false; renderViewer(true); break;
      case 'hymn-add-submit': addHymnFromInput(); break;
      case 'hymn-chip': scrollToCard('hymn-card', el.dataset.number); break;
      case 'hymn-edit': {
        const num = el.dataset.number;
        const h = state.hymns[num];
        state.ui.editingHymn = num; state.ui.addingHymn = false;
        state.ui.photoMenu = null;
        state.ui.editDraft = { kind: 'hymn', number: num, numberInput: (h && h.number) || num, title: (h && h.title) || '', body: (h && h.lyrics) || '' };
        renderViewer(true);
        break;
      }
      case 'hymn-edit-cancel': state.ui.editingHymn = null; state.ui.editDraft = null; renderViewer(true); break;
      case 'hymn-save': saveHymnFromForm(el.dataset.number); break;
      case 'hymn-remove': removeHymn(el.dataset.number); break;

      case 'reading-add-open':
        state.ui.addingReading = true; state.ui.addingHymn = false;
        renderViewer(true);
        requestAnimationFrame(() => { const i = $('#newReadingInput'); if (i) i.focus(); });
        break;
      case 'reading-add-cancel': state.ui.addingReading = false; renderViewer(true); break;
      case 'reading-add-submit': addReadingFromInput(); break;
      case 'reading-chip': scrollToCard('reading-card', el.dataset.number); break;
      case 'reading-edit': {
        const num = el.dataset.number;
        const r = state.readings[num];
        state.ui.editingReading = num; state.ui.addingReading = false;
        state.ui.photoMenu = null;
        state.ui.editDraft = { kind: 'reading', number: num, numberInput: (r && r.number) || num, title: (r && r.title) || '', body: (r && r.text) || '' };
        renderViewer(true);
        break;
      }
      case 'reading-edit-cancel': state.ui.editingReading = null; state.ui.editDraft = null; renderViewer(true); break;
      case 'reading-save': saveReadingFromForm(el.dataset.number); break;
      case 'reading-remove': removeReading(el.dataset.number); break;

      case 'photo-add-open':
        state.ui.photoMenu = { kind: el.dataset.kind === 'reading' ? 'reading' : 'hymn', number: String(el.dataset.number || '') };
        renderViewer(true);
        break;
      case 'photo-add-cancel': state.ui.photoMenu = null; renderViewer(true); break;
      case 'photo-pick': pickPhotoSource(el); break;
      case 'photo-open': openLightbox(el.dataset.kind, el.dataset.number, el.dataset.photo); break;
      case 'photo-view': {
        const vKind = el.dataset.kind === 'reading' ? 'reading' : 'hymn';
        const vNum = String(el.dataset.number || '');
        state.ui.photoView[photoViewKey(vKind, vNum)] = el.dataset.view === 'orig' ? 'orig' : 'scan';
        if (state.lightbox) renderLightbox();
        if (state.view === 'editor') renderViewer(true);
        if (state.view === 'library') renderLibrary();
        break;
      }
      case 'photo-rotate': rotatePhoto(el.dataset.kind === 'reading' ? 'reading' : 'hymn', String(el.dataset.number || ''), el.dataset.photo); break;
      case 'photo-edit-open': {
        const eKind = el.dataset.kind === 'reading' ? 'reading' : 'hymn';
        const eNum = String(el.dataset.number || '');
        closeLightbox();
        openScanModal({ kind: eKind, dest: 'photo', number: eNum, existingPhotoId: el.dataset.photo || '', noteId: state.currentNoteId || '' });
        break;
      }
      case 'quick-scan': {
        const qDest = el.dataset.dest === 'library' ? 'library' : 'note';
        const qKind = qDest === 'library' ? scanKindFromLibKind(state.libraryKind) : (el.dataset.kind === 'reading' ? 'reading' : 'hymn');
        openScanChooser(qKind, qDest);
        break;
      }
      case 'scan-src-pick': {
        const sKind = el.dataset.kind === 'reading' ? 'reading' : 'hymn';
        const sDest = el.dataset.dest === 'library' ? 'library' : 'note';
        state.ui.photoTarget = { kind: sKind, number: '', inModal: false, dest: sDest };
        state.modalKind = null;
        els.modalRoot.innerHTML = '';
        const sInp = el.dataset.mode === 'camera' ? els.photoCameraInput : els.photoGalleryInput;
        if (sInp) { try { sInp.click(); } catch (e) {} }
        break;
      }
      case 'scan-close': closeModal(); break;
      case 'scan-rotate': scanRotate(); break;
      case 'scan-crop-reset': scanCropReset(); break;
      case 'scan-mode': scanSetMode(el.dataset.mode); break;
      case 'scan-ocr': runScanOcr(); break;
      case 'scan-save': saveScanModal(); break;
      case 'photo-delete-ask':
        closeLightbox();
        askDeletePhoto(el.dataset.kind === 'reading' ? 'reading' : 'hymn', String(el.dataset.number || ''), el.dataset.photo);
        break;
      case 'lightbox-close': closeLightbox(); break;
      case 'lightbox-step': stepLightbox(Number(el.dataset.dir) || 1); break;
      case 'modal-photo-remove': {
        const id = el.dataset.id;
        const list = state.modalPhotos || [];
        const found = list.find(p => p.id === id);
        if (found && !found.temp) state.modalDeletedPhotoIds = (state.modalDeletedPhotoIds || []).concat(id);
        state.modalPhotos = list.filter(p => p.id !== id);
        renderLibPhotoList();
        break;
      }

      case 'lib-switch':
        state.libraryKind = el.dataset.kind === 'readings' ? 'readings' : 'hymns';
        renderLibrary(); updateNav(); break;
      case 'lib-view':
        state.prefs.libView = el.dataset.view === 'cards' ? 'cards' : 'board'; savePrefs();
        renderLibrary(); break;
      case 'board-cell': openBoardCell(state.libraryKind === 'readings' ? 'reading' : 'hymn', String(el.dataset.number || '')); break;
      case 'board-pick': {
        const bKind = el.dataset.kind === 'reading' ? 'reading' : 'hymn';
        const bNum = String(el.dataset.number || '');
        if (!bNum) break;
        state.ui.photoTarget = { kind: bKind, number: bNum, inModal: false, dest: 'library', lockNumber: true };
        state.modalKind = null;
        els.modalRoot.innerHTML = '';
        const bInp = el.dataset.mode === 'camera' ? els.photoCameraInput : els.photoGalleryInput;
        if (bInp) { try { bInp.click(); } catch (e) {} }
        break;
      }
      case 'board-type': {
        const tKind = el.dataset.kind === 'reading' ? 'readings' : 'hymns';
        const tNum = String(el.dataset.number || '');
        closeModal();
        openLibForm(tKind, null, { kind: tKind, num: tNum, title: '', text: '', photos: [], deleted: [] }, tNum);
        break;
      }
      case 'score-import': { const f = $('#scoreFileInput'); if (f) f.click(); break; }
      case 'lyrics-import': { const f = $('#lyricsFileInput'); if (f) f.click(); break; }
      case 'dash-search-clear': { state.dashQuery = null; renderDash(); break; }
      case 'score-delete-ask':
        openConfirm({ title: '불러온 악보를 모두 지울까요?', message: '이 기기에 불러온 악보 ' + scoreTotal() + '장을 지웁니다. 직접 찍은 사진과 가사는 그대로 남습니다.', confirmText: '모두 지우기', danger: true, onConfirm: () => { deleteAllScores(); } });
        break;
      case 'export-pack': exportPack(el.dataset.kind === 'reading' ? 'reading' : 'hymn'); break;
      case 'lib-new': openLibForm(state.libraryKind, null); break;
      case 'lib-edit': openLibForm(el.dataset.kind === 'readings' ? 'readings' : 'hymns', el.dataset.number); break;
      case 'lib-delete-ask': askDeleteLib(el.dataset.kind === 'readings' ? 'readings' : 'hymns', el.dataset.number); break;

      case 'modal-close': closeModal(); break;
      case 'confirm-ok': {
        const fn = state.pendingConfirm;
        state.pendingConfirm = null;
        closeModal();
        if (fn) fn();
        break;
      }
      case 'export-json': exportAll(); break;
      case 'import-json-trigger': { const f = $('#fileBackup'); if (f) f.click(); break; }
      case 'import-bible-trigger': { const f = $('#fileBible'); if (f) f.click(); break; }
      case 'reset-bible': resetBibleAsk(); break;
      case 'quick-jump': openQuickModal(); break;
      default: break;
    }
  }

  function snapshotLibDraft() {
    const form = $('#libForm');
    if (!form) return null;
    return {
      kind: form.dataset.kind || state.libraryKind,
      oldNumber: form.dataset.old || '',
      num: $('#libNum') ? $('#libNum').value : '',
      title: $('#libTitleInput') ? $('#libTitleInput').value : '',
      text: $('#libText') ? $('#libText').value : '',
      photos: (state.modalPhotos || []).slice(),
      deleted: (state.modalDeletedPhotoIds || []).slice()
    };
  }

  function pickPhotoSource(el) {
    const kind = el.dataset.kind === 'reading' ? 'reading' : 'hymn';
    const inModal = !!(el.closest && el.closest('#libForm'));
    let number = String(el.dataset.number || '');
    if (inModal) {
      const ni = $('#libNum');
      const parsed = parseNumList(ni ? ni.value : '');
      number = parsed[0] || '';
      if (!number) { showToast('사진을 추가하려면 번호를 먼저 입력해 주세요'); if (ni) ni.focus(); return; }
      state.libDraft = snapshotLibDraft();
    }
    if (!number) return;
    state.ui.photoTarget = { kind: kind, number: number, inModal: inModal };
    state.ui.photoMenu = null;
    if (!inModal) renderViewer(true);
    const input = el.dataset.mode === 'camera' ? els.photoCameraInput : els.photoGalleryInput;
    if (input) { try { input.click(); } catch (e) {} }
  }

  function scrollToCard(selector, number) {
    if (!els.viewerBody || !number) return;
    let card = null;
    try { card = els.viewerBody.querySelector('.' + selector + '[data-number="' + CSS.escape(number) + '"]'); } catch (e) { card = null; }
    if (!card) return;
    // 오른쪽 패널 안에서만 스크롤 — 페이지나 왼쪽 노트를 움직이지 않음 (v5)
    const vb = els.viewerBody;
    const top = card.getBoundingClientRect().top - vb.getBoundingClientRect().top + vb.scrollTop - 6;
    const max = Math.max(0, vb.scrollHeight - vb.clientHeight);
    const target = Math.min(max, Math.max(0, top));
    try { vb.scrollTo({ top: target, behavior: 'smooth' }); } catch (e) { vb.scrollTop = target; }
  }

  /* ------------------------------------------------------------
     Events
  ------------------------------------------------------------ */
  let dividerDragging = false;

  function onDividerDown(e) {
    if (isNarrow()) return;
    e.preventDefault();
    dividerDragging = true;
    els.divider.classList.add('dragging');
    document.body.classList.add('resizing');
  }
  function onDividerMove(e) {
    if (!dividerDragging) return;
    const rect = els.split.getBoundingClientRect();
    const cs = getComputedStyle(els.split);
    const padL = parseFloat(cs.paddingLeft) || 0;
    const padR = parseFloat(cs.paddingRight) || 0;
    const inner = rect.width - padL - padR - 16;
    if (inner <= 0) return;
    const x = (e.touches && e.touches[0] ? e.touches[0].clientX : e.clientX);
    const px = state.prefs.flipped ? (rect.right - padR - x - 8) : (x - rect.left - padL);
    const ratio = clamp(px / inner, 0.3, 0.68);
    state.prefs.noteRatio = Math.round(ratio * 1000) / 1000;
    els.split.style.setProperty('--note-ratio', state.prefs.noteRatio);
    els.divider.setAttribute('aria-valuenow', Math.round(state.prefs.noteRatio * 100));
  }
  function onDividerUp() {
    if (!dividerDragging) return;
    dividerDragging = false;
    els.divider.classList.remove('dragging');
    document.body.classList.remove('resizing');
    savePrefs();
  }
  function onDividerKey(e) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const dir = e.key === 'ArrowRight' ? 1 : -1;
    const delta = (state.prefs.flipped ? -dir : dir) * 0.02;
    const ratio = clamp((Number(state.prefs.noteRatio) || 0.46) + delta, 0.3, 0.68);
    state.prefs.noteRatio = Math.round(ratio * 1000) / 1000;
    savePrefs();
    applySplitPrefs();
  }

  /* ------------------------------------------------------------
     Keyboard focus — Tab 이동 · 본문 들여쓰기 (iPad 외장 키보드 포함)
  ------------------------------------------------------------ */
  const NOTE_FIELD_IDS = ['noteTitle', 'noteDate', 'noteTime', 'noteService', 'notePreacher', 'noteScripture', 'noteHymns', 'noteReadings', 'noteBody'];
  const NOTE_INDENT = '  ';
  let kbFocusEl = null;

  function clearKbFocus() {
    if (kbFocusEl) { kbFocusEl.classList.remove('kb-focus'); kbFocusEl = null; }
  }
  /* 왼쪽 노트 패널 안에서만 세로로 스크롤 — scrollIntoView는 페이지를 옆으로 밀 수 있어 쓰지 않음 (v5) */
  function scrollNoteFieldIntoView(el) {
    const sc = els.noteScroll;
    if (!sc || !el || !sc.contains(el)) return;
    try {
      const er = el.getBoundingClientRect();
      const sr = sc.getBoundingClientRect();
      const pad = 12;
      if (er.top < sr.top + pad) { sc.scrollTop = Math.max(0, sc.scrollTop - (sr.top + pad - er.top)); return; }
      if (er.height <= sr.height - pad * 2 && er.bottom > sr.bottom - pad) sc.scrollTop += er.bottom - (sr.bottom - pad);
    } catch (e) { /* layout unavailable */ }
  }
  function focusNoteField(id) {
    const el = document.getElementById(id);
    if (!el) return false;
    clearKbFocus();
    try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (e2) {} }
    if (document.activeElement !== el) { try { el.focus(); } catch (e) {} }
    el.classList.add('kb-focus');
    kbFocusEl = el;
    scrollNoteFieldIntoView(el);
    return true;
  }
  function noteFormOpen() {
    return state.view === 'editor' && !els.modalRoot.innerHTML.trim() && !state.lightbox && !state.ui.editingHymn && !state.ui.editingReading && !state.ui.photoMenu;
  }
  function syncNoteBodyAfterTab(ta) {
    try { ta.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) { /* older browsers */ }
  }
  /* 설교 본문 textarea: Tab = 2칸 들여쓰기, Shift+Tab = 내어쓰기(내어쓸 들여쓰기가 없으면 이전 칸으로 이동) */
  function indentNoteBody(outdent) {
    const ta = els.noteBody;
    if (!ta) return false;
    const v = ta.value;
    const s = ta.selectionStart, e = ta.selectionEnd;
    if (s == null || e == null) return false;
    const lineStart = v.lastIndexOf('\n', s - 1) + 1;
    let lineEnd = v.indexOf('\n', e);
    if (lineEnd < 0) lineEnd = v.length;
    const block = v.slice(lineStart, lineEnd);
    const lines = block.split('\n');
    if (!outdent) {
      if (s === e) {
        ta.value = v.slice(0, s) + NOTE_INDENT + v.slice(e);
        ta.selectionStart = ta.selectionEnd = s + NOTE_INDENT.length;
      } else {
        const next = lines.map(ln => NOTE_INDENT + ln).join('\n');
        ta.value = v.slice(0, lineStart) + next + v.slice(lineEnd);
        ta.selectionStart = s + NOTE_INDENT.length;
        ta.selectionEnd = e + (next.length - block.length);
      }
      syncNoteBodyAfterTab(ta);
      return true;
    }
    let removedTotal = 0;
    const stripped = lines.map(ln => {
      let rem = 0;
      if (ln[0] === '\t') rem = 1;
      else { while (rem < NOTE_INDENT.length && ln[rem] === ' ') rem++; }
      removedTotal += rem;
      return ln.slice(rem);
    });
    if (!removedTotal) return false;
    const firstRem = lines[0].length - stripped[0].length;
    const next = stripped.join('\n');
    ta.value = v.slice(0, lineStart) + next + v.slice(lineEnd);
    ta.selectionStart = Math.max(lineStart, s - firstRem);
    ta.selectionEnd = Math.max(ta.selectionStart, e - removedTotal);
    syncNoteBodyAfterTab(ta);
    return true;
  }

  function bindEvents() {
    document.addEventListener('keydown', e => {
      if (!state.worship) return;
      const typing = e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); closeWorship(); }
      else if (!typing && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); e.stopImmediatePropagation(); stepWorship(e.key === 'ArrowRight' ? 1 : -1); }
    }, true);
    let wTouch = null;
    document.addEventListener('touchstart', e => {
      if (!state.worship || !e.target.closest || !e.target.closest('#worshipBody') || e.touches.length !== 1) { wTouch = null; return; }
      wTouch = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() };
    }, { passive: true });
    document.addEventListener('touchend', e => {
      if (!wTouch || !state.worship || (state.worship && state.worship.fill)) { wTouch = null; return; }
      const t = e.changedTouches[0]; const dx = t.clientX - wTouch.x, dy = t.clientY - wTouch.y;
      const quick = Date.now() - wTouch.t < 700;
      wTouch = null;
      if (quick && Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) stepWorship(dx < 0 ? 1 : -1);
    }, { passive: true });
    document.addEventListener('submit', e => {
      const fid = e.target && e.target.id;
      if (fid === 'dashFindHymn' || fid === 'dashFindReading') { e.preventDefault(); dashSubmit(fid === 'dashFindReading' ? 'reading' : 'hymn'); return; }
      if (fid === 'worshipJump') {
        e.preventDefault();
        const wi = $('#worshipJumpInput'); const wn = parseNumList(wi ? wi.value : '')[0] || '';
        if (state.worship && wn) { if (state.worship.kind === 'hymn' && Number(wn) > HYMN_MAX) { showToast('찬송가는 1~' + HYMN_MAX + '장입니다'); return; } openWorship(state.worship.kind, wn); }
        return;
      }
      if (e.target && e.target.id === 'boardJump') { e.preventDefault(); const i = $('#boardJumpInput'); boardJump(i ? i.value : ''); }
    });
    // --- static inputs ---
    els.homeSearch.addEventListener('input', () => {
      state.search = els.homeSearch.value;
      els.searchClear.hidden = !state.search;
      renderHome();
    });
    els.noteTitle.addEventListener('input', () => {
      const n = curNote(); if (!n) return;
      n.title = els.noteTitle.value;
      els.crumbTitle.textContent = n.title || '새 노트';
      scheduleSave();
    });
    const onDate = () => {
      const n = curNote(); if (!n) return;
      n.date = els.noteDate.value || todayISO();
      if (els.noteDateDisplay) els.noteDateDisplay.textContent = fmtDateShort(n.date);
      applyAutoService(true);
      scheduleSave();
    };
    els.noteDate.addEventListener('change', onDate);
    els.noteDate.addEventListener('input', onDate);
    if (els.noteTime) {
      const onTime = () => {
        const n = curNote(); if (!n) return;
        n.time = TIME_RE.test(els.noteTime.value) ? els.noteTime.value : '';
        syncTimePlaceholder();
        applyAutoService(true);
        scheduleSave();
      };
      els.noteTime.addEventListener('change', onTime);
      els.noteTime.addEventListener('input', onTime);
    }
    els.noteService.addEventListener('change', () => {
      const n = curNote(); if (!n) return;
      n.service = els.noteService.value;
      n.serviceManual = true;
      updateServiceAutoHint(n);
      scheduleSave();
    });
    els.notePreacher.addEventListener('input', () => { const n = curNote(); if (!n) return; n.preacher = els.notePreacher.value; scheduleSave(); });
    els.noteScripture.addEventListener('input', onScriptureInput);
    els.noteHymns.addEventListener('input', onHymnsInput);
    els.noteReadings.addEventListener('input', onReadingsInput);
    els.noteBody.addEventListener('input', onBodyInput);

    // --- divider drag ---
    els.divider.addEventListener('pointerdown', onDividerDown);
    window.addEventListener('pointermove', onDividerMove);
    window.addEventListener('pointerup', onDividerUp);
    window.addEventListener('pointercancel', onDividerUp);
    els.divider.addEventListener('keydown', onDividerKey);

    // --- delegated click ---
    // 성경 구절 칩·장 이동처럼 오른쪽 말씀 창만 바꾸는 동작은 타이핑 중인 에디터의 포커스를 빼앗지 않음 (v5)
    const KEEP_FOCUS_ACTIONS = { 'select-ref': 1, 'bible-focus': 1, 'bible-show-all': 1, 'pick-verse': 1, 'chapter-step': 1, 'toggle-chip-wrap': 1, 'set-tab': 1, 'flip-panes': 1, 'font-dec': 1, 'font-enc': 1 };
    document.addEventListener('click', e => {
      const el = e.target.closest ? e.target.closest('[data-action]') : null;
      if (!el) return;
      const keep = !!KEEP_FOCUS_ACTIONS[el.dataset.action];
      const prev = keep ? document.activeElement : null;
      // backdrop click closes modal
      handleAction(el.dataset.action, el, e);
      if (keep && prev && prev !== document.activeElement && !(prev.classList && prev.classList.contains('modal-backdrop')) && prev.closest && prev.closest('#paneNote')) {
        try { prev.focus({ preventScroll: true }); } catch (err) { try { prev.focus(); } catch (e2) {} }
      }
    });
    document.addEventListener('mousedown', e => {
      const t = e.target;
      if (t && t.classList && t.classList.contains('modal-backdrop')) {
        // 스캔 모달은 자르기 작업이 날아가지 않게 바깥 클릭으로 닫지 않음
        if (state.modalKind === 'scan') return;
        closeModal(); return;
      }
      // 구절 칩·탭·글자 크기 버튼을 눌러도 포커스가 옮겨가지 않게 (iPad 키보드·자동완성 바 유지, v5)
      const pill = t && t.closest ? t.closest(
        '#detectPills .ref-pill, #detectToggle, ' +
        '#paneViewer .tab, #paneViewer .flip-btn, #paneViewer .ref-pill, #paneViewer .chip-toggle, ' +
        '#paneViewer .font-ctrl button, #paneViewer .chapter-nav button, #paneViewer .bible-block-head .btn, #paneViewer .bible-chip-row button'
      ) : null;
      if (pill) e.preventDefault();
    });

    // --- delegated input ---
    document.addEventListener('input', e => {
      const t = e.target;
      if (!t || !t.id) return;
      if (t.id === 'lookupInput') {
        state.ui.lookupValue = t.value;
        if (state.ui.lookupError) {
          state.ui.lookupError = '';
          const err = t.closest('.lookup-wrap') ? t.closest('.lookup-wrap').querySelector('.lookup-error') : null;
          if (err) err.remove();
        }
      } else if (t.id === 'quickInput') {
        updateQuickPreview();
      } else if (t.id === 'ownerNameInput') {
        updateOwnerPreview();
      } else if (t.id === 'scanStrength') {
        const sc = state.scan;
        if (sc) {
          sc.strength = clamp(Number(t.value) || 0, 0, 100);
          const v = $('#scanStrengthVal'); if (v) v.textContent = String(Math.round(sc.strength));
          scheduleScanPreview();
        }
      } else if (t.id === 'scanNumber' || t.id === 'scanTitle' || t.id === 'scanText') {
        const sc = state.scan;
        if (sc) {
          if (t.id === 'scanNumber') {
            sc.edited.number = true;
            const sel = $('#scanApply'); if (sel && sc.applyAuto) sel.value = scanDefaultApply(sc);
          } else if (t.id === 'scanTitle') sc.edited.title = true;
          else sc.edited.text = true;
        }
      }
      const draft = state.ui.editDraft;
      if (draft) {
        if (t.id === 'editHymnNumber' || t.id === 'editReadingNumber') draft.numberInput = t.value;
        else if (t.id === 'editHymnTitle' || t.id === 'editReadingTitle') draft.title = t.value;
        else if (t.id === 'editHymnLyrics' || t.id === 'editReadingText') draft.body = t.value;
      }
    });

    // --- delegated change (file inputs) ---
    document.addEventListener('change', e => {
      const t = e.target;
      if (!t) return;
      if (t.matches && t.matches('[data-scan-opt]')) {
        state.prefs.photoScan = !!t.checked;
        state.prefs.scanMode = t.checked ? 'strong' : 'orig';
        savePrefs();
        $$('[data-scan-opt]').forEach(cb => { cb.checked = !!t.checked; });
        showToast(t.checked ? '사진은 스캔(진하게) 모드로 먼저 열립니다 · 모달에서 바꿀 수 있어요' : '사진은 원본(컬러) 모드로 먼저 열립니다 · 모달에서 바꿀 수 있어요');
        return;
      }
      if (!t.id) return;
      if (t.id === 'scanApply') { const sc = state.scan; if (sc) sc.applyAuto = false; return; }
      if (t.id === 'lyricsFileInput' && t.files && t.files[0]) { const f = t.files[0]; t.value = ''; closeModal(); importLyricsFile(f); return; }
      if (t.id === 'scoreFileInput' && t.files && t.files.length) { const fs = Array.from(t.files); t.value = ''; closeModal(); importScoreFiles(fs); return; }
      if (t.id === 'fileBackup' && t.files && t.files[0]) { const f = t.files[0]; t.value = ''; handleBackupFile(f); }
      else if (t.id === 'fileBible' && t.files && t.files[0]) { const f = t.files[0]; t.value = ''; handleBibleFile(f); }
      else if (t.id === 'photoCameraInput' || t.id === 'photoGalleryInput') {
        const files = t.files ? Array.from(t.files) : [];
        const target = state.ui.photoTarget;
        t.value = '';
        if (files.length && target) handlePhotoFiles(files, target);
        else if (files.length && !target) showToast('사진을 추가할 곳을 먼저 선택해 주세요');
      }
    });

    // --- keyboard ---
    document.addEventListener('keydown', e => {
      const t = e.target;
      // --- Tab: 제목 → 날짜 → 시간 → 예배 구분 → 설교자 → 본문 말씀 → 찬송가 → 교독문 → 설교 본문 ---
      if (e.key === 'Tab' && !e.altKey && !e.ctrlKey && !e.metaKey) {
        if (state.view !== 'editor' || !noteFormOpen()) return;
        const fid = t && t.id ? NOTE_FIELD_IDS.indexOf(t.id) : -1;
        if (fid < 0) return; // 그 밖의 버튼·링크는 브라우저 기본 순서대로
        e.preventDefault();
        if (t === els.noteBody) {
          if (e.shiftKey) {
            if (indentNoteBody(true)) return; // 들여쓰기 해제
            focusNoteField('noteReadings'); // 내어쓸 것이 없으면 이전 칸으로
          } else {
            indentNoteBody(false); // 본문 안 Tab은 들여쓰기
          }
          return;
        }
        const dir = e.shiftKey ? -1 : 1;
        const nextId = NOTE_FIELD_IDS[(fid + dir + NOTE_FIELD_IDS.length) % NOTE_FIELD_IDS.length];
        focusNoteField(nextId);
        return;
      }
      // 본문 안 Esc: 다음 칸(맨 처음 제목 칸)으로
      if (e.key === 'Escape' && t === els.noteBody && state.view === 'editor' && noteFormOpen()) {
        e.preventDefault();
        focusNoteField(NOTE_FIELD_IDS[0]);
        return;
      }
      if (e.key === 'Escape') {
        if (els.modalRoot.innerHTML.trim()) { e.preventDefault(); closeModal(); return; }
        if (state.lightbox) { e.preventDefault(); closeLightbox(); return; }
        if (state.view === 'editor' && (state.ui.editingHymn || state.ui.editingReading)) {
          state.ui.editingHymn = null; state.ui.editingReading = null; state.ui.editDraft = null; renderViewer(true); return;
        }
        if (state.ui.photoMenu) { state.ui.photoMenu = null; if (state.view === 'editor') renderViewer(true); return; }
        return;
      }
      if (state.lightbox && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        e.preventDefault(); stepLightbox(e.key === 'ArrowRight' ? 1 : -1); return;
      }
      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === 'k') {
        if (state.view === 'editor' && !els.modalRoot.innerHTML.trim() && !state.lightbox) { e.preventDefault(); openQuickModal(); }
        return;
      }
      if (e.key === 'Enter' && t && t.id === 'lookupInput') { e.preventDefault(); applyLookup(); return; }
      if (e.key === 'Enter' && t && t.id === 'quickInput') { e.preventDefault(); applyQuickJump(); return; }
      if (e.key === 'Enter' && t && t.id === 'newHymnInput') { e.preventDefault(); addHymnFromInput(); return; }
      if (e.key === 'Enter' && t && t.id === 'newReadingInput') { e.preventDefault(); addReadingFromInput(); return; }
      if ((e.key === 'Enter' || e.key === ' ') && t && t.matches && t.matches('.note-card[data-action="open-note"]')) {
        e.preventDefault(); openNote(t.dataset.id); return;
      }
      if ((e.key === 'Enter' || e.key === ' ') && t && t.matches && t.matches('.lib-card.add-card')) {
        e.preventDefault(); handleAction('lib-new', t, e); return;
      }
    });

    document.addEventListener('focusout', e => {
      if (e.target && e.target.classList) e.target.classList.remove('kb-focus');
      if (kbFocusEl === e.target) kbFocusEl = null;
    });
    document.addEventListener('pointerdown', () => { clearKbFocus(); }, true);

    // --- 스캔 모달 자르기 프레임 드래그 (터치·마우스 공통) ---
    document.addEventListener('pointerdown', e => {
      if (state.scan && e.target && e.target.closest && e.target.closest('#scanCrop')) onScanPointerDown(e);
    });
    window.addEventListener('resize', () => { if (state.scan) layoutScanCrop(); });
    if (els.modalRoot) els.modalRoot.addEventListener('scroll', () => { if (state.scan) layoutScanCrop(); }, true);
    window.addEventListener('orientationchange', () => { setTimeout(() => { if (state.scan) layoutScanCrop(); }, 250); });

    // --- persist pending edits on leave ---
    window.addEventListener('pagehide', () => { if (state.view === 'editor') flushSave(); });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && state.view === 'editor') flushSave(); });
  }

  /* ------------------------------------------------------------
     Service worker
  ------------------------------------------------------------ */
  /* 새 버전(서비스 워커)을 받았을 때 — 오래된 캐시본을 잡고 있지 않도록 한 줄 안내 */
  function showUpdateBanner() {
    if (document.getElementById('updateBanner')) return;
    const el = document.createElement('div');
    el.id = 'updateBanner';
    el.className = 'update-banner';
    el.setAttribute('role', 'status');
    el.innerHTML = '<span class="ub-text">새 버전이 있어요</span>' +
      '<button type="button" class="ub-btn" id="updateReloadBtn">새로고침</button>' +
      '<button type="button" class="ub-close" id="updateCloseBtn" aria-label="알림 닫기">' + icon('x') + '</button>';
    document.body.appendChild(el);
    const btn = el.querySelector('#updateReloadBtn');
    const close = el.querySelector('#updateCloseBtn');
    if (btn) btn.addEventListener('click', () => { btn.disabled = true; btn.textContent = '불러오는 중…'; location.reload(); });
    if (close) close.addEventListener('click', () => { el.remove(); });
  }

  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    const okProto = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (!okProto) return;
    const hadController = !!navigator.serviceWorker.controller;
    let notified = false;
    const notify = () => { if (notified) return; notified = true; showUpdateBanner(); };
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) notify(); });
    const reg = () => {
      navigator.serviceWorker.register('./sw.js').then(registration => {
        if (registration.waiting) notify();
        registration.addEventListener('updatefound', () => {
          const w = registration.installing;
          if (!w) return;
          w.addEventListener('statechange', () => {
            if (w.state === 'installed' && navigator.serviceWorker.controller) notify();
          });
        });
        const check = () => { try { const p = registration.update(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* offline */ } };
        document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
        window.addEventListener('online', check);
        setInterval(check, 30 * 60 * 1000);
      }).catch(() => { /* offline caching unavailable */ });
    };
    if (document.readyState === 'complete') reg();
    else window.addEventListener('load', reg);
  }

  /* ------------------------------------------------------------
     Init
  ------------------------------------------------------------ */
  async function init() {
    cacheEls();
    if (state.prefs.homeFilter !== '전체' && !allServiceNames().includes(state.prefs.homeFilter)) state.prefs.homeFilter = '전체';
    applyTheme();
    els.noteGrid.innerHTML = '<div class="empty-state"><p>말씀을 준비하고 있어요…</p></div>';

    try {
      await loadBibleFromSource();
    } catch (err) {
      els.viewHome.hidden = false;
      els.noteGrid.innerHTML = '<div class="empty-state"><div class="empty-art">' + icon('book') + '</div><h3>성경 데이터를 불러오지 못했어요</h3><p>인터넷 연결과 배포 상태를 확인한 뒤 새로고침해 주세요. (' + esc(err && err.message ? err.message : '알 수 없는 오류') + ')</p></div>';
      return;
    }

    seedIfNeeded();
    state.notes = state.notes.map(normalizeNote);
    await loadPhotosFromIdb();
    applyVerseSize();
    applySplitPrefs();
    updateMobilePane();
    setSaveState('idle');
    bindEvents();
    let restored = false;
    try {
      const rv = JSON.parse(sessionStorage.getItem('bmn.reloadView') || 'null');
      sessionStorage.removeItem('bmn.reloadView');
      if (rv && rv.view === 'editor' && rv.noteId && state.notes.some(n => n.id === rv.noteId)) { openNote(rv.noteId); restored = true; }
      else if (rv && rv.view === 'library') { state.libraryKind = rv.lib === 'readings' ? 'readings' : 'hymns'; setView('library'); restored = true; }
      else if (rv && rv.view === 'home') { setView('home'); restored = true; }
    } catch (e) {}
    if (!restored) setView('dash');
    updateOwnerUI();
    registerSW();

    if (!state.prefs.ownerPrompted) {
      setTimeout(() => {
        if ((state.view === 'home' || state.view === 'dash') && !els.modalRoot.innerHTML.trim()) openOwnerModal('welcome');
      }, 420);
    }

    try {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
        if (state.prefs.theme !== 'light' && state.prefs.theme !== 'dark') applyTheme();
      });
    } catch (e) { /* older browsers */ }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
