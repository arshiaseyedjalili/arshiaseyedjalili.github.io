// V3 Master Configuration: Strict 5-Gate Chronological Resume Progression & Non-Linear Map

export const SPACES = [
  {
    id: 'cave',
    gateNum: 'I',
    theme: 'PROFILE & CORE SKILLS',
    zStart: 36,
    zEnd: 7,
    nameEN: 'GATE I · CAVE OF FOUNDATIONS — CORE SKILLS',
    nameFA: 'دروازه ۱ · غار بنیادها — تندیس و مهارت‌ها',
    fogColor: [0.03, 0.038, 0.075],
    fogDensity: 0.018,
    skyColor: 0x4e68b2,
    groundColor: 0x10131f,
    sunColor: 0x9ab2f5,
    sunIntensity: 1.05
  },
  {
    id: 'iran',
    gateNum: 'II',
    theme: 'EDUCATION (STAGES 1 → 3)',
    zStart: 7,
    zEnd: -34,
    nameEN: 'GATE II · ANCIENT IRAN — EDUCATION JOURNEY',
    nameFA: 'دروازه ۲ · تالار ایران باستان — مراحل تحصیلی',
    fogColor: [0.22, 0.14, 0.08],
    fogDensity: 0.0085,
    skyColor: 0xffda9e,
    groundColor: 0x4b331b,
    sunColor: 0xffd588,
    sunIntensity: 2.2
  },
  {
    id: 'academia',
    gateNum: 'III',
    theme: 'WORK EXPERIENCE & TEACHING',
    zStart: -34,
    zEnd: -74,
    nameEN: 'GATE III · PERSIAN HALL — WORK EXPERIENCE',
    nameFA: 'دروازه ۳ · تالار تجربه کاری و تدریس دانشگاهی',
    fogColor: [0.06, 0.12, 0.19],
    fogDensity: 0.0095,
    skyColor: 0xaad0f5,
    groundColor: 0x1e2836,
    sunColor: 0xffe6ba,
    sunIntensity: 1.85
  },
  {
    id: 'industrial',
    gateNum: 'IV',
    theme: 'AI PROJECTS & LABS',
    zStart: -74,
    zEnd: -122,
    nameEN: 'GATE IV · STEAMPUNK FOUNDRY — AI PROJECTS',
    nameFA: 'دروازه ۴ · کارگاه صنعتی — پروژه‌ها و آزمایشگاه‌ها',
    fogColor: [0.12, 0.08, 0.055],
    fogDensity: 0.012,
    skyColor: 0xe0a258,
    groundColor: 0x1c1612,
    sunColor: 0xffb866,
    sunIntensity: 1.65
  },
  {
    id: 'garden',
    gateNum: 'V',
    theme: 'RECORDS, HONORS & LEGACY',
    zStart: -122,
    zEnd: -190,
    nameEN: 'GATE V · CHAHAR BAGH — RECORDS & SACRED LEGACY',
    nameFA: 'دروازه ۵ · چهارباغ آینده — رکوردها و میراث معنوی',
    fogColor: [0.08, 0.19, 0.21],
    fogDensity: 0.0075,
    skyColor: 0xace7ef,
    groundColor: 0x1e3f35,
    sunColor: 0xfff2c6,
    sunIntensity: 2.25
  }
];

