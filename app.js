/**
 * สอศ. ภาค ก - ระบบจำลองการสอบเสมือนจริง (Mock Exam Web App)
 * Application Logic & State Engine
 */

(function () {
  'use strict';

  // Verify QUIZ_DATA is loaded
  const questionsDB = (typeof QUIZ_DATA !== 'undefined' && Array.isArray(QUIZ_DATA)) ? QUIZ_DATA : [];

  // Application State
  const state = {
    screen: 'lobby', // 'lobby' | 'exam' | 'result'
    activeQuestions: [],
    currentIndex: 0,
    userAnswers: {}, // index -> selected option index (0, 1, 2, 3)
    flagged: {}, // index -> boolean
    config: {
      title: '',
      subtitle: '',
      hasTimer: true,
      durationSeconds: 3600,
      remainingSeconds: 3600,
      practiceMode: false
    },
    timerInterval: null,
    fontSizeLevel: 1, // 0: small, 1: normal, 2: large
    reviewFilter: 'all', // 'all' | 'wrong' | 'correct' | 'flagged'
    timeSpentSeconds: 0
  };

  // DOM Elements Cache
  const el = {
    // Screens
    lobbyScreen: document.getElementById('lobby-screen'),
    examScreen: document.getElementById('exam-screen'),
    resultScreen: document.getElementById('result-screen'),

    // Nav
    brandLogo: document.getElementById('brand-logo'),
    themeToggleBtn: document.getElementById('theme-toggle-btn'),
    totalQuestionsCount: document.getElementById('total-questions-count'),

    // Lobby
    setsGrid: document.getElementById('sets-grid'),
    categoriesGrid: document.getElementById('categories-grid'),
    startCustomMockBtn: document.getElementById('start-custom-mock-btn'),

    // Exam View
    examTitle: document.getElementById('exam-title'),
    examCategoryBadge: document.getElementById('exam-category-badge'),
    examSourceBadge: document.getElementById('exam-source-badge'),
    qNumberBadge: document.getElementById('q-number-badge'),
    questionText: document.getElementById('question-text'),
    optionsList: document.getElementById('options-list'),
    instantFeedback: document.getElementById('instant-feedback'),
    flagBtn: document.getElementById('flag-btn'),
    prevBtn: document.getElementById('prev-btn'),
    nextBtn: document.getElementById('next-btn'),
    submitExamBtn: document.getElementById('submit-exam-btn'),
    exitExamBtn: document.getElementById('exit-exam-btn'),

    // Font Controls
    fontDecBtn: document.getElementById('font-dec-btn'),
    fontResetBtn: document.getElementById('font-reset-btn'),
    fontIncBtn: document.getElementById('font-inc-btn'),

    // Timer & Navigator
    timerClock: document.getElementById('timer-clock'),
    timerBar: document.getElementById('timer-bar'),
    navGrid: document.getElementById('nav-grid'),
    navAnsweredCount: document.getElementById('nav-answered-count'),
    navTotalCount: document.getElementById('nav-total-count'),

    // Result View
    resultBadge: document.getElementById('result-badge'),
    scoreNum: document.getElementById('score-num'),
    scoreMax: document.getElementById('score-max'),
    scorePercent: document.getElementById('score-percent'),
    resCorrectCount: document.getElementById('res-correct-count'),
    resWrongCount: document.getElementById('res-wrong-count'),
    resSkippedCount: document.getElementById('res-skipped-count'),
    resTimeSpent: document.getElementById('res-time-spent'),
    catBreakdownContainer: document.getElementById('category-breakdown-container'),
    reviewCardsList: document.getElementById('review-cards-list'),
    retakeExamBtn: document.getElementById('retake-exam-btn'),
    retryWrongBtn: document.getElementById('retry-wrong-btn'),
    backToLobbyBtn: document.getElementById('back-to-lobby-btn'),

    // Modals
    confirmModal: document.getElementById('confirm-modal'),
    modalTitle: document.getElementById('modal-title'),
    modalDesc: document.getElementById('modal-desc'),
    modalConfirmBtn: document.getElementById('modal-confirm-btn'),
    modalCancelBtn: document.getElementById('modal-cancel-btn'),
    toastMsg: document.getElementById('toast-msg')
  };

  // ============================================================================
  // Initialization & Setup
  // ============================================================================
  function init() {
    initTheme();
    renderLobbyStats();
    renderSetsCards();
    renderCategoryCards();
    setupEventListeners();
  }

  // Dark/Light Theme
  function initTheme() {
    const saved = localStorage.getItem('mock_exam_theme') || 'light';
    document.documentElement.setAttribute('data-theme', saved);
    updateThemeIcon(saved);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('mock_exam_theme', next);
    updateThemeIcon(next);
  }

  function updateThemeIcon(theme) {
    if (el.themeToggleBtn) {
      el.themeToggleBtn.innerHTML = theme === 'dark'
        ? '☀️ โหมดสว่าง'
        : '🌙 โหมดมืด';
    }
  }

  // Toast Notification
  function showToast(msg) {
    if (!el.toastMsg) return;
    el.toastMsg.textContent = msg;
    el.toastMsg.style.display = 'block';
    setTimeout(() => {
      el.toastMsg.style.display = 'none';
    }, 3000);
  }

  // ============================================================================
  // Lobby Rendering
  // ============================================================================
  function renderLobbyStats() {
    if (el.totalQuestionsCount) {
      el.totalQuestionsCount.textContent = questionsDB.length.toLocaleString('th-TH');
    }
  }

  // Group by Exam Sets
  function renderSetsCards() {
    if (!el.setsGrid) return;
    el.setsGrid.innerHTML = '';

    const setOrder = [
      { 
        key: 'set9_vocational_law_2569_updated', 
        name: 'กฎหมายอาชีวศึกษา พ.ร.บ. 2551 & ระเบียบ สอศ. บริหารสถานศึกษา พ.ศ. 2569 (อัปเดต)', 
        desc: 'เจาะลึกกฎหมายแม่บท พ.ร.บ.การอาชีวศึกษา 2551 และระเบียบ สอศ. ว่าด้วยการบริหารสถานศึกษา พ.ศ. 2569 (เริ่มใช้ปีการศึกษา 2569 เป็นต้นไป) 150 ข้ออัปเดตเข้มข้น พร้อมเฉลยละเอียดทุกข้อ', 
        author: 'พ.ร.บ.การอาชีวศึกษา 2551 & ระเบียบ สอศ. 2569',
        badge: 'อัปเดตใหม่ 2569 (150 ข้อ)'
      },
      { 
        key: 'set10_policy_2569_updated', 
        name: 'แนวข้อสอบ นโยบายกระทรวงศึกษาธิการและอาชีวศึกษา 2569 (อัปเดต)', 
        desc: 'แนวข้อสอบชุดที่ 11: นโยบาย ศธ. ปีงบประมาณ 2569-2570, ข้อสั่งการ รมว.ศธ., Work Smart, Cloud Kitchen, แผนการศึกษาแห่งชาติ 20 ปี และยุทธศาสตร์ชาติ 40 ข้อพร้อมเฉลย', 
        author: 'นโยบายกระทรวงศึกษาธิการ & สอศ. 2569',
        badge: 'อัปเดตใหม่ 2569 (40 ข้อ)'
      },
      { 
        key: 'set11_criteria_vocational_2569_updated', 
        name: 'แนวข้อสอบ หลักเกณฑ์ สอศ. 2569 (อัปเดต)', 
        desc: 'แนวข้อสอบชุดที่ 19: โครงสร้างการบริหารสถานศึกษา 4 ฝ่าย, กรอบคุณวุฒิวิชาชีพ (VQ), คณะกรรมการอาชีวศึกษาจังหวัด (อศจ.), การเปิด-ยุบแผนกวิชาชีพ และตราสัญลักษณ์ สอศ.', 
        author: 'หลักเกณฑ์เกี่ยวกับอาชีวศึกษา 2569',
        badge: 'อัปเดตใหม่ 2569 (31 ข้อ)'
      },
      { 
        key: 'set12_regulations_vocational_2569_updated', 
        name: 'แนวข้อสอบ ระเบียบอาชีวศึกษา 2569 ฉบับสมบูรณ์ (อัปเดต)', 
        desc: 'แนวข้อสอบระเบียบ สอศ. 2569 ฉบับเต็ม 80 ข้อ: 4 ฝ่าย 24 งาน, พัสดุภาครัฐและ e-GP, สผ.2-3, การยืมเงิน, ขนาดสถานศึกษา, การพานักเรียนไปนอกสถานศึกษา, บทลงโทษ 4 สถาน, การปิดสถานศึกษา และงานสารบรรณ', 
        author: 'ระเบียบอาชีวศึกษา 2569 (80 ข้อเต็ม)',
        badge: 'อัปเดตใหม่ 2569 (80 ข้อ)'
      },
      { 
        key: 'set13_ovec_policy_2569_updated', 
        name: 'แนวข้อสอบ นโยบายการพัฒนาอาชีวศึกษา 2569 (สอศ. 8 วาระงาน) (อัปเดต)', 
        desc: 'เจาะลึกอินโฟกราฟิกทางการ สอศ. 2569: OVEC One Team ทำดี ทำได้ ทำทันที, อาชีวะพระเอกของประเทศ, เรียนดี มีความสุข มีรายได้, 8 ประเด็นการพัฒนา (8 Agenda) 51 ข้อพร้อมเฉลยละเอียด', 
        author: 'นโยบายการพัฒนาอาชีวศึกษา 2569 (สอศ. 8 Agenda)',
        badge: 'อัปเดตใหม่ 2569 (51 ข้อ)'
      },
      { key: 'set1_100q', name: 'เก็งข้อสอบ ภาค ก 100 ข้อ', desc: 'ความรอบรู้และเหตุการณ์ปัจจุบัน ไวรัสโควิด-19 กฎหมาย และจรรยาบรรณวิชาชีพ', author: 'รองต้น เกียรติศักดิ์' },
      { key: 'set2_kiattisak2563', name: 'เก็งข้อสอบอาชีวศึกษา 2563 พร้อมเฉลย (474 ข้อ)', desc: 'รวมข้อสอบ 26 หมวด: รัฐธรรมนูญ, ยุทธศาสตร์ชาติ, พ.ร.บ.อาชีวศึกษา, วินัย และระเบียบ สอศ.', author: 'รองฯ เกียรติศักดิ์ ชัยภิบาล' },
      { key: 'set3_feb2564', name: 'แนวข้อสอบรอบกรณีพิเศษ (21 ก.พ. 2564)', desc: 'ข้อสอบจริงจำมา: วิชาการศึกษา, 4MAT, 3R 8C, หลักสูตร และการวัดประเมินผล', author: 'ครูกิ๊ฟ, ครู Tuksina, ครูเก๋ พัชรี' },
      { key: 'set4_feb2559', name: 'แนวข้อสอบครูผู้ช่วยจำมา (7 ก.พ. 2559)', desc: 'ข้อสอบจริงจำมา: อาเซียน, กฎหมายอาชีวะ, ระเบียบสถานศึกษา, จรรยาบรรณ และคณิตศาสตร์', author: 'ครูพัชรี ยิ่งยศ (ครูเก๋)' },
      { key: 'set5_sep2558', name: 'เก็งข้อสอบของจริง (13 ก.ย. 2558)', desc: 'แนวข้อสอบจริง: วัฒนธรรมประเพณีไทย, อาเซียน, พ.ร.บ.การศึกษา, วินัย 5 สถาน', author: 'ครูพัชรี ยิ่งยศ (วก.กระบุรี)' },
      { key: 'set6_experience', name: 'แนวข้อสอบ 29 พ.ค. 59 & รอบประสบการณ์ 60', desc: 'รวมข้อสอบด้านคุณธรรม จริยธรรมครู, หลักสูตร ปวช./ปวส., การประกันคุณภาพ และนโยบาย ศธ.', author: 'ครูเก๋ พัชรี & คณะ' },
      { key: 'set7_yodying63', name: 'คลังเก็งประเด็นสำคัญเหตุพิเศษ (ดร.ประเวศ)', desc: 'คลังสรุปเก็งข้อสอบเล่ม 173 หน้า ครอบคลุมกฎหมายอาชีวศึกษา วินัย และหลักการสอน', author: 'ดร.ประเวศ ยอดยิ่ง' },
      { key: 'set8_roles_summary', name: 'นโยบายปรับบทบาทสถานศึกษาและสรุปเข้ม', desc: 'สรุปนโยบายปรับบทบาท วษท. (1 สถานศึกษา 1 ฟาร์มเด่น), ทวิศึกษา, สารพัดช่าง และหลักธรรม', author: 'สอศ. & สรุปครูเก๋' }
    ];

    setOrder.forEach(item => {
      const qInSet = questionsDB.filter(q => q.setKey === item.key);
      if (qInSet.length === 0) return;

      const card = document.createElement('div');
      card.className = 'exam-card';
      const badgeHtml = item.badge 
        ? `<span class="category-tag" style="background: #fef3c7; color: #b45309; border: 1px solid #f59e0b; font-weight: 700;">⭐ ${item.badge}</span>`
        : `<span class="category-tag">ชุดข้อสอบ</span>`;

      card.innerHTML = `
        <div class="card-top">
          <div class="card-badge-row">
            ${badgeHtml}
            <span class="count-tag"><strong>${qInSet.length}</strong> ข้อ</span>
          </div>
          <h3 class="card-title">${item.name}</h3>
          <p class="card-desc">${item.desc}</p>
          <div class="card-source">
            <span>📄 ${item.author}</span>
          </div>
        </div>
        <div class="card-bottom">
          <button class="btn btn-primary start-set-btn" style="flex: 1;" data-set="${item.key}" data-title="${item.name}">
            ✍️ เริ่มสอบจับเวลา
          </button>
          <button class="btn btn-outline study-set-btn" style="flex: 1;" data-set="${item.key}" data-title="${item.name}">
            📖 ดูเฉลยละเอียด
          </button>
        </div>
      `;
      el.setsGrid.appendChild(card);
    });

    // Event delegation
    el.setsGrid.addEventListener('click', (e) => {
      const studyBtn = e.target.closest('.study-set-btn');
      if (studyBtn) {
        e.stopPropagation();
        openStudyModeBySet(studyBtn.dataset.set, studyBtn.dataset.title);
        return;
      }

      const startBtn = e.target.closest('.start-set-btn');
      if (startBtn) {
        e.stopPropagation();
        startExamBySet(startBtn.dataset.set, startBtn.dataset.title);
        return;
      }

      const card = e.target.closest('.exam-card');
      if (card) {
        const btn = card.querySelector('.start-set-btn');
        if (btn) startExamBySet(btn.dataset.set, btn.dataset.title);
      }
    });
  }

  // Group by Categories
  function renderCategoryCards() {
    if (!el.categoriesGrid) return;
    el.categoriesGrid.innerHTML = '';

    const catInfo = [
      { name: 'กฎหมายอาชีวศึกษาและระเบียบที่เกี่ยวข้อง', icon: '🏛️', desc: 'พ.ร.บ.การอาชีวศึกษา 2551, กฎกระทรวงแบ่งส่วนราชการ สอศ., ระเบียบสถานศึกษา 2552, หลักสูตร ปวช./ปวส.' },
      { name: 'กฎหมายการศึกษาและรัฐธรรมนูญ', icon: '⚖️', desc: 'รัฐธรรมนูญ 2560, พ.ร.บ.การศึกษาแห่งชาติ, พ.ร.บ.ระเบียบข้าราชการครู, พ.ร.บ.สภาครู, พ.ร.บ.คุ้มครองเด็ก' },
      { name: 'ความรอบรู้ เหตุการณ์ปัจจุบัน และนโยบายรัฐบาล', icon: '🌐', desc: 'สถานการณ์โควิด-19, ยุทธศาสตร์ชาติ 20 ปี, แผนพัฒนาเศรษฐกิจและสังคมแห่งชาติ, อาเซียน, วัฒนธรรมไทย' },
      { name: 'วินัย คุณธรรม จริยธรรม และจรรยาบรรณวิชาชีพครู', icon: '✨', desc: 'วินัยและการรักษาวินัย, โทษ 5 สถาน, จรรยาบรรณวิชาชีพ 5 ด้าน 9 ข้อ, สมรรถนะครู, ฆราวาสธรรม, สังคหวัตถุ' },
      { name: 'วิชาการศึกษาและหลักสูตรการสอน', icon: '📚', desc: 'การจัดการชั้นเรียน, 4MAT, CIPPA, จิตวิทยาการแนะแนว, การวิจัยในชั้นเรียน, การวัดและประเมินผล (IOC), อวท.' },
      { name: 'ความสามารถทั่วไป ภาษาไทย และภาษาอังกฤษ', icon: '📝', desc: 'การคิดคำนวณเหตุผล, สถิติพิสัย, ภาษาไทยการสะกดคำราชาศัพท์, ภาษาอังกฤษพื้นฐานสำหรับการทำงาน' }
    ];

    catInfo.forEach(item => {
      const qInCat = questionsDB.filter(q => q.category === item.name);
      if (qInCat.length === 0) return;

      const card = document.createElement('div');
      card.className = 'exam-card';
      card.innerHTML = `
        <div class="card-top">
          <div class="card-badge-row">
            <span class="category-tag">${item.icon} รายวิชา</span>
            <span class="count-tag"><strong>${qInCat.length}</strong> ข้อ</span>
          </div>
          <h3 class="card-title">${item.name}</h3>
          <p class="card-desc">${item.desc}</p>
        </div>
        <div class="card-bottom">
          <button class="btn btn-primary start-cat-btn" style="flex: 1;" data-cat="${item.name}">
            ✍️ สอบหมวดนี้
          </button>
          <button class="btn btn-outline study-cat-btn" style="flex: 1;" data-cat="${item.name}">
            📖 ดูเฉลยหมวดนี้
          </button>
        </div>
      `;
      el.categoriesGrid.appendChild(card);
    });

    el.categoriesGrid.addEventListener('click', (e) => {
      const studyBtn = e.target.closest('.study-cat-btn');
      if (studyBtn) {
        e.stopPropagation();
        openStudyModeByCategory(studyBtn.dataset.cat);
        return;
      }

      const startBtn = e.target.closest('.start-cat-btn');
      if (startBtn) {
        e.stopPropagation();
        startExamByCategory(startBtn.dataset.cat);
        return;
      }

      const card = e.target.closest('.exam-card');
      if (card) {
        const btn = card.querySelector('.start-cat-btn');
        if (btn) startExamByCategory(btn.dataset.cat);
      }
    });
  }

  // ============================================================================
  // Study Mode / View All Explanations Immediately
  // ============================================================================
  function openStudyModeBySet(setKey, setTitle) {
    const list = questionsDB.filter(q => q.setKey === setKey);
    if (!list.length) return;
    openStudyMode(list, setTitle, `ชุดข้อสอบจากเอกสารต้นฉบับ (${list.length} ข้อ)`);
  }

  function openStudyModeByCategory(catName) {
    const list = questionsDB.filter(q => q.category === catName);
    if (!list.length) return;
    openStudyMode(list, catName, `โหมดอ่านทบทวนและเฉลยรายวิชา (${list.length} ข้อ)`);
  }

  function openStudyMode(questions, title, subtitle) {
    state.activeQuestions = questions;
    state.examTitle = title;
    state.examSubtitle = subtitle;
    state.userAnswers = {};
    state.flagged = {};
    state.timeSpentSeconds = 0;
    state.isExamActive = false;
    clearInterval(state.timerInterval);

    // Pre-populate with correct answers to highlight them
    questions.forEach((q, idx) => {
      state.userAnswers[idx] = q.answer;
    });

    if (el.scoreNum) {
      el.scoreNum.textContent = questions.length;
      el.scoreNum.className = 'score-num pass';
    }
    if (el.scoreMax) el.scoreMax.textContent = `/ ${questions.length} ข้อ`;
    if (el.scorePercent) el.scorePercent.textContent = `โหมดอ่านทบทวนและดูเฉลยละเอียด (${questions.length} ข้อ)`;
    if (el.resultBadge) {
      el.resultBadge.className = 'result-badge pass';
      el.resultBadge.innerHTML = `📖 โหมดอ่านทบทวนและดูเฉลยละเอียด: ${title}`;
    }
    if (el.resCorrectCount) el.resCorrectCount.textContent = `${questions.length} ข้อ`;
    if (el.resWrongCount) el.resWrongCount.textContent = `0 ข้อ`;
    if (el.resSkippedCount) el.resSkippedCount.textContent = `0 ข้อ`;
    if (el.resTimeSpent) el.resTimeSpent.textContent = `โหมดอ่านทบทวน`;

    const catStats = {};
    questions.forEach(q => {
      const cat = q.category || 'ทั่วไป';
      if (!catStats[cat]) catStats[cat] = { total: 0, correct: 0 };
      catStats[cat].total++;
      catStats[cat].correct++;
    });
    renderCategoryBreakdown(catStats);

    renderReviewCards('all');
    switchScreen('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast(`📖 เปิดโหมดอ่านทบทวนและเฉลยละเอียด ${questions.length} ข้อ`);
  }

  // ============================================================================
  // Exam Engine
  // ============================================================================
  function startExamBySet(setKey, setTitle) {
    const list = questionsDB.filter(q => q.setKey === setKey);
    if (!list.length) return;

    // Determine default duration (1.2 minutes per question)
    const minutes = Math.max(15, Math.ceil(list.length * 1.2));
    setupExamSession({
      questions: list,
      title: setTitle,
      subtitle: `ชุดข้อสอบจากเอกสารต้นฉบับ (${list.length} ข้อ)`,
      durationMinutes: minutes,
      hasTimer: true,
      practiceMode: false
    });
  }

  function startExamByCategory(catName) {
    const list = questionsDB.filter(q => q.category === catName);
    if (!list.length) return;

    // If category has lots of questions, allow doing up to 50 or full
    const minutes = Math.max(20, Math.ceil(list.length * 1.2));
    setupExamSession({
      questions: list,
      title: `หมวดวิชา: ${catName}`,
      subtitle: `รวมข้อสอบในหมวดทั้งหมด (${list.length} ข้อ)`,
      durationMinutes: minutes,
      hasTimer: true,
      practiceMode: false
    });
  }

  function startCustomMock(count, minutes, practiceMode, shuffle) {
    let pool = [...questionsDB];
    if (shuffle) {
      pool.sort(() => Math.random() - 0.5);
    }
    const selected = pool.slice(0, Math.min(count, pool.length));

    setupExamSession({
      questions: selected,
      title: `ชุดจำลองการสอบเสมือนจริง ภาค ก (${selected.length} ข้อ)`,
      subtitle: practiceMode ? 'โหมดฝึกฝน (เฉลยทีละข้อทันที)' : `สอบจับเวลาเสมือนจริง (${minutes} นาที)`,
      durationMinutes: minutes,
      hasTimer: !practiceMode,
      practiceMode: practiceMode
    });
  }

  function setupExamSession(cfg) {
    state.activeQuestions = cfg.questions;
    state.currentIndex = 0;
    state.userAnswers = {};
    state.flagged = {};
    state.config = {
      title: cfg.title,
      subtitle: cfg.subtitle,
      hasTimer: cfg.hasTimer,
      durationSeconds: (cfg.durationMinutes || 60) * 60,
      remainingSeconds: (cfg.durationMinutes || 60) * 60,
      practiceMode: cfg.practiceMode || false
    };
    state.timeSpentSeconds = 0;

    // Reset UI
    switchScreen('exam');
    updateHeaderInfo();
    renderQuestion(0);
    renderNavigator();

    if (state.config.hasTimer) {
      startTimer();
    } else {
      if (el.timerClock) el.timerClock.textContent = 'โหมดฝึกฝน';
      if (el.timerBar) el.timerBar.style.width = '100%';
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function updateHeaderInfo() {
    if (el.examTitle) el.examTitle.textContent = state.config.title;
  }

  // Timer Management
  function startTimer() {
    clearInterval(state.timerInterval);
    updateTimerDisplay();

    state.timerInterval = setInterval(() => {
      state.config.remainingSeconds--;
      state.timeSpentSeconds++;
      updateTimerDisplay();

      if (state.config.remainingSeconds <= 0) {
        clearInterval(state.timerInterval);
        showToast('⏰ หมดเวลาการสอบ! ระบบกำลังส่งคำตอบอัตโนมัติ...');
        setTimeout(() => {
          submitExam();
        }, 1500);
      }
    }, 1000);
  }

  function updateTimerDisplay() {
    if (!el.timerClock) return;
    const sec = Math.max(0, state.config.remainingSeconds);
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const secs = sec % 60;

    let timeStr = '';
    if (hrs > 0) {
      timeStr = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    } else {
      timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    el.timerClock.textContent = timeStr;

    // Visual Alert Classes
    el.timerClock.classList.remove('warning', 'danger');
    if (sec <= 60) {
      el.timerClock.classList.add('danger');
    } else if (sec <= 300) {
      el.timerClock.classList.add('warning');
    }

    if (el.timerBar) {
      const pct = (sec / state.config.durationSeconds) * 100;
      el.timerBar.style.width = `${pct}%`;
      if (sec <= 60) {
        el.timerBar.style.backgroundColor = 'var(--danger)';
      } else if (sec <= 300) {
        el.timerBar.style.backgroundColor = 'var(--warning)';
      } else {
        el.timerBar.style.backgroundColor = 'var(--primary-light)';
      }
    }
  }

  // Render Current Question
  function renderQuestion(idx) {
    if (idx < 0 || idx >= state.activeQuestions.length) return;
    state.currentIndex = idx;
    const q = state.activeQuestions[idx];

    // Badge & Metadata
    if (el.qNumberBadge) el.qNumberBadge.textContent = `ข้อที่ ${idx + 1} / ${state.activeQuestions.length}`;
    if (el.examCategoryBadge) el.examCategoryBadge.textContent = q.category || 'ทั่วไป';
    if (el.examSourceBadge) el.examSourceBadge.textContent = q.sourceTitle || q.sourceFile || '';

    // Question Text
    if (el.questionText) {
      el.questionText.textContent = q.question;
      applyFontSize();
    }

    // Flag button state
    if (el.flagBtn) {
      const isFlagged = !!state.flagged[idx];
      el.flagBtn.classList.toggle('flagged', isFlagged);
      el.flagBtn.innerHTML = isFlagged ? '🚩 ปักธงแล้ว' : '🏳️ ปักธงทบทวน';
    }

    // Render Options (ก, ข, ค, ง)
    if (el.optionsList) {
      el.optionsList.innerHTML = '';
      const letters = ['ก', 'ข', 'ค', 'ง'];
      const userSel = state.userAnswers[idx];

      q.options.forEach((optText, oIdx) => {
        const item = document.createElement('div');
        item.className = 'option-item' + (userSel === oIdx ? ' selected' : '');
        item.dataset.optIndex = oIdx;

        item.innerHTML = `
          <div class="opt-radio">${letters[oIdx]}</div>
          <div class="opt-letter">${letters[oIdx]}.</div>
          <div class="opt-text">${optText}</div>
        `;

        item.addEventListener('click', () => {
          selectOption(idx, oIdx);
        });

        el.optionsList.appendChild(item);
      });
    }

    // Practice mode instant explanation
    if (el.instantFeedback) {
      if (state.config.practiceMode && state.userAnswers[idx] !== undefined) {
        const userSel = state.userAnswers[idx];
        const isRight = userSel === q.answer;
        el.instantFeedback.innerHTML = `
          <div style="font-weight: 700; color: ${isRight ? 'var(--success-dark)' : 'var(--danger-dark)'}; margin-bottom: 0.4rem;">
            ${isRight ? '✓ ตอบถูกต้อง!' : '✕ ตอบผิด!'}
          </div>
          <div>${q.explanation || `คำตอบที่ถูกต้องคือ ข้อ ${q.answerLetter}: ${q.answerText}`}</div>
        `;
        el.instantFeedback.classList.add('show');
      } else {
        el.instantFeedback.classList.remove('show');
      }
    }

    // Update Next/Prev Button states
    if (el.prevBtn) el.prevBtn.disabled = idx === 0;
    if (el.nextBtn) {
      if (idx === state.activeQuestions.length - 1) {
        el.nextBtn.textContent = 'ตรวจคำตอบ / ส่งข้อสอบ ➜';
        el.nextBtn.classList.add('btn-accent');
      } else {
        el.nextBtn.textContent = 'ข้อถัดไป ❯';
        el.nextBtn.classList.remove('btn-accent');
      }
    }

    updateNavigatorHighlight();
  }

  function selectOption(qIdx, optIdx) {
    state.userAnswers[qIdx] = optIdx;

    // Update option card style immediately
    const optionCards = el.optionsList.querySelectorAll('.option-item');
    optionCards.forEach((c, i) => {
      c.classList.toggle('selected', i === optIdx);
    });

    // Update navigator button color
    updateNavigatorHighlight();

    // If practice mode, show feedback immediately
    if (state.config.practiceMode) {
      renderQuestion(qIdx);
    }
  }

  function toggleFlag(idx) {
    state.flagged[idx] = !state.flagged[idx];
    if (el.flagBtn) {
      const isFlagged = !!state.flagged[idx];
      el.flagBtn.classList.toggle('flagged', isFlagged);
      el.flagBtn.innerHTML = isFlagged ? '🚩 ปักธงแล้ว' : '🏳️ ปักธงทบทวน';
    }
    updateNavigatorHighlight();
  }

  // Question Navigator
  function renderNavigator() {
    if (!el.navGrid) return;
    el.navGrid.innerHTML = '';

    const total = state.activeQuestions.length;
    if (el.navTotalCount) el.navTotalCount.textContent = total;

    for (let i = 0; i < total; i++) {
      const btn = document.createElement('button');
      btn.className = 'nav-num-btn';
      btn.textContent = i + 1;
      btn.dataset.idx = i;

      btn.addEventListener('click', () => {
        renderQuestion(i);
        window.scrollTo({ top: 120, behavior: 'smooth' });
      });

      el.navGrid.appendChild(btn);
    }

    updateNavigatorHighlight();
  }

  function updateNavigatorHighlight() {
    if (!el.navGrid) return;
    const buttons = el.navGrid.querySelectorAll('.nav-num-btn');
    let answeredCount = 0;

    buttons.forEach((btn, i) => {
      const isCurrent = i === state.currentIndex;
      const isAnswered = state.userAnswers[i] !== undefined;
      const isFlagged = !!state.flagged[i];

      if (isAnswered) answeredCount++;

      btn.classList.toggle('current', isCurrent);
      btn.classList.toggle('answered', isAnswered);
      btn.classList.toggle('flagged', isFlagged);
    });

    if (el.navAnsweredCount) el.navAnsweredCount.textContent = answeredCount;
  }

  // Font size adjustments
  function applyFontSize() {
    if (!el.questionText) return;
    const sizes = ['1.05rem', '1.2rem', '1.4rem'];
    el.questionText.style.fontSize = sizes[state.fontSizeLevel];
  }

  // Screen Switcher
  function switchScreen(target) {
    state.screen = target;
    [el.lobbyScreen, el.examScreen, el.resultScreen].forEach(s => {
      if (s) s.classList.remove('active');
    });

    if (target === 'lobby' && el.lobbyScreen) el.lobbyScreen.classList.add('active');
    if (target === 'exam' && el.examScreen) el.examScreen.classList.add('active');
    if (target === 'result' && el.resultScreen) el.resultScreen.classList.add('active');
  }

  // ============================================================================
  // Scoring & Evaluation Engine (ตรวจข้อสอบ)
  // ============================================================================
  function submitExam() {
    clearInterval(state.timerInterval);

    const questions = state.activeQuestions;
    let correctCount = 0;
    let wrongCount = 0;
    let skippedCount = 0;

    const catStats = {};

    questions.forEach((q, idx) => {
      const userSel = state.userAnswers[idx];
      const isAnswered = userSel !== undefined;
      const isCorrect = isAnswered && userSel === q.answer;

      if (!isAnswered) {
        skippedCount++;
      } else if (isCorrect) {
        correctCount++;
      } else {
        wrongCount++;
      }

      // Track by category
      const cat = q.category || 'ทั่วไป';
      if (!catStats[cat]) {
        catStats[cat] = { total: 0, correct: 0 };
      }
      catStats[cat].total++;
      if (isCorrect) catStats[cat].correct++;
    });

    const total = questions.length;
    const pct = total > 0 ? ((correctCount / total) * 100).toFixed(1) : 0;
    const isPass = parseFloat(pct) >= 60.0;

    // Render Result Overview
    if (el.scoreNum) {
      el.scoreNum.textContent = correctCount;
      el.scoreNum.className = 'score-num ' + (isPass ? 'pass' : 'fail');
    }
    if (el.scoreMax) el.scoreMax.textContent = `/ ${total} คะแนน`;
    if (el.scorePercent) el.scorePercent.textContent = `คิดเป็น ${pct}% (${isPass ? 'ผ่านเกณฑ์ 60%' : 'ต่ำกว่าเกณฑ์ 60%'})`;

    if (el.resultBadge) {
      el.resultBadge.className = 'result-badge ' + (isPass ? 'pass' : 'fail');
      el.resultBadge.innerHTML = isPass
        ? '🎉 ยินดีด้วย! คุณผ่านเกณฑ์การสอบ ครูผู้ช่วย ภาค ก'
        : '💪 สู้ต่อไป! ยังไม่ผ่านเกณฑ์ 60% ลองฝึกฝนเพิ่มเติม';
    }

    if (el.resCorrectCount) el.resCorrectCount.textContent = `${correctCount} ข้อ`;
    if (el.resWrongCount) el.resWrongCount.textContent = `${wrongCount} ข้อ`;
    if (el.resSkippedCount) el.resSkippedCount.textContent = `${skippedCount} ข้อ`;

    // Time spent display
    if (el.resTimeSpent) {
      const mins = Math.floor(state.timeSpentSeconds / 60);
      const secs = state.timeSpentSeconds % 60;
      el.resTimeSpent.textContent = `${mins} นาที ${secs} วินาที`;
    }

    // Category Breakdown Bars
    renderCategoryBreakdown(catStats);

    // Detailed Review List
    renderReviewCards('all');

    switchScreen('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderCategoryBreakdown(catStats) {
    if (!el.catBreakdownContainer) return;
    el.catBreakdownContainer.innerHTML = '';

    for (const [catName, stat] of Object.entries(catStats)) {
      const pct = Math.round((stat.correct / stat.total) * 100);
      const isGood = pct >= 60;

      const item = document.createElement('div');
      item.className = 'cat-bar-item';
      item.innerHTML = `
        <div class="cat-bar-info">
          <span><strong>${catName}</strong></span>
          <span>${stat.correct}/${stat.total} ข้อ (${pct}%)</span>
        </div>
        <div class="cat-bar-track">
          <div class="cat-bar-fill" style="width: ${pct}%; background-color: ${isGood ? 'var(--success)' : 'var(--danger)'};"></div>
        </div>
      `;
      el.catBreakdownContainer.appendChild(item);
    }
  }

  // Review List Filtering
  function renderReviewCards(filter) {
    if (!el.reviewCardsList) return;
    state.reviewFilter = filter;
    el.reviewCardsList.innerHTML = '';

    const letters = ['ก', 'ข', 'ค', 'ง'];

    state.activeQuestions.forEach((q, idx) => {
      const userSel = state.userAnswers[idx];
      const isAnswered = userSel !== undefined;
      const isCorrect = isAnswered && userSel === q.answer;
      const isFlagged = !!state.flagged[idx];

      // Filter check
      if (filter === 'wrong' && (isCorrect || !isAnswered)) return;
      if (filter === 'correct' && !isCorrect) return;
      if (filter === 'flagged' && !isFlagged) return;

      let cardClass = 'review-card ';
      if (!isAnswered) {
        cardClass += 'unanswered-card';
      } else if (isCorrect) {
        cardClass += 'correct-card';
      } else {
        cardClass += 'wrong-card';
      }

      const card = document.createElement('div');
      card.className = cardClass;

      let statusBadge = '';
      if (!isAnswered) {
        statusBadge = '<span style="color: var(--warning); font-weight: 700;">⚠️ ไม่ได้ตอบ</span>';
      } else if (isCorrect) {
        statusBadge = '<span style="color: var(--success-dark); font-weight: 700;">✓ ตอบถูก (+1)</span>';
      } else {
        statusBadge = '<span style="color: var(--danger-dark); font-weight: 700;">✕ ตอบผิด (0)</span>';
      }

      let optionsHtml = '';
      q.options.forEach((optText, oIdx) => {
        const isUserChoice = userSel === oIdx;
        const isAnswerChoice = q.answer === oIdx;

        let optClass = 'review-opt-item ';
        let icon = '';

        if (isUserChoice && isAnswerChoice) {
          optClass += 'user-correct';
          icon = '✓';
        } else if (isUserChoice && !isAnswerChoice) {
          optClass += 'user-wrong';
          icon = '✕';
        } else if (isAnswerChoice) {
          optClass += 'correct-answer';
          icon = '★ คำตอบที่ถูกต้อง';
        }

        optionsHtml += `
          <div class="${optClass}">
            <strong style="width: 24px;">${letters[oIdx]}.</strong>
            <span style="flex: 1;">${optText}</span>
            ${icon ? `<span style="font-weight: 700; font-size: 0.85rem;">${icon}</span>` : ''}
          </div>
        `;
      });

      card.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.85rem;">
          <div style="display: flex; gap: 0.5rem; align-items: center;">
            <span class="q-number-badge">ข้อที่ ${idx + 1}</span>
            <span class="category-tag">${q.category || 'ทั่วไป'}</span>
          </div>
          <div>${statusBadge}</div>
        </div>
        <h4 style="font-size: 1.1rem; line-height: 1.5; margin-bottom: 1rem; color: var(--text-main); font-weight: 600;">
          ${q.question}
        </h4>
        <div style="margin-bottom: 1rem;">
          ${optionsHtml}
        </div>
        <div class="explanation-box">
          <strong>💡 คำอธิบายเฉลย:</strong> ${q.explanation || `เฉลยข้อ ${q.answerLetter}: ${q.answerText}`}
          ${q.topic ? `<br><small style="color: var(--text-muted);">หัวข้อ: ${q.topic} | แหล่งที่มา: ${q.sourceTitle || q.sourceFile}</small>` : ''}
        </div>
      `;

      el.reviewCardsList.appendChild(card);
    });

    if (el.reviewCardsList.children.length === 0) {
      el.reviewCardsList.innerHTML = `
        <div style="text-align: center; padding: 3rem; color: var(--text-muted);">
          ไม่พบข้อสอบในเงื่อนไขการกรองนี้
        </div>
      `;
    }
  }

  // Retake only wrong answers
  function retryWrongQuestions() {
    const wrongList = [];
    state.activeQuestions.forEach((q, idx) => {
      const userSel = state.userAnswers[idx];
      if (userSel === undefined || userSel !== q.answer) {
        wrongList.push(q);
      }
    });

    if (!wrongList.length) {
      showToast('เยี่ยมมาก! คุณไม่มีข้อที่ตอบผิดเลย 🎉');
      return;
    }

    setupExamSession({
      questions: wrongList,
      title: `ทำซ้ำเฉพาะข้อที่ตอบผิด (${wrongList.length} ข้อ)`,
      subtitle: 'ทบทวนเพื่อความเข้าใจอย่างแม่นยำ 100%',
      durationMinutes: Math.max(15, Math.ceil(wrongList.length * 1.2)),
      hasTimer: true,
      practiceMode: false
    });
  }

  // ============================================================================
  // Event Listeners
  // ============================================================================
  function setupEventListeners() {
    // Theme toggle
    if (el.themeToggleBtn) {
      el.themeToggleBtn.addEventListener('click', toggleTheme);
    }

    // Brand logo returns to lobby
    if (el.brandLogo) {
      el.brandLogo.addEventListener('click', () => {
        if (state.screen === 'exam') {
          showModal('ต้องการออกจากห้องสอบ?', 'ความคืบหน้าในการทำข้อสอบปัจจุบันจะไม่ถูกบันทึก', () => {
            clearInterval(state.timerInterval);
            switchScreen('lobby');
          });
        } else {
          switchScreen('lobby');
        }
      });
    }

    // Lobby Tabs switching
    const tabs = document.querySelectorAll('.tab-btn');
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');

        const targetPanel = tab.dataset.tab;
        document.querySelectorAll('.tab-panel').forEach(p => {
          p.classList.remove('active');
          if (p.id === targetPanel) p.classList.add('active');
        });
      });
    });

    // Mock Presets Selection
    const presets = document.querySelectorAll('.preset-card');
    presets.forEach(p => {
      p.addEventListener('click', () => {
        presets.forEach(pr => pr.classList.remove('selected'));
        p.classList.add('selected');
      });
    });

    // Start Custom Mock button
    if (el.startCustomMockBtn) {
      el.startCustomMockBtn.addEventListener('click', () => {
        const activePreset = document.querySelector('.preset-card.selected');
        const count = activePreset ? parseInt(activePreset.dataset.count, 10) : 50;
        const minutes = activePreset ? parseInt(activePreset.dataset.time, 10) : 60;
        const shuffle = document.getElementById('opt-shuffle')?.checked ?? true;
        const practice = document.getElementById('opt-instant')?.checked ?? false;

        startCustomMock(count, minutes, practice, shuffle);
      });
    }

    // Question navigation
    if (el.prevBtn) {
      el.prevBtn.addEventListener('click', () => {
        if (state.currentIndex > 0) {
          renderQuestion(state.currentIndex - 1);
          window.scrollTo({ top: 120, behavior: 'smooth' });
        }
      });
    }

    if (el.nextBtn) {
      el.nextBtn.addEventListener('click', () => {
        if (state.currentIndex < state.activeQuestions.length - 1) {
          renderQuestion(state.currentIndex + 1);
          window.scrollTo({ top: 120, behavior: 'smooth' });
        } else {
          // Last question -> trigger submit confirm
          promptSubmitExam();
        }
      });
    }

    // Flag button
    if (el.flagBtn) {
      el.flagBtn.addEventListener('click', () => {
        toggleFlag(state.currentIndex);
      });
    }

    // Submit button
    if (el.submitExamBtn) {
      el.submitExamBtn.addEventListener('click', promptSubmitExam);
    }

    // Exit exam button
    if (el.exitExamBtn) {
      el.exitExamBtn.addEventListener('click', () => {
        showModal('ต้องการออกจากการสอบ?', 'คำตอบที่ทำไว้จะถูกยกเลิกและกลับสู่หน้าเลือกข้อสอบ', () => {
          clearInterval(state.timerInterval);
          switchScreen('lobby');
        });
      });
    }

    // Font size controls
    if (el.fontDecBtn) {
      el.fontDecBtn.addEventListener('click', () => {
        if (state.fontSizeLevel > 0) {
          state.fontSizeLevel--;
          applyFontSize();
        }
      });
    }
    if (el.fontResetBtn) {
      el.fontResetBtn.addEventListener('click', () => {
        state.fontSizeLevel = 1;
        applyFontSize();
      });
    }
    if (el.fontIncBtn) {
      el.fontIncBtn.addEventListener('click', () => {
        if (state.fontSizeLevel < 2) {
          state.fontSizeLevel++;
          applyFontSize();
        }
      });
    }

    // Result buttons
    if (el.retakeExamBtn) {
      el.retakeExamBtn.addEventListener('click', () => {
        setupExamSession({
          questions: state.activeQuestions,
          title: state.config.title,
          subtitle: state.config.subtitle,
          durationMinutes: Math.ceil(state.config.durationSeconds / 60),
          hasTimer: state.config.hasTimer,
          practiceMode: state.config.practiceMode
        });
      });
    }

    if (el.retryWrongBtn) {
      el.retryWrongBtn.addEventListener('click', retryWrongQuestions);
    }

    if (el.backToLobbyBtn) {
      el.backToLobbyBtn.addEventListener('click', () => {
        switchScreen('lobby');
      });
    }

    // Review tab filter buttons
    const reviewTabs = document.querySelectorAll('.review-tab-btn');
    reviewTabs.forEach(btn => {
      btn.addEventListener('click', () => {
        reviewTabs.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderReviewCards(btn.dataset.filter);
      });
    });

    // Keyboard navigation (ArrowLeft = Prev, ArrowRight = Next, 1-4 or ก-ง for choices)
    window.addEventListener('keydown', (e) => {
      if (state.screen !== 'exam') return;
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

      if (e.key === 'ArrowLeft') {
        if (state.currentIndex > 0) renderQuestion(state.currentIndex - 1);
      } else if (e.key === 'ArrowRight') {
        if (state.currentIndex < state.activeQuestions.length - 1) {
          renderQuestion(state.currentIndex + 1);
        }
      } else if (['1', '2', '3', '4'].includes(e.key)) {
        const opt = parseInt(e.key, 10) - 1;
        selectOption(state.currentIndex, opt);
      }
    });
  }

  // Modal Dialog Helper
  function showModal(title, desc, onConfirm) {
    if (!el.confirmModal) return;
    el.modalTitle.textContent = title;
    el.modalDesc.textContent = desc;
    el.confirmModal.classList.add('active');

    const handleConfirm = () => {
      el.confirmModal.classList.remove('active');
      el.modalConfirmBtn.removeEventListener('click', handleConfirm);
      onConfirm();
    };

    const handleCancel = () => {
      el.confirmModal.classList.remove('active');
      el.modalConfirmBtn.removeEventListener('click', handleConfirm);
    };

    el.modalConfirmBtn.onclick = handleConfirm;
    el.modalCancelBtn.onclick = handleCancel;
  }

  function promptSubmitExam() {
    const total = state.activeQuestions.length;
    const answered = Object.keys(state.userAnswers).length;
    const unanswered = total - answered;

    let desc = `คุณทำข้อสอบเสร็จแล้ว ${answered} จาก ${total} ข้อ`;
    if (unanswered > 0) {
      desc += ` (ยังมีข้อที่ยังไม่ได้ทำอีก ${unanswered} ข้อ)`;
    }
    desc += ' คุณต้องการส่งคำตอบและตรวจผลคะแนนทันทีหรือไม่?';

    showModal('ยืนยันการส่งข้อสอบ', desc, () => {
      submitExam();
    });
  }

  // Run on load
  document.addEventListener('DOMContentLoaded', init);

})();
