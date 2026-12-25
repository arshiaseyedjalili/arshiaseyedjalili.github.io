import { SPACES, MAP_MARKERS, POINTS_OF_INTEREST } from '../worldConfig.js?v=4.0';

const GATE_META = [
  {
    idx: 0,
    accent: '#00F0FF',
    pillEN: 'I · Foundation',
    pillFA: '۱ · بنیادها',
    shortEN: 'GATE I · FOUNDATION',
    shortFA: 'دروازه ۱ · بنیادها',
    colEN: 'GATE I · CORE SKILLS',
    colFA: 'دروازه ۱ · تندیس و مهارت‌ها'
  },
  {
    idx: 1,
    accent: '#FFB84D',
    pillEN: 'II · Heritage',
    pillFA: '۲ · میراث و تحصیل',
    shortEN: 'GATE II · HERITAGE',
    shortFA: 'دروازه ۲ · میراث',
    colEN: 'GATE II · EDUCATION',
    colFA: 'دروازه ۲ · مراحل تحصیلی'
  },
  {
    idx: 2,
    accent: '#7B61FF',
    pillEN: 'III · Research',
    pillFA: '۳ · تجربه و تدریس',
    shortEN: 'GATE III · RESEARCH',
    shortFA: 'دروازه ۳ · تجربه',
    colEN: 'GATE III · EXPERIENCE',
    colFA: 'دروازه ۳ · تجربه کاری'
  },
  {
    idx: 3,
    accent: '#FF9F43',
    pillEN: 'IV · Foundry',
    pillFA: '۴ · کارگاه پروژه‌ها',
    shortEN: 'GATE IV · FOUNDRY',
    shortFA: 'دروازه ۴ · کارگاه',
    colEN: 'GATE IV · AI PROJECTS',
    colFA: 'دروازه ۴ · پروژه‌های AI'
  },
  {
    idx: 4,
    accent: '#34D399',
    pillEN: 'V · Legacy',
    pillFA: '۵ · افتخارات و میراث',
    shortEN: 'GATE V · LEGACY',
    shortFA: 'دروازه ۵ · میراث معنوی',
    colEN: 'GATE V · HONORS & LEGACY',
    colFA: 'دروازه ۵ · رکوردها و میراث'
  }
];

const MARKER_SHORT_FA = {
  cave_statue: 'تندیس پرچم‌دار',
  skill_python: 'پایتون و PyTorch',
  skill_mldl: 'یادگیری ماشین و عمیق',
  skill_cv: 'بینایی ماشین (Grad-CAM)',
  skill_rag: 'هوش عامل‌محور و RAG',
  iran_philosophy: 'فلسفه عصر فناوری',
  edu_stage1: 'کاردانی شبکه‌های رایانه‌ای',
  edu_stage2: 'کارشناسی توسعه وب',
  edu_stage3: 'دانشجوی MBA دانشگاه تهران',
  work_ariaz: 'هلدینگ آریاز',
  work_rec: 'رهبر سیستم توصیه‌گر',
  work_perarin: 'پرارین پارس (فعلی)',
  work_teaching: 'تدریس دانشگاهی هوش مصنوعی',
  proj_igp: 'پلتفرم چندوجهی IGP',
  proj_inversion: 'پژوهش Inversion Paradox',
  proj_speech: 'تبدیل گفتار فارسی آفلاین',
  proj_gradcam: 'تحلیل ضایعات پوستی (XAI)',
  rec_camx: 'رکورد CAMX (۹۳٫۴۳٪)',
  rec_sahifeh: 'صحیفه برهان و پسر AI',
  sacred_zulfiqar: 'ذوالفقار و نگین عقیق',
  sacred_quran: 'قرآن کریم و نهج‌البلاغه'
};

const POI_CATEGORY_FA = {
  cave_statue: 'دروازه ۱ · هویت و نمایه اصلی',
  skill_python: 'دروازه ۱ · مهارت‌های هسته (۱ از ۴)',
  skill_mldl: 'دروازه ۱ · مهارت‌های هسته (۲ از ۴)',
  skill_cv: 'دروازه ۱ · مهارت‌های هسته (۳ از ۴)',
  skill_rag: 'دروازه ۱ · مهارت‌های هسته (۴ از ۴)',
  iran_philosophy: 'دروازه ۲ · نظریه تمدنی فناوری',
  edu_stage1: 'دروازه ۲ · تحصیلات — مرحله ۱ [تکمیل‌شده]',
  edu_stage2: 'دروازه ۲ · تحصیلات — مرحله ۲ [فعلی]',
  edu_stage3: 'دروازه ۲ · تحصیلات — مرحله ۳ [فعلی]',
  work_ariaz: 'دروازه ۳ · تجربه کاری — سمت ۱ [پیشین]',
  work_rec: 'دروازه ۳ · تجربه کاری — پروژه قراردادی',
  work_perarin: 'دروازه ۳ · تجربه کاری — سمت ۳ [فعلی]',
  work_teaching: 'دروازه ۳ · تدریس و انتقال دانش',
  proj_igp: 'دروازه ۴ · محصول هوش مصنوعی [۲۰۲۵ · Apache-2.0]',
  proj_inversion: 'دروازه ۴ · پژوهش یادگیری ماشین مالی [۲۰۲۶]',
  proj_speech: 'دروازه ۴ · هوش مصنوعی گفتار',
  proj_gradcam: 'دروازه ۴ · هوش مصنوعی تبیین‌پذیر (XAI)',
  rec_camx: 'دروازه ۵ · رکورد پژوهشی [۲۰۲۵–۲۰۲۶ · ۹۳٫۴۳٪]',
  rec_sahifeh: 'دروازه ۵ · افتخارات ملی و هوش مصنوعی فرهنگی',
  sacred_zulfiqar: 'دروازه ۵ · میراث معنوی',
  sacred_quran: 'دروازه ۵ · پایان‌بخش معنوی'
};