// Clean C0-continuous WalkZones (ramps meet flat zones cleanly with zero height snaps!)
export const WALK_ZONES = [
  // GATE I — Cave of Foundations (Y = 0.0)
  { id: 'cave_south', biome: 'cave', xMin: -7.0, xMax: 7.0, zMin: 24.5, zMax: 34.0, y0: 0.0, y1: 0.0 },
  { id: 'cave_central', biome: 'cave', xMin: -8.5, xMax: 8.5, zMin: 11.0, zMax: 25.0, y0: 0.0, y1: 0.0 },
  { id: 'cave_west', biome: 'cave', xMin: -16.5, xMax: -7.5, zMin: 12.0, zMax: 25.5, y0: 0.0, y1: 0.0 },
  { id: 'cave_east', biome: 'cave', xMin: 7.5, xMax: 16.5, zMin: 12.0, zMax: 25.5, y0: 0.0, y1: 0.0 },
  { id: 'cave_secret_loop', biome: 'cave', xMin: 6.0, xMax: 15.5, zMin: 24.5, zMax: 31.5, y0: 0.0, y1: 0.0 },
  { id: 'cave_west_loop', biome: 'cave', xMin: -15.5, xMax: -6.0, zMin: 24.5, zMax: 31.5, y0: 0.0, y1: 0.0 },
  { id: 'cave_exit', biome: 'cave', xMin: -4.4, xMax: 4.4, zMin: 8.0, zMax: 11.5, y0: 0.0, y1: 0.0 },
  { id: 'stair_1_2', biome: 'iran', xMin: -4.4, xMax: 4.4, zMin: 3.0, zMax: 8.0, y0: 1.8, y1: 0.0, axis: 'z' },

  // GATE II — Hall of Ancient Iran (Y = 1.8 & West Terrace Y = 2.8)
  { id: 'iran_south', biome: 'iran', xMin: -10.0, xMax: 10.0, zMin: -4.0, zMax: 3.0, y0: 1.8, y1: 1.8 },
  { id: 'iran_central', biome: 'iran', xMin: -12.0, xMax: 12.0, zMin: -24.5, zMax: -4.0, y0: 1.8, y1: 1.8 },
  { id: 'iran_west_stair1', biome: 'iran', xMin: -15.0, xMax: -12.0, zMin: -14.5, zMax: -9.5, y0: 2.8, y1: 1.8, axis: 'x' },
  { id: 'iran_west_stair2', biome: 'iran', xMin: -15.0, xMax: -12.0, zMin: -22.5, zMax: -18.0, y0: 2.8, y1: 1.8, axis: 'x' },
  { id: 'iran_west_terrace', biome: 'iran', xMin: -23.5, xMax: -15.0, zMin: -24.0, zMax: -5.5, y0: 2.8, y1: 2.8 },
  { id: 'iran_east_courtyard', biome: 'iran', xMin: 12.0, xMax: 23.5, zMin: -24.0, zMax: -5.5, y0: 1.8, y1: 1.8 },
  { id: 'iran_north', biome: 'iran', xMin: -8.5, xMax: 8.5, zMin: -31.0, zMax: -24.5, y0: 1.8, y1: 1.8 },
  { id: 'stair_2_3', biome: 'academia', xMin: -5.2, xMax: 5.2, zMin: -36.0, zMax: -31.0, y0: 2.4, y1: 1.8, axis: 'z' },

  // NON-LINEAR SHORTCUT 1: East Pasargadae Aqueduct Causeway -> Gate III East Wing
  { id: 'shortcut_2_3', biome: 'iran', xMin: 18.5, xMax: 22.5, zMin: -41.0, zMax: -24.0, y0: 2.4, y1: 1.8, axis: 'z' },

  // GATE III — Hall of Work Experience & Teaching (Y = 2.4 & North Dais Y = 3.2)
  { id: 'acad_south', biome: 'academia', xMin: -11.0, xMax: 11.0, zMin: -43.5, zMax: -36.0, y0: 2.4, y1: 2.4 },
  { id: 'acad_central', biome: 'academia', xMin: -12.0, xMax: 12.0, zMin: -59.5, zMax: -43.5, y0: 2.4, y1: 2.4 },
  { id: 'acad_west', biome: 'academia', xMin: -24.0, xMax: -12.0, zMin: -61.5, zMax: -41.0, y0: 2.4, y1: 2.4 },
  { id: 'acad_east', biome: 'academia', xMin: 12.0, xMax: 24.0, zMin: -61.5, zMax: -41.0, y0: 2.4, y1: 2.4 },
  { id: 'acad_north_stair', biome: 'academia', xMin: -6.5, xMax: 6.5, zMin: -63.0, zMax: -59.5, y0: 3.2, y1: 2.4, axis: 'z' },
  { id: 'acad_ut_dais', biome: 'academia', xMin: -10.5, xMax: 10.5, zMin: -70.0, zMax: -63.0, y0: 3.2, y1: 3.2 },
  { id: 'stair_3_4', biome: 'industrial', xMin: -5.0, xMax: 5.0, zMin: -77.0, zMax: -70.0, y0: 1.5, y1: 3.2, axis: 'z' },

  // NON-LINEAR SHORTCUT 2: West Viaduct -> Gate IV West Foundry
  { id: 'shortcut_3_4', biome: 'academia', xMin: -23.5, xMax: -19.5, zMin: -85.0, zMax: -61.5, y0: 1.5, y1: 2.4, axis: 'z' },

  // GATE IV — Industrial & Steampunk AI Projects Foundry (Y = 1.5 & Catwalk Y = 3.3)
  { id: 'ind_south', biome: 'industrial', xMin: -12.0, xMax: 12.0, zMin: -85.0, zMax: -77.0, y0: 1.5, y1: 1.5 },
  { id: 'ind_central', biome: 'industrial', xMin: -13.0, xMax: 13.0, zMin: -108.5, zMax: -85.0, y0: 1.5, y1: 1.5 },
  { id: 'ind_west', biome: 'industrial', xMin: -24.5, xMax: -13.0, zMin: -108.5, zMax: -85.0, y0: 1.5, y1: 1.5 },
  { id: 'ind_east', biome: 'industrial', xMin: 13.0, xMax: 24.5, zMin: -108.5, zMax: -85.0, y0: 1.5, y1: 1.5 },
  { id: 'ind_west_ramp', biome: 'industrial', xMin: -21.5, xMax: -17.5, zMin: -91.5, zMax: -85.0, y0: 3.3, y1: 1.5, axis: 'z' },
  { id: 'ind_west_catwalk', biome: 'industrial', xMin: -21.5, xMax: -17.5, zMin: -106.0, zMax: -91.5, y0: 3.3, y1: 3.3 },
  { id: 'ind_bridge', biome: 'industrial', xMin: -18.5, xMax: 18.5, zMin: -105.6, zMax: -101.8, y0: 3.3, y1: 3.3 },
  { id: 'ind_east_catwalk', biome: 'industrial', xMin: 17.5, xMax: 21.5, zMin: -106.0, zMax: -91.5, y0: 3.3, y1: 3.3 },
  { id: 'ind_east_ramp', biome: 'industrial', xMin: 17.5, xMax: 21.5, zMin: -91.5, zMax: -85.0, y0: 3.3, y1: 1.5, axis: 'z' },
  { id: 'ind_transition', biome: 'industrial', xMin: -9.0, xMax: 9.0, zMin: -119.0, zMax: -108.5, y0: 1.5, y1: 1.5 },
  { id: 'stair_4_5', biome: 'garden', xMin: -5.5, xMax: 5.5, zMin: -124.5, zMax: -119.0, y0: 2.0, y1: 1.5, axis: 'z' },

  // NON-LINEAR SHORTCUT 3: East Botanical Bridge -> Gate V Chahar Bagh
  { id: 'shortcut_4_5', biome: 'garden', xMin: 19.0, xMax: 23.0, zMin: -135.0, zMax: -108.5, y0: 2.0, y1: 1.5, axis: 'z' },

  // GATE V — Sacred Persian Garden of the Future (Y = 2.0 & Sanctuary Y = 2.6)
  { id: 'garden_entry', biome: 'garden', xMin: -13.0, xMax: 13.0, zMin: -135.0, zMax: -124.5, y0: 2.0, y1: 2.0 },
  { id: 'garden_main', biome: 'garden', xMin: -26.5, xMax: 26.5, zMin: -165.8, zMax: -135.0, y0: 2.0, y1: 2.0 },
  { id: 'garden_sanctuary_stair', biome: 'garden', xMin: -5.5, xMax: 5.5, zMin: -169.5, zMax: -165.8, y0: 2.6, y1: 2.0, axis: 'z' },
  { id: 'garden_quran', biome: 'garden', xMin: -11.5, xMax: 11.5, zMin: -182.5, zMax: -169.5, y0: 2.6, y1: 2.6 }
];

// Radar & Atlas Markers — Strictly Matching the 5 Chronological Resume Gates!
export const MAP_MARKERS = [
  // GATE I: Statue + 4 Core Skill Shrines
  { id: 'cave_statue', gate: 0, cat: 'PROFILE', glyph: '★', short: 'Banner Statue', x: 0, z: 27.5, color: '#fbbf24' },
  { id: 'skill_python', gate: 0, cat: 'SKILLS', glyph: 'PY', short: 'Python & PyTorch', x: -11.8, z: 22.5, color: '#fb923c' },
  { id: 'skill_mldl', gate: 0, cat: 'SKILLS', glyph: 'DL', short: 'ML & Deep Learning', x: -11.8, z: 15.0, color: '#fb923c' },
  { id: 'skill_cv', gate: 0, cat: 'SKILLS', glyph: 'CV', short: 'Vision & Grad-CAM', x: 11.8, z: 22.5, color: '#fb923c' },
  { id: 'skill_rag', gate: 0, cat: 'SKILLS', glyph: 'AI', short: 'NLP · RAG · Agentic', x: 11.8, z: 15.0, color: '#fb923c' },

  // GATE II: Philosophy + 3 Chronological Education Stages
  { id: 'iran_philosophy', gate: 1, cat: 'HERITAGE', glyph: '🏛', short: 'Era Philosophy', x: 0, z: -14.0, color: '#eab308' },
  { id: 'edu_stage1', gate: 1, cat: 'EDU 1', glyph: 'E1', short: 'Assoc. Networks (UAST)', x: -19.0, z: -14.5, color: '#38bdf8' },
  { id: 'edu_stage2', gate: 1, cat: 'EDU 2', glyph: 'E2', short: 'B.Sc. Web Dev', x: 18.0, z: -14.5, color: '#38bdf8' },
  { id: 'edu_stage3', gate: 1, cat: 'EDU 3', glyph: 'E3', short: 'UT MBA Candidate', x: 0, z: -27.5, color: '#38bdf8' },

  // GATE III: 3 Chronological Work Roles + Academic Teaching
  { id: 'work_ariaz', gate: 2, cat: 'WORK 1', glyph: 'W1', short: 'Ariaz Holding', x: -18.0, z: -51.5, color: '#2dd4bf' },
  { id: 'work_rec', gate: 2, cat: 'WORK 2', glyph: 'W2', short: 'Recommender Lead', x: 0, z: -51.5, color: '#2dd4bf' },
  { id: 'work_perarin', gate: 2, cat: 'WORK 3', glyph: 'W3', short: 'Perarin Pars (Current)', x: 18.0, z: -51.5, color: '#2dd4bf' },
  { id: 'work_teaching', gate: 2, cat: 'TEACH', glyph: '📚', short: 'Faculty AI Teaching', x: 0, z: -66.5, color: '#2dd4bf' },

  // GATE IV: 4 Applied AI Projects & Research Labs
  { id: 'proj_igp', gate: 3, cat: 'PROJ 25', glyph: 'P1', short: 'IGP Platform (2025)', x: -17.5, z: -90.0, color: '#f97316' },
  { id: 'proj_inversion', gate: 3, cat: 'RES 26', glyph: 'P2', short: 'Inversion Paradox (2026)', x: -17.5, z: -101.0, color: '#f97316' },
  { id: 'proj_speech', gate: 3, cat: 'SPEECH', glyph: 'P3', short: 'Offline Persian ASR', x: 17.5, z: -90.0, color: '#f97316' },
  { id: 'proj_gradcam', gate: 3, cat: 'XAI', glyph: 'P4', short: 'Skin Lesion Grad-CAM', x: 17.5, z: -101.0, color: '#f97316' },

  // GATE V: Records, Honors, Cultural AI & Sacred Finale
  { id: 'rec_camx', gate: 4, cat: 'RECORD', glyph: '93%', short: 'CAMX 93.43% (2025-26)', x: 16.5, z: -141.5, color: '#fde047' },
  { id: 'rec_sahifeh', gate: 4, cat: 'HONOR', glyph: '🌟', short: 'AI Boy & Sahifeh Borhan', x: 16.5, z: -158.5, color: '#34d399' },
  { id: 'sacred_zulfiqar', gate: 4, cat: 'FAITH', glyph: '⚔', short: 'Zulfiqar & Agate Ring', x: -16.5, z: -152.0, color: '#22d3ee' },
  { id: 'sacred_quran', gate: 4, cat: 'FINALE', glyph: '📖', short: 'Holy Quran & Nahj', x: 0, z: -175.5, color: '#fde047' }
];