const POI_TAGS = {
  cave_statue: {
    EN: ['Tehran, Iran', 'AI Researcher', 'Fars News Feature'],
    FA: ['تهران', 'پژوهشگر هوش مصنوعی', 'معرفی در خبرگزاری فارس']
  },
  skill_python: {
    EN: ['Python', 'PyTorch', 'Custom Training Loops'],
    FA: ['پایتون', 'PyTorch', 'معماری یادگیری عمیق']
  },
  skill_mldl: {
    EN: ['Deep Learning', 'Boundary Stability', 'Financial ML'],
    FA: ['یادگیری عمیق', 'پایداری مرز تصمیم', 'یادگیری ماشین مالی']
  },
  skill_cv: {
    EN: ['Computer Vision', 'OpenCV', 'Grad-CAM XAI'],
    FA: ['بینایی ماشین', 'OpenCV', 'تبیین‌پذیری Grad-CAM']
  },
  skill_rag: {
    EN: ['Semantic RAG', 'Agentic AI', 'Recommenders'],
    FA: ['بازیابی معنایی RAG', 'هوش عامل‌محور', 'سیستم‌های توصیه‌گر']
  },
  iran_philosophy: {
    EN: ['Civilizational Thesis', 'Technology Frontier'],
    FA: ['فلسفه فناوری', 'مرز دانش بشری']
  },
  edu_stage1: {
    EN: ['UAST', 'Network Security', 'Completed'],
    FA: ['دانشگاه علمی‌کاربردی', 'امنیت شبکه', 'تکمیل‌شده']
  },
  edu_stage2: {
    EN: ['B.Sc. Web Dev', 'Scalable Platforms', 'Current'],
    FA: ['کارشناسی توسعه وب', 'مهندسی وب', 'در حال تحصیل']
  },
  edu_stage3: {
    EN: ['University of Tehran', 'MBA Candidate', 'Product Strategy'],
    FA: ['دانشگاه تهران', 'دانشجوی MBA', 'راهبرد محصول']
  },
  work_ariaz: {
    EN: ['Prior Role', '3 Subsidiaries', 'IT Infrastructure'],
    FA: ['سمت پیشین', '۳ شرکت زیرمجموعه', 'زیرساخت شبکه']
  },
  work_rec: {
    EN: ['0-to-100 Lead', 'Multi-Stage Recommender', 'Contract'],
    FA: ['اجرای صفر تا صد', 'توصیه‌گر مرحله‌ای', 'پروژه قراردادی']
  },
  work_perarin: {
    EN: ['Current Role', 'Perarin Pars', 'Enterprise IT'],
    FA: ['سمت فعلی', 'پرارین پارس', 'عملیات سازمانی']
  },
  work_teaching: {
    EN: ['Allameh Tabataba’i Univ.', 'Media Literacy Assoc.', 'UAST'],
    FA: ['دانشگاه علامه طباطبایی', 'انجمن سواد رسانه', 'علمی‌کاربردی']
  },
  proj_igp: {
    EN: ['2025', 'Apache-2.0', 'Multimodal AI', 'OCR & Voice'],
    FA: ['۲۰۲۵', 'Apache-2.0', 'چندوجهی', 'بینایی و صوت']
  },
  proj_inversion: {
    EN: ['2026 Research', 'Deep FX Models', 'Pratrader Testbed'],
    FA: ['پژوهش ۲۰۲۶', 'مدل‌های بازار ارز', 'سامانه Pratrader']
  },
  proj_speech: {
    EN: ['Offline Persian ASR', 'Zero Cloud API', 'Data Sovereignty'],
    FA: ['تبدیل گفتار آفلاین', 'زبان فارسی', 'استقلال داده']
  },
  proj_gradcam: {
    EN: ['Explainable AI', 'Dermatology Vision', 'Saliency Heatmaps'],
    FA: ['هوش تبیین‌پذیر', 'بینایی پزشکی', 'نقشه حرارتی']
  },
  rec_camx: {
    EN: ['93.43% Accuracy', '2025–2026', 'Intel Classification'],
    FA: ['دقت ۹۳٫۴۳٪', '۲۰۲۵–۲۰۲۶', 'رکورد پژوهشی']
  },
  rec_sahifeh: {
    EN: ['Nahj al-Balagha RAG', 'Ayandeh Academy', '1st Place National'],
    FA: ['RAG نهج‌البلاغه', 'آکادمی آینده', 'رتبه اول کشوری']
  },
  sacred_zulfiqar: {
    EN: ['Justice & Wisdom', 'Chahar Bagh Geometry'],
    FA: ['عدالت و حکمت', 'هندسه چهارباغ']
  },
  sacred_quran: {
    EN: ['Sermon 238 / 239', 'Nahj al-Balagha', 'Sacred Finale'],
    FA: ['خطبه ۲۳۹ نهج‌البلاغه', 'قرآن کریم', 'میراث معنوی']
  }
};