// Resume-Exact Environmental Descriptions (ONLY Resume Items + Monumental Core Landmarks!)
export const POINTS_OF_INTEREST = [
  // === GATE I: PROFILE STATUE & CORE SKILLS ===
  {
    id: 'cave_statue',
    x: 0, z: 27.5, y: 0, r: 4.2,
    category: 'GATE I · PROFILE & IDENTITY',
    titleEN: 'ARSHIA SEYEDJALILI — AI SPECIALIST & IRAN’S AI BOY',
    bodyEN: 'Interdisciplinary AI Researcher & Developer based in Tehran, Iran — focused on Explainable Computer Vision, Semantic Retrieval (RAG), Recommender Systems, Speech AI, and intelligent product engineering. Featured in Fars News & the National Summit as “Iran’s AI Boy” and “Best Student Leader”.',
    titleFA: 'عرشیا سیدجلیلی — متخصص هوش مصنوعی و پسر هوش مصنوعی ایران',
    bodyFA: 'پژوهشگر و توسعه‌دهنده میان‌رشته‌ای هوش مصنوعی در تهران با تمرکز بر بینایی ماشین تبیین‌پذیر، بازیابی معنایی (RAG)، سیستم‌های توصیه‌گر و مهندسی محصول هوشمند.'
  },
  {
    id: 'skill_python',
    x: -11.8, z: 22.5, y: 0, r: 4.2,
    category: 'GATE I · CORE SKILLS (1 / 4)',
    titleEN: 'PYTHON & PYTORCH · NEURAL ENGINEERING',
    bodyEN: 'Core programming and deep learning foundation: Python ecosystem, PyTorch custom training loops, dynamic layer control, and production-grade ML architecture.',
    titleFA: 'مهارت هسته · Python و PyTorch',
    bodyFA: 'پایه اصلی توسعه مدل‌های یادگیری عمیق، حلقه‌های آموزش سفارشی در PyTorch و معماری‌های یادگیری ماشین قابل‌پیاده‌سازی.'
  },
  {
    id: 'skill_mldl',
    x: -11.8, z: 15.0, y: 0, r: 4.2,
    category: 'GATE I · CORE SKILLS (2 / 4)',
    titleEN: 'MACHINE LEARNING & DEEP LEARNING',
    bodyEN: ' End-to-end model optimization, boundary-aware representation learning, data augmentation control, and quantitative Financial ML architectures.',
    titleFA: 'مهارت هسته · یادگیری ماشین و یادگیری عمیق',
    bodyFA: 'بهینه‌سازی مدل‌های یادگیری ماشین و عمیق، کنترل داده‌افزایی، پایداری مرز تصمیم و معماری‌های یادگیری ماشین مالی.'
  },
  {
    id: 'skill_cv',
    x: 11.8, z: 22.5, y: 0, r: 4.2,
    category: 'GATE I · CORE SKILLS (3 / 4)',
    titleEN: 'EXPLAINABLE COMPUTER VISION · OPENCV · GRAD-CAM',
    bodyEN: 'Visual perception pipelines, image classification stability, OpenCV processing, and visual model interpretability via Grad-CAM saliency attribution.',
    titleFA: 'مهارت هسته · بینایی ماشین تبیین‌پذیر، OpenCV و Grad-CAM',
    bodyFA: 'پردازش تصویر، طبقه‌بندی دقیق، پایپ‌لاین‌های OpenCV و تبیین‌پذیری تصمیم مدل‌های بینایی با نقشه‌های Grad-CAM.'
  },
  {
    id: 'skill_rag',
    x: 11.8, z: 15.0, y: 0, r: 4.2,
    category: 'GATE I · CORE SKILLS (4 / 4)',
    titleEN: 'NLP · RAG · AGENTIC AI · RECOMMENDERS',
    bodyEN: 'Knowledge-grounded Semantic Retrieval (RAG), multi-perspective Agentic AI workflows, automated reasoning pipelines, and personalized Recommender Systems.',
    titleFA: 'مهارت هسته · NLP، RAG، هوش عامل‌محور و توصیه‌گرها',
    bodyFA: 'بازیابی معنایی دانش‌محور (RAG)، جریان‌های عامل‌محور (Agentic AI)، پردازش زبان طبیعی و سیستم‌های توصیه‌گر شخصی‌سازی‌شده.'
  },

  // === GATE II: ANCIENT IRAN & CHRONOLOGICAL EDUCATION (STAGES 1 -> 2 -> 3) ===
  {
    id: 'iran_philosophy',
    x: 0, z: -14.0, y: 1.8, r: 4.6,
    category: 'GATE II · CIVILIZATIONAL THESIS',
    titleEN: 'STANDING AT THE EDGE OF HUMANITY’S TECHNOLOGY',
    bodyEN: '“Every person who has lived, or will ever live, stands at the edge of humanity’s technology in their own era. Each generation inherits the achievements of those before it and moves the boundary of possibility forward for the generations that follow.”',
    titleFA: 'بر لبه فناوری بشریت در هر عصر',
    bodyFA: '«هر انسانی که زیسته یا خواهد زیست، در عصر خود بر لبه فناوری بشریت ایستاده است. هر نسل دستاوردهای پیشینیان را به ارث می‌برد و مرز ممکن‌ها را پیش می‌راند.»'
  },
  {
    id: 'edu_stage1',
    x: -19.0, z: -14.5, y: 2.8, r: 4.6,
    category: 'GATE II · EDUCATION — STAGE 1 [COMPLETED]',
    titleEN: 'ASSOCIATE IN COMPUTER NETWORKS (NETWORK SECURITY TRACK)',
    bodyEN: 'University of Applied Science and Technology (UAST) — Shahid Mohammad Rasool-Allah Branch · Status: COMPLETED. Practical foundation in computer networks, network security, communication infrastructure, and IT fundamentals.',
    titleFA: 'مرحله اول تحصیلات [تکمیل‌شده] · کاردانی شبکه‌های رایانه‌ای (امنیت شبکه)',
    bodyFA: 'دانشگاه جامع علمی‌کاربردی — واحد سپاه محمد رسول‌الله (ص) · تحصیل کاربردی در شبکه‌های رایانه‌ای، امنیت شبکه و زیرساخت‌های ارتباطی.'
  },
  {
    id: 'edu_stage2',
    x: 18.0, z: -14.5, y: 1.8, r: 4.6,
    category: 'GATE II · EDUCATION — STAGE 2 [CURRENT]',
    titleEN: 'B.SC. IN WEB DEVELOPMENT',
    bodyEN: 'University of Culture and Art — Branch 12 · Status: CURRENT STUDENT. Focused on modern web engineering and architectural foundations for scalable digital products and interactive platforms.',
    titleFA: 'مرحله دوم تحصیلات [فعلی] · کارشناسی توسعه وب',
    bodyFA: 'دانشگاه فرهنگ و هنر — واحد ۱۲ · تمرکز بر مهندسی وب و بنیان‌های ساخت محصولات و سامانه‌های دیجیتال.'
  },
  {
    id: 'edu_stage3',
    x: 0, z: -27.5, y: 1.8, r: 4.6,
    category: 'GATE II · EDUCATION — STAGE 3 [CURRENT]',
    titleEN: 'MASTER OF BUSINESS ADMINISTRATION (MBA CANDIDATE)',
    bodyEN: 'University of Tehran — College of Management · Status: CURRENT STUDENT. Complementing deep AI research and full-stack product engineering with executive business strategy and product management.',
    titleFA: 'مرحله سوم تحصیلات [فعلی] · دانشجوی MBA دانشگاه تهران',
    bodyFA: 'دانشگاه تهران — دانشکدگان مدیریت · تکمیل‌کننده تجربه فناوری، پژوهش هوش مصنوعی و مدیریت راهبردی محصول.'
  },

  // === GATE III: CHRONOLOGICAL WORK EXPERIENCE & TEACHING ===
  {
    id: 'work_ariaz',
    x: -18.0, z: -51.5, y: 2.4, r: 4.8,
    category: 'GATE III · WORK EXPERIENCE — ROLE 1 [PRIOR ROLE]',
    titleEN: 'IT SPECIALIST — ARIAZ HOLDING (TEHRAN, IRAN)',
    bodyEN: 'Prior Role · Designed, deployed, and supported the complete technology environment across three subsidiary companies of the holding—covering internal network infrastructure, internet services, user troubleshooting, and continuous IT operations.',
    titleFA: 'تجربه کاری اول [سمت پیشین] · کارشناس انفورماتیک — هلدینگ آریاز',
    bodyFA: 'طراحی، استقرار و پشتیبانی محیط فناوری برای سه شرکت زیرمجموعه هلدینگ؛ شامل زیرساخت شبکه داخلی، سرویس‌های اینترنتی و پشتیبانی مستمر عملیات فناوری اطلاعات.'
  },
  {
    id: 'work_rec',
    x: 0, z: -51.5, y: 2.4, r: 4.8,
    category: 'GATE III · WORK EXPERIENCE — ROLE 2 [CONTRACT PROJECT]',
    titleEN: 'END-TO-END PROJECT LEAD — STAGE-BASED RECOMMENDER SYSTEM',
    bodyEN: 'Contract Project · Full 0-to-100 product owner from requirement analysis and personalization scenario definition to recommendation logic architecture, implementation, platform integration, and final delivery of a multi-stage categorized recommender.',
    titleFA: 'تجربه کاری دوم [پروژه قراردادی] · مسئول اجرای صفر تا صد سیستم توصیه‌گر مرحله‌ای',
    bodyFA: 'مالک چرخه کامل محصول از تحلیل نیازمندی و سناریوهای شخصی‌سازی تا طراحی منطق توصیه، پیاده‌سازی، یکپارچه‌سازی و تحویل نهایی.'
  },
  {
    id: 'work_perarin',
    x: 18.0, z: -51.5, y: 2.4, r: 4.8,
    category: 'GATE III · WORK EXPERIENCE — ROLE 3 [CURRENT ROLE]',
    titleEN: 'IT SPECIALIST — PERARIN PARS (TEHRAN, IRAN)',
    bodyEN: 'Current Role · Supporting enterprise IT operations, maintaining and upgrading digital services, and actively strengthening AI-aware technical capabilities for organizational systems and applied technology initiatives.',
    titleFA: 'تجربه کاری سوم [سمت فعلی] · کارشناس انفورماتیک — پرارین پارس',
    bodyFA: 'پشتیبانی عملیات فناوری اطلاعات سازمان، نگهداری و بهبود سرویس‌های دیجیتال و مشارکت در تقویت قابلیت‌های فنی آگاه از هوش مصنوعی.'
  },
  {
    id: 'work_teaching',
    x: 0, z: -66.5, y: 3.2, r: 4.8,
    category: 'GATE III · TEACHING & KNOWLEDGE TRANSFER',
    titleEN: 'AI INSTRUCTOR — UNIVERSITY FACULTY & NATIONAL INSTITUTIONS',
    bodyEN: 'Delivered general and specialized Artificial Intelligence instruction for faculty members of Allameh Tabataba’i University, the National Media Literacy Association of Iran, and the University of Applied Science and Technology (UAST).',
    titleFA: 'تدریس و انتقال دانش هوش مصنوعی',
    bodyFA: 'تدریس عمومی و تخصصی هوش مصنوعی برای هیئت علمی دانشگاه علامه طباطبایی، انجمن سواد رسانه کشور و دانشگاه جامع علمی‌کاربردی.'
  },

  // === GATE IV: APPLIED AI PROJECTS & RESEARCH LABS ===
  {
    id: 'proj_igp',
    x: -17.5, z: -90.0, y: 1.5, r: 4.8,
    category: 'GATE IV · AI PRODUCT [2025 · APACHE-2.0]',
    titleEN: 'INTERNATIONAL GYM PLATFORM (IGP) — MULTIMODAL AI [2025]',
    bodyEN: '2025 · Multimodal fitness and nutrition platform engineered with a hybrid architecture for memory-enabled chat, sentiment analysis, computer vision, OCR, and multilingual text & voice interaction. Published openly under the Apache-2.0 license (github.com/arshiaseyedjalili/IGP).',
    titleFA: 'محصول هوش مصنوعی [۲۰۲۵] · پلتفرم چندوجهی International Gym Platform',
    bodyFA: 'محصول چندوجهی ورزش و تغذیه با چت حافظه‌دار، تحلیل احساسات، بینایی ماشین، OCR و تعامل چندزبانه متنی و صوتی (منتشرشده با مجوز Apache-2.0).'
  },
  {
    id: 'proj_inversion',
    x: -17.5, z: -101.0, y: 1.5, r: 4.8,
    category: 'GATE IV · FINANCIAL ML RESEARCH [2026]',
    titleEN: 'INVERSION PARADOX — DEEP FX PREDICTION FRAMEWORK [2026]',
    bodyEN: '2026 · Theoretical and experimental research framework investigating systematic prediction inversion in deep foreign-exchange market models—encompassing formal problem formulation, behavioral analysis, and the Pratrader demo testbed (research context only; not investment advice).',
    titleFA: 'پژوهش یادگیری ماشین مالی [۲۰۲۶] · Inversion Paradox',
    bodyFA: 'چارچوب نظری و آزمایشی بررسی وارونگی نظام‌مند پیش‌بینی در مدل‌های عمیق بازار ارز و توسعه سامانه آزمون دمو Pratrader (صرفاً پژوهشی).'
  },
  {
    id: 'proj_speech',
    x: 17.5, z: -90.0, y: 1.5, r: 4.8,
    category: 'GATE IV · SPEECH AI',
    titleEN: 'OFFLINE PERSIAN SPEECH-TO-TEXT ENGINE',
    bodyEN: 'Speech AI · Offline-capable Persian automatic speech recognition prototype engineered to eliminate cloud API dependency, preserve full local governance over voice data, and enable sovereign domestic speech tooling.',
    titleFA: 'هوش گفتار · تبدیل صوت فارسی به متن به‌صورت آفلاین',
    bodyFA: 'پیاده‌سازی تبدیل گفتار فارسی به متن با اجرای آفلاین برای کاهش وابستگی به APIهای آنلاین و کنترل کامل بر داده صوتی.'
  },
  {
    id: 'proj_gradcam',
    x: 17.5, z: -101.0, y: 1.5, r: 4.8,
    category: 'GATE IV · EXPLAINABLE AI',
    titleEN: 'SKIN LESION ANALYSIS WITH GRAD-CAM ATTRIBUTION',
    bodyEN: 'Explainable AI · Computer vision research prototype classifying dermatological lesion imagery while generating spatial Grad-CAM heatmaps—focused on model transparency to assist human review rather than replacing clinical diagnosis.',
    titleFA: 'هوش مصنوعی تبیین‌پذیر · تحلیل ضایعات پوستی با Grad-CAM',
    bodyFA: 'نمونه پژوهشی بینایی ماشین برای طبقه‌بندی تصاویر ضایعات پوستی و تولید نقشه‌های Grad-CAM در پشتیبانی از تحلیل انسانی.'
  },

  // === GATE V: RECORDS, NATIONAL HONORS, CULTURAL AI & SACRED LEGACY ===
  {
    id: 'rec_camx',
    x: 16.5, z: -141.5, y: 2.0, r: 5.0,
    category: 'GATE V · BENCHMARK RECORD [2025–2026 · 93.43%]',
    titleEN: 'CAMX FRAMEWORK — 93.43% ON INTEL IMAGE CLASSIFICATION [2025–2026]',
    bodyEN: '2025–2026 · Designed and developed CAMX (Class-Attentive Mixup & Dynamic Layer Freezing) to control data augmentation and dynamic layer freezing, boosting training stability on near-boundary samples with a reported 93.43% accuracy on Intel Image Classification.',
    titleFA: 'رکورد پژوهشی [۲۰۲۵–۲۰۲۶] · چارچوب CAMX با دقت ۹۳٫۴۳٪',
    bodyFA: 'طراحی چارچوب Class-Attentive Mixup و Dynamic Layer Freezing با نتیجه گزارش‌شده ۹۳٫۴۳٪ روی معیار Intel Image Classification.'
  },
  {
    id: 'rec_sahifeh',
    x: 16.5, z: -158.5, y: 2.0, r: 5.2,
    category: 'GATE V · NATIONAL RECOGNITION & CULTURAL AI',
    titleEN: 'SAHIFEH BORHAN · “IRAN’S AI BOY” · CULTURAL AI BOOTH',
    bodyEN: 'Creator of Sahifeh Borhan (semantic retrieval & multi-perspective RAG reasoning on Nahj al-Balagha) · Co-founder of Ayandeh Academy & contributor to Iran’s Modern Cultural AI Booth · National Secretary-General of UAST Scientific Associations · Honored in Fars News as “Iran’s AI Boy” & “Best Student Leader” (1st Place National Team).',
    titleFA: 'صحیفه برهان · «پسر هوش مصنوعی ایران» · غرفه نوین هوش مصنوعی',
    bodyFA: 'توسعه سامانه دانش‌محور صحیفه برهان بر پایه نهج‌البلاغه، هم‌بنیان‌گذاری آکادمی آینده، مشارکت در برپایی غرفه نوین هوش مصنوعی، دبیرکلی ملی انجمن‌های علمی و معرفی در خبرگزاری فارس.'
  },
  {
    id: 'sacred_zulfiqar',
    x: -16.5, z: -152.0, y: 2.0, r: 5.2,
    category: 'GATE V · SPIRITUAL HERITAGE',
    titleEN: 'ZULFIQAR & THE AGATE RING · SPIRITUAL SYMBOLISM',
    bodyEN: 'Reverent architectural monuments honoring Imam Ali’s spiritual and intellectual legacy—symbolizing justice, moral courage, wisdom, and humility in harmony with the Chahar Bagh.',
    titleFA: 'ذوالفقار و نگین عقیق · میراث معنوی',
    bodyFA: 'یادمان‌های هنری عدالت، حکمت و تواضع در فرهنگ شیعی در هماهنگی با هندسه چهارباغ ایرانی.'
  },
  {
    id: 'sacred_quran',
    x: 0, z: -175.5, y: 2.6, r: 6.2,
    category: 'GATE V · SACRED FINALE',
    titleEN: 'THE HOLY QURAN & NAHJ AL-BALAGHA (SERMON 238 / 239)',
    bodyEN: '“They are life for knowledge and death for ignorance. Their forbearance tells you of their knowledge, their outer self of their inner self, and their silence of the wisdom of their speaking.” — Imam Ali (AS), Nahj al-Balagha, Sermon 238 (239, Subhi al-Salih).',
    titleFA: 'قرآن کریم و کلام امیرالمؤمنین (ع) — خطبه ۲۳۹ نهج‌البلاغه',
    bodyFA: '«هُمْ عَيْشُ الْعِلْمِ، وَمَوْتُ الْجَهْلِ، يُخْبِرُكُمْ حِلْمُهُمْ عَنْ عِلْمِهِمْ، وَظَاهِرُهُمْ عَنْ بَاطِنِهِمْ، وَصَمْتُهُمْ عَنْ حِكَمِ مَنْطِقِهِمْ» — آنان مایه حیات دانش و مرگ نادانی‌اند (ترجمه استاد محمد دشتی).'
  }
];