const INTRO_COPY = {
  EN: {
    s1Kicker: 'OBSIDIAN NEURAL ATELIER · INTERACTIVE 3D PORTFOLIO',
    s1Title: 'Hello.',
    s2Title: 'Welcome to the Resume of <strong>Arshia Seyedjalili</strong>',
    s2Sub: 'IRAN’S AI BOY &nbsp;·&nbsp; AI SPECIALIST &amp; RESEARCHER',
    s3Title: 'Explore this structure to get to know <strong>Arshia</strong> better.',
    s3Caption: 'Journey freely across five architectural gates of skills, education, work experience, AI projects, and legacy.',
    enterLabel: 'Enter Atelier',
    enterArrow: '→',
    status0: 'Initializing Obsidian Neural Atelier...',
    status1: 'Sculpting five architectural gates of Arshia’s journey...',
    status2: 'Atelier ready — click Enter Atelier or press Space.',
    atlasTop: 'STATIONS',
    atlasTitle: 'ARSHIA SEYEDJALILI — 5-GATE STATION ATLAS',
    atlasSub: 'Select any Resume Exhibit below for instant 1-click teleportation, or explore the five gates on foot.',
    atlasAll: 'All Gates (21)',
    atlasJump: 'ENTER',
    closeEsc: 'CLOSE (ESC)',
    openMap: 'ATLAS',
    detailsBtn: 'Details ↗',
    prevStation: '← Previous Station',
    nextStation: 'Next Station →',
    discoveredSuffix: 'DISCOVERED',
    controlsHint: 'WASD / Click to Explore  ·  M Stations Atlas  ·  Click Radar to Teleport',
    quality: { ultra: 'ULTRA', high: 'HIGH', performance: 'PERF' }
  },
  FA: {
    s1Kicker: 'آتلیه عصبی اوبسیدین · رزومه تعاملی سه‌بعدی',
    s1Title: 'سلام.',
    s2Title: 'به رزومه سه‌بعدی <strong>عرشیا سیدجلیلی</strong> خوش آمدید',
    s2Sub: 'پسر هوش مصنوعی ایران &nbsp;·&nbsp; پژوهشگر و متخصص هوش مصنوعی',
    s3Title: 'این سازه را بگردید تا با <strong>عرشیا</strong> بیشتر آشنا شوید.',
    s3Caption: 'در پنج دروازه معماری از مهارت‌ها، تحصیلات، تجربه کاری، پروژه‌های هوش مصنوعی و میراث معنوی آزادانه سفر کنید.',
    enterLabel: 'ورود به دنیای سه‌بعدی',
    enterArrow: '←',
    status0: 'در حال آماده‌سازی آتلیه عصبی اوبسیدین...',
    status1: 'پیکرتراشی پنج دروازه معماری مسیر حرفه‌ای عرشیا...',
    status2: 'جهان سه‌بعدی آماده است — روی دکمه ورود کلیک کنید.',
    atlasTop: 'ایستگاه‌ها',
    atlasTitle: 'اطلس ۵ دروازه رزومه عرشیا سیدجلیلی',
    atlasSub: 'برای انتقال فوری به هر ایستگاه روی آن کلیک کنید یا آزادانه در پنج دروازه قدم بزنید.',
    atlasAll: 'همه دروازه‌ها (۲۱)',
    atlasJump: 'ورود',
    closeEsc: 'بستن (ESC)',
    openMap: 'اطلس',
    detailsBtn: 'جزئیات ↗',
    prevStation: 'ایستگاه قبلی →',
    nextStation: '← ایستگاه بعدی',
    discoveredSuffix: 'کشف‌شده',
    controlsHint: 'حرکت با WASD یا کلیک  ·  اطلس با M  ·  کلیک روی رادار برای انتقال سریع',
    quality: { ultra: 'الترا', high: 'بالا', performance: 'روان' }
  }
};

const FA_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
function formatNum(value, lang) {
  const s = String(value);
  return lang === 'FA' ? s.replace(/\d/g, d => FA_DIGITS[Number(d)]) : s;
}

const RING_CIRCUMFERENCE = 2 * Math.PI * 30; // ~188.495

export class HUD {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this._lang = 'EN';
    this._quality = 'ultra';
    this._introActive = true;
    this._introSlideIdx = 0;
    this._introTimers = [];
    this._introRafs = [];
    this._activeSpaceIdx = 0;
    this._activeSpaceObj = SPACES[0];
    this._activePoi = null;
    this._modalPoi = null;
    this._dismissedPoiId = null;
    this._atlasFilter = 'all';
    this._discovered = new Set();
    this._lastTelemetryTime = 0;
    this._controlsHintHidden = false;
    this._listeners = [];

    this._cacheDOM();
    this._bindEvents();
    this._applyLanguageDOM();
    this._renderAtlasFilters();
    this._renderAtlasGrid();
    this.setQuality(this._quality, true);
    this.setPreloaderProgress(0.18);
  }

  // ---- Public Getters ----
  get lang() { return this._lang; }
  get quality() { return this._quality; }
  get introActive() { return this._introActive; }
  get isAtlasOpen() { return !!(this.el.atlasModal && this.el.atlasModal.classList.contains('open')); }
  get isExhibitModalOpen() { return !!(this.el.exhibitModal && this.el.exhibitModal.classList.contains('open')); }
  get isModalOpen() { return this.isAtlasOpen || this.isExhibitModalOpen; }

  _cacheDOM() {
    const q = id => document.getElementById(id);
    this.el = {
      oobeIntro: q('oobe-intro'),
      oobeSkip: q('oobe-skip'),
      oobeSkipLabel: q('oobe-skip-label'),
      oobeSkipArrow: q('oobe-skip-arrow'),
      oobeStatus: q('oobe-status'),
      oobeStage: q('oobe-stage'),
      oobeLangToggle: q('oobe-lang-toggle'),
      oobeLangOpts: Array.from(document.querySelectorAll('.oobe-lang-opt')),
      oobeSlides: [q('oobe-s1'), q('oobe-s2'), q('oobe-s3')],
      oobeDots: Array.from(document.querySelectorAll('.oobe-dot')),
      oobeS1Kicker: q('oobe-s1-kicker'),
      oobeS1Title: q('oobe-s1-title'),
      oobeS2Title: q('oobe-s2-title'),
      oobeS2Sub: q('oobe-s2-sub'),
      oobeS3Title: q('oobe-s3-title'),
      oobeS3Caption: q('oobe-s3-caption'),
      ringArc: q('preloader-ring-arc'),
      preloaderPct: q('preloader-pct'),
      preloaderBar: q('preloader-progress-bar'),

      wayfinder: q('wayfinder'),
      spaceLabel: q('space-label'),
      realmBtns: Array.from(document.querySelectorAll('.realm-btn')),

      qualityToggle: q('quality-toggle'),
      qualityBtns: Array.from(document.querySelectorAll('.quality-btn')),
      atlasTopBtn: q('atlas-top-btn'),
      atlasBtnLabel: q('atlas-btn-label'),
      atlasTopCount: q('atlas-top-count'),
      langBtn: q('lang-btn'),
      audioBtn: q('audio-btn'),
      iconOff: q('icon-sound-off'),
      iconOn: q('icon-sound-on'),

      openAtlasBtn: q('open-atlas-btn'),
      radarGate: q('radar-gate'),
      radarProgress: q('radar-progress'),
      radarCoords: q('radar-coords'),
      controlsHint: q('controls-hint'),

      atlasModal: q('atlas-modal'),
      atlasCard: document.querySelector('#atlas-modal .atlas-card'),
      atlasModalTitle: q('atlas-modal-title'),
      atlasModalSub: q('atlas-modal-sub'),
      atlasProgressBadge: q('atlas-progress-badge'),
      closeAtlasBtn: q('close-atlas-btn'),
      atlasFilterBar: q('atlas-filter-bar'),
      atlasGrid: q('atlas-grid'),

      poiReader: q('poi-reader'),
      poiCat: q('poi-cat'),
      poiTitle: q('poi-title'),
      poiTags: q('poi-tags'),
      poiBody: q('poi-body'),
      poiExpandBtn: q('poi-expand-btn'),
      poiCloseBtn: q('poi-close-btn'),

      exhibitModal: q('exhibit-modal'),
      exhibitModalCard: document.querySelector('#exhibit-modal .exhibit-modal-card'),
      exhibitModalCat: q('exhibit-modal-cat'),
      exhibitModalTitle: q('exhibit-modal-title'),
      exhibitModalTags: q('exhibit-modal-tags'),
      exhibitModalText: q('exhibit-modal-text'),
      exhibitModalClose: q('exhibit-modal-close'),
      exhibitPrevBtn: q('exhibit-prev-btn'),
      exhibitNextBtn: q('exhibit-next-btn')
    };
  }

  _on(target, evt, fn) {
    if (!target) return;
    target.addEventListener(evt, fn);
    this._listeners.push({ target, evt, fn });
  }

  _clickSfx() {
    if (typeof this.callbacks.onUiClick === 'function') {
      try { this.callbacks.onUiClick(); } catch (_) {}
    }
  }

  _bindEvents() {
    // Immediate zero-occlusion Intro Enter button
    this._on(this.el.oobeSkip, 'click', e => {
      e.stopPropagation();
      this._clickSfx();
      this.finishIntro();
    });

    // Intro language switcher
    this.el.oobeLangOpts.forEach(btn => {
      this._on(btn, 'click', e => {
        e.stopPropagation();
        this._clickSfx();
        const nextLang = btn.dataset.langOpt === 'FA' ? 'FA' : 'EN';
        this.setLanguage(nextLang);
      });
    });

    // Top Gate pills (0..4)
    this.el.realmBtns.forEach(btn => {
      this._on(btn, 'click', e => {
        e.stopPropagation();
        this._clickSfx();
        const idx = Number(btn.dataset.idx);
        if (!Number.isNaN(idx) && typeof this.callbacks.onGateSelect === 'function') {
          this.callbacks.onGateSelect(idx);
        }
      });
    });

    // Segmented Graphics Quality toggle
    this.el.qualityBtns.forEach(btn => {
      this._on(btn, 'click', e => {
        e.stopPropagation();
        this._clickSfx();
        const tier = btn.dataset.quality;
        if (tier) this.setQuality(tier, false);
      });
    });

    // Atlas open/close buttons
    this._on(this.el.atlasTopBtn, 'click', e => {
      e.stopPropagation();
      this._clickSfx();
      this.toggleAtlas();
    });
    this._on(this.el.openAtlasBtn, 'click', e => {
      e.stopPropagation();
      this._clickSfx();
      this.toggleAtlas(true);
    });
    this._on(this.el.closeAtlasBtn, 'click', e => {
      e.stopPropagation();
      this._clickSfx();
      this.toggleAtlas(false);
    });
    this._on(this.el.atlasModal, 'click', e => {
      if (e.target === this.el.atlasModal) this.toggleAtlas(false);
    });

    // Top language toggle button
    this._on(this.el.langBtn, 'click', e => {
      e.stopPropagation();
      this._clickSfx();
      this.toggleLanguage();
    });

    // Audio toggle button
    this._on(this.el.audioBtn, 'click', e => {
      e.stopPropagation();
      if (typeof this.callbacks.onAudioToggle === 'function') {
        const res = this.callbacks.onAudioToggle();
        if (typeof res === 'boolean') this.setAudioMuted(res);
      }
    });

    // Proximity Exhibit Card actions (Expand / Dismiss)
    this._on(this.el.poiExpandBtn, 'click', e => {
      e.stopPropagation();
      this._clickSfx();
      if (this._activePoi) this.openExhibitModal(this._activePoi);
    });
    this._on(this.el.poiCloseBtn, 'click', e => {
      e.stopPropagation();
      this._clickSfx();
      if (this._activePoi) this._dismissedPoiId = this._activePoi.id;
      if (this.el.poiReader) this.el.poiReader.classList.remove('visible');
      document.body.classList.remove('poi-active');
    });

    // Expanded Exhibit Modal actions
    this._on(this.el.exhibitModalClose, 'click', e => {
      e.stopPropagation();
      this._clickSfx();
      this.closeExhibitModal();
    });
    this._on(this.el.exhibitModal, 'click', e => {
      if (e.target === this.el.exhibitModal) this.closeExhibitModal();
    });
    this._on(this.el.exhibitPrevBtn, 'click', e => {
      e.stopPropagation();
      this._clickSfx();
      this._jumpAdjacentStation(-1);
    });
    this._on(this.el.exhibitNextBtn, 'click', e => {
      e.stopPropagation();
      this._clickSfx();
      this._jumpAdjacentStation(1);
    });
  }

  // ---- Preloader & Cinematic Intro ----
  setPreloaderProgress(fraction, statusEN, statusFA) {
    const clamped = Math.max(0, Math.min(1, Number(fraction) || 0));
    const pct = Math.round(clamped * 100);
    if (this.el.ringArc) {
      this.el.ringArc.style.strokeDasharray = String(RING_CIRCUMFERENCE.toFixed(1));
      this.el.ringArc.style.strokeDashoffset = String((RING_CIRCUMFERENCE * (1 - clamped)).toFixed(1));
    }
    if (this.el.preloaderPct) {
      this.el.preloaderPct.textContent = `${pct}%`;
    }
    if (this.el.preloaderBar) {
      this.el.preloaderBar.style.width = `${Math.max(8, pct)}%`;
    }
    if ((statusEN || statusFA) && this.el.oobeStatus) {
      this.el.oobeStatus.textContent = this._lang === 'FA' ? (statusFA || statusEN) : (statusEN || statusFA);
    }
  }

  _showIntroSlide(idx) {
    if (!this._introActive) return;
    this._introSlideIdx = idx;
    const copy = INTRO_COPY[this._lang];
    this.el.oobeSlides.forEach((sl, i) => {
      if (!sl) return;
      sl.classList.toggle('active', i === idx);
      sl.classList.toggle('exit', i < idx);
    });
    this.el.oobeDots.forEach((dot, i) => {
      dot.classList.toggle('active', i === idx);
    });
    if (this.el.oobeStatus) {
      const statusMap = [copy.status0, copy.status1, copy.status2];
      this.el.oobeStatus.textContent = statusMap[idx] || copy.status2;
    }
  }

  startIntroSequence() {
    if (!this._introActive) return;
    this._clearIntroTimers();
    this.setPreloaderProgress(0.45);
    this._showIntroSlide(0);

    // Wait two animation frames after initial WebGL shader compilation finishes
    // so cold-load stalls never consume the welcome sequence before paint.
    const scheduleSlides = () => {
      if (!this._introActive) return;
      this.setPreloaderProgress(0.65);
      this._introTimers.push(setTimeout(() => {
        this.setPreloaderProgress(0.88);
        this._showIntroSlide(1);
      }, 2800));
      this._introTimers.push(setTimeout(() => {
        this.setPreloaderProgress(1.0);
        this._showIntroSlide(2);
      }, 7600));
      this._introTimers.push(setTimeout(() => {
        this.finishIntro();
      }, 14000));
    };

    const raf1 = requestAnimationFrame(() => {
      if (!this._introActive) return;
      const raf2 = requestAnimationFrame(() => {
        scheduleSlides();
      });
      this._introRafs.push(raf2);
    });
    this._introRafs.push(raf1);
  }

  _clearIntroTimers() {
    this._introRafs.forEach(id => cancelAnimationFrame(id));
    this._introRafs = [];
    this._introTimers.forEach(t => clearTimeout(t));
    this._introTimers = [];
  }

  finishIntro() {
    if (!this._introActive) return;
    this._introActive = false;
    this._clearIntroTimers();
    this.setPreloaderProgress(1.0);
    if (this.el.oobeIntro) {
      this.el.oobeIntro.classList.add('hidden');
    }
    if (typeof this.callbacks.onIntroComplete === 'function') {
      this.callbacks.onIntroComplete();
    }
  }

  // ---- Language (EN / FA RTL) ----
  toggleLanguage() {
    this.setLanguage(this._lang === 'EN' ? 'FA' : 'EN');
  }

  setLanguage(lang, silent = false) {
    const normalized = lang === 'FA' ? 'FA' : 'EN';
    if (this._lang === normalized && !silent) {
      this._applyLanguageDOM();
      return;
    }
    this._lang = normalized;
    this._applyLanguageDOM();
    if (!silent && typeof this.callbacks.onLanguageChange === 'function') {
      this.callbacks.onLanguageChange(this._lang);
    }
  }

  _applyLanguageDOM() {
    const isFA = this._lang === 'FA';
    const dir = isFA ? 'rtl' : 'ltr';
    const copy = INTRO_COPY[this._lang];
    document.documentElement.lang = isFA ? 'fa' : 'en';
    document.body.dataset.lang = this._lang;

    // Intro bilingual copy & RTL
    if (this.el.oobeStage) {
      this.el.oobeStage.dir = dir;
      this.el.oobeStage.classList.toggle('rtl', isFA);
    }
    if (this.el.oobeS1Kicker) this.el.oobeS1Kicker.textContent = copy.s1Kicker;
    if (this.el.oobeS1Title) this.el.oobeS1Title.textContent = copy.s1Title;
    if (this.el.oobeS2Title) this.el.oobeS2Title.innerHTML = copy.s2Title;
    if (this.el.oobeS2Sub) this.el.oobeS2Sub.innerHTML = copy.s2Sub;
    if (this.el.oobeS3Title) this.el.oobeS3Title.innerHTML = copy.s3Title;
    if (this.el.oobeS3Caption) this.el.oobeS3Caption.textContent = copy.s3Caption;
    if (this.el.oobeSkipLabel) this.el.oobeSkipLabel.textContent = copy.enterLabel;
    if (this.el.oobeSkipArrow) this.el.oobeSkipArrow.textContent = copy.enterArrow;
    if (this.el.oobeStatus && this._introActive) {
      const statusMap = [copy.status0, copy.status1, copy.status2];
      this.el.oobeStatus.textContent = statusMap[this._introSlideIdx] || copy.status2;
      this.el.oobeStatus.dir = dir;
    }
    this.el.oobeLangOpts.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.langOpt === this._lang);
    });

    // Gate Switcher & Active Space Label
    if (this.el.spaceLabel && this._activeSpaceObj) {
      this.el.spaceLabel.textContent = isFA ? this._activeSpaceObj.nameFA : this._activeSpaceObj.nameEN;
      this.el.spaceLabel.dir = dir;
      this.el.spaceLabel.classList.toggle('rtl', isFA);
    }
    this.el.realmBtns.forEach(btn => {
      const idx = Number(btn.dataset.idx);
      const gm = GATE_META[idx];
      if (gm) btn.textContent = isFA ? gm.pillFA : gm.pillEN;
    });

    // Quality Toggle labels
    this.el.qualityBtns.forEach(btn => {
      const q = btn.dataset.quality;
      if (q && copy.quality[q]) btn.textContent = copy.quality[q];
    });

    // Top-right & radar controls (keep coordinates strictly LTR!)
    if (this.el.langBtn) this.el.langBtn.textContent = isFA ? 'فارسی' : 'EN';
    if (this.el.atlasBtnLabel) this.el.atlasBtnLabel.textContent = copy.atlasTop;
    if (this.el.openAtlasBtn) this.el.openAtlasBtn.textContent = copy.openMap;
    if (this.el.radarGate) {
      this.el.radarGate.dir = dir;
      this.el.radarGate.classList.toggle('rtl', isFA);
    }
    if (this.el.radarProgress) {
      this.el.radarProgress.dir = dir;
      this.el.radarProgress.classList.toggle('rtl', isFA);
    }
    if (this.el.radarCoords) {
      this.el.radarCoords.dir = 'ltr';
    }
    if (this.el.controlsHint) {
      this.el.controlsHint.textContent = copy.controlsHint;
      this.el.controlsHint.dir = dir;
      this.el.controlsHint.classList.toggle('rtl', isFA);
    }

    // Atlas Modal copy & RTL
    if (this.el.atlasCard) {
      this.el.atlasCard.dir = dir;
      this.el.atlasCard.classList.toggle('rtl', isFA);
    }
    if (this.el.atlasProgressBadge) this.el.atlasProgressBadge.dir = dir;
    if (this.el.atlasModalTitle) this.el.atlasModalTitle.textContent = copy.atlasTitle;
    if (this.el.atlasModalSub) this.el.atlasModalSub.textContent = copy.atlasSub;
    if (this.el.closeAtlasBtn) this.el.closeAtlasBtn.textContent = copy.closeEsc;
    this._updateDiscoveredBadges();
    this._renderAtlasFilters();
    this._renderAtlasGrid();

    // Active POI Card & Modal
    if (this.el.poiExpandBtn) this.el.poiExpandBtn.textContent = copy.detailsBtn;
    if (this.el.exhibitModalClose) this.el.exhibitModalClose.textContent = copy.closeEsc;
    if (this.el.exhibitPrevBtn) this.el.exhibitPrevBtn.textContent = copy.prevStation;
    if (this.el.exhibitNextBtn) this.el.exhibitNextBtn.textContent = copy.nextStation;
    if (this._activePoi) this._renderPoiCard(this._activePoi);
    if (this._modalPoi && this.isExhibitModalOpen) this._renderExhibitModal(this._modalPoi);
  }

  // ---- Graphics Quality Toggle ----
  setQuality(tier, silent = false) {
    const valid = ['ultra', 'high', 'performance'];
    const next = valid.includes(tier) ? tier : 'ultra';
    this._quality = next;
    this.el.qualityBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.quality === next);
    });
    if (!silent && typeof this.callbacks.onQualityChange === 'function') {
      this.callbacks.onQualityChange(next);
    }
  }

  // ---- Audio State ----
  setAudioMuted(muted) {
    if (this.el.iconOff) this.el.iconOff.style.display = muted ? 'block' : 'none';
    if (this.el.iconOn) this.el.iconOn.style.display = muted ? 'none' : 'block';
    if (this.el.audioBtn) this.el.audioBtn.classList.toggle('sound-active', !muted);
  }

  // ---- Active Gate / Space ----
  setActiveSpace(spaceObj, spaceIndex) {
    if (!spaceObj) return;
    if (this._activeSpaceIdx === spaceIndex && this._activeSpaceObj === spaceObj) return;
    this._activeSpaceIdx = spaceIndex;
    this._activeSpaceObj = spaceObj;
    const gm = GATE_META[spaceIndex] || GATE_META[0];
    document.documentElement.style.setProperty('--gate-accent', gm.accent);
    if (this.el.spaceLabel) {
      this.el.spaceLabel.textContent = this._lang === 'FA' ? spaceObj.nameFA : spaceObj.nameEN;
    }
    this.el.realmBtns.forEach((btn, i) => {
      btn.classList.toggle('active', i === spaceIndex);
    });
  }

  // ---- Discovery Progress & Atlas Quick-Jump ----
  markDiscovered(poiId) {
    if (!poiId || this._discovered.has(poiId)) return;
    this._discovered.add(poiId);
    this._updateDiscoveredBadges();
    if (this.el.atlasGrid) {
      const btn = this.el.atlasGrid.querySelector(`.atlas-item[data-marker-id="${poiId}"]`);
      if (btn) {
        btn.classList.add('done');
        const chk = btn.querySelector('.atlas-chk');
        if (chk) chk.textContent = '✓';
      }
    }
  }

  _updateDiscoveredBadges() {
    const count = this._discovered.size;
    const total = MAP_MARKERS.length;
    const copy = INTRO_COPY[this._lang];
    const ratio = `${formatNum(count, this._lang)}/${formatNum(total, this._lang)}`;
    if (this.el.atlasTopCount) this.el.atlasTopCount.textContent = ratio;
    if (this.el.atlasProgressBadge) {
      this.el.atlasProgressBadge.textContent = `${formatNum(count, this._lang)} / ${formatNum(total, this._lang)} ${copy.discoveredSuffix}`;
    }
  }

  toggleAtlas(forceState) {
    if (!this.el.atlasModal) return;
    const next = forceState !== undefined ? Boolean(forceState) : !this.isAtlasOpen;
    if (next && this.isExhibitModalOpen) this.closeExhibitModal();
    this.el.atlasModal.classList.toggle('open', next);
  }

  _renderAtlasFilters() {
    if (!this.el.atlasFilterBar) return;
    const isFA = this._lang === 'FA';
    const copy = INTRO_COPY[this._lang];
    this.el.atlasFilterBar.innerHTML = '';

    const makePill = (key, label) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'atlas-filter-pill' + (this._atlasFilter === key ? ' active' : '');
      btn.textContent = label;
      btn.addEventListener('click', e => {
        e.stopPropagation();
        this._clickSfx();
        this._atlasFilter = key;
        this._renderAtlasFilters();
        this._renderAtlasGrid();
      });
      return btn;
    };

    this.el.atlasFilterBar.appendChild(makePill('all', copy.atlasAll));
    GATE_META.forEach(gm => {
      this.el.atlasFilterBar.appendChild(makePill(String(gm.idx), isFA ? gm.pillFA : gm.pillEN));
    });
  }

  _renderAtlasGrid() {
    if (!this.el.atlasGrid) return;
    const isFA = this._lang === 'FA';
    const copy = INTRO_COPY[this._lang];
    this.el.atlasGrid.innerHTML = '';

    SPACES.forEach((sp, gateIdx) => {
      if (this._atlasFilter !== 'all' && String(gateIdx) !== this._atlasFilter) return;
      const gm = GATE_META[gateIdx] || GATE_META[0];
      const col = document.createElement('div');
      col.className = 'atlas-col';

      const head = document.createElement('div');
      head.className = 'atlas-col-head';
      const headLabel = document.createElement('span');
      headLabel.textContent = isFA ? gm.colFA : gm.colEN;
      const jumpBtn = document.createElement('button');
      jumpBtn.type = 'button';
      jumpBtn.className = 'atlas-col-jump';
      jumpBtn.textContent = copy.atlasJump;
      jumpBtn.addEventListener('click', e => {
        e.stopPropagation();
        this._clickSfx();
        this.toggleAtlas(false);
        if (typeof this.callbacks.onGateSelect === 'function') {
          this.callbacks.onGateSelect(gateIdx);
        }
      });
      head.appendChild(headLabel);
      head.appendChild(jumpBtn);
      col.appendChild(head);

      const items = MAP_MARKERS.filter(m => m.gate === gateIdx);
      items.forEach(m => {
        const done = this._discovered.has(m.id);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'atlas-item' + (done ? ' done' : '');
        btn.dataset.markerId = m.id;
        const label = isFA ? (MARKER_SHORT_FA[m.id] || m.short) : m.short;
        btn.innerHTML =
          `<span class="atlas-badge" style="background:${m.color}">${m.glyph}</span>` +
          `<span class="atlas-txt">${label}</span>` +
          `<span class="atlas-chk">${done ? '✓' : '○'}</span>`;
        btn.addEventListener('click', e => {
          e.stopPropagation();
          this._clickSfx();
          this.toggleAtlas(false);
          if (typeof this.callbacks.onStationSelect === 'function') {
            this.callbacks.onStationSelect(m, true);
          }
        });
        col.appendChild(btn);
      });

      this.el.atlasGrid.appendChild(col);
    });
  }

  // ---- Proximity Exhibit Card & Full Exhibit Dossier Modal ----
  setActivePOI(poi) {
    if (!poi) {
      this._activePoi = null;
      this._dismissedPoiId = null;
      if (this.el.poiReader) this.el.poiReader.classList.remove('visible');
      document.body.classList.remove('poi-active');
      return;
    }

    const changed = !this._activePoi || this._activePoi.id !== poi.id;
    this._activePoi = poi;

    if (changed) {
      this._dismissedPoiId = null;
      this.markDiscovered(poi.id);
      this._renderPoiCard(poi);
    }

    if (this.el.poiReader && this._dismissedPoiId !== poi.id) {
      this.el.poiReader.classList.add('visible');
      document.body.classList.add('poi-active');
    }
  }

  _renderPoiTags(container, poiId) {
    if (!container) return;
    container.innerHTML = '';
    const tagSet = POI_TAGS[poiId];
    const list = tagSet ? (this._lang === 'FA' ? tagSet.FA : tagSet.EN) : [];
    list.forEach((tag, i) => {
      const span = document.createElement('span');
      span.className = 'poi-tag' + (i === 0 ? ' amber' : '');
      span.textContent = tag;
      container.appendChild(span);
    });
  }

  _renderPoiCard(poi) {
    const isFA = this._lang === 'FA';
    const dir = isFA ? 'rtl' : 'ltr';
    if (this.el.poiReader) {
      this.el.poiReader.dir = dir;
      this.el.poiReader.classList.toggle('rtl', isFA);
    }
    if (this.el.poiCat) {
      this.el.poiCat.textContent = isFA ? (POI_CATEGORY_FA[poi.id] || poi.category) : poi.category;
    }
    if (this.el.poiTitle) {
      this.el.poiTitle.textContent = isFA ? poi.titleFA : poi.titleEN;
    }
    if (this.el.poiBody) {
      this.el.poiBody.textContent = isFA ? poi.bodyFA : poi.bodyEN;
    }
    this._renderPoiTags(this.el.poiTags, poi.id);
  }

  openExhibitModal(poi) {
    const target = poi || this._activePoi;
    if (!target || !this.el.exhibitModal) return;
    if (this.isAtlasOpen) this.toggleAtlas(false);
    this._modalPoi = target;
    this.markDiscovered(target.id);
    this._renderExhibitModal(target);
    this.el.exhibitModal.classList.add('open');
  }

  _renderExhibitModal(poi) {
    const isFA = this._lang === 'FA';
    const dir = isFA ? 'rtl' : 'ltr';
    if (this.el.exhibitModalCard) {
      this.el.exhibitModalCard.dir = dir;
      this.el.exhibitModalCard.classList.toggle('rtl', isFA);
    }
    if (this.el.exhibitModalCat) {
      this.el.exhibitModalCat.textContent = isFA ? (POI_CATEGORY_FA[poi.id] || poi.category) : poi.category;
    }
    if (this.el.exhibitModalTitle) {
      this.el.exhibitModalTitle.textContent = isFA ? poi.titleFA : poi.titleEN;
    }
    if (this.el.exhibitModalText) {
      this.el.exhibitModalText.textContent = isFA ? poi.bodyFA : poi.bodyEN;
    }
    this._renderPoiTags(this.el.exhibitModalTags, poi.id);
  }

  closeExhibitModal() {
    if (!this.el.exhibitModal) return;
    this.el.exhibitModal.classList.remove('open');
  }

  _jumpAdjacentStation(delta) {
    const current = this._modalPoi || this._activePoi;
    const total = MAP_MARKERS.length;
    const curIdx = current ? MAP_MARKERS.findIndex(m => m.id === current.id) : 0;
    const nextIdx = (curIdx + delta + total) % total;
    const nextMarker = MAP_MARKERS[nextIdx];
    if (!nextMarker) return;
    this.closeExhibitModal();
    if (typeof this.callbacks.onStationSelect === 'function') {
      this.callbacks.onStationSelect(nextMarker, true);
    }
    const nextPoi = POINTS_OF_INTEREST.find(p => p.id === nextMarker.id);
    if (nextPoi) {
      this.setActivePOI(nextPoi);
    }
  }

  // ---- Telemetry & Controls Hint ----
  updateTelemetry({ x, z } = {}) {
    const now = performance.now();
    if (now - this._lastTelemetryTime < 200) return;
    this._lastTelemetryTime = now;
    if (this.el.radarCoords && typeof x === 'number' && typeof z === 'number') {
      const fx = (x >= 0 ? '+' : '') + x.toFixed(1);
      const fz = (z >= 0 ? '+' : '') + z.toFixed(1);
      this.el.radarCoords.textContent = `X ${fx} · Z ${fz}`;
    }
  }

  hideControlsHint() {
    if (this._controlsHintHidden) return;
    this._controlsHintHidden = true;
    if (this.el.controlsHint) this.el.controlsHint.classList.add('hidden');
  }

  // ---- Keyboard Shortcut Helper ----
  handleKeyDown(e) {
    if (this._introActive && (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape')) {
      this.finishIntro();
      return true;
    }
    if (e.code === 'KeyM') {
      this._clickSfx();
      this.toggleAtlas();
      return true;
    }
    if (e.code === 'Escape') {
      if (this.isExhibitModalOpen) {
        this.closeExhibitModal();
        return true;
      }
      if (this.isAtlasOpen) {
        this.toggleAtlas(false);
        return true;
      }
    }
    return false;
  }

  dispose() {
    this._clearIntroTimers();
    this._listeners.forEach(({ target, evt, fn }) => {
      try { target.removeEventListener(evt, fn); } catch (_) {}
    });
    this._listeners = [];
  }
}
