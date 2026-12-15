(() => {
  const S = window.AppShared;
  const dialog = S.initAppDialog();
  const {
    OPTION_KEYS,
    SELECTED_BANK_SET_KEY,
    sanitizeText,
    formatAnswerWithOption,
    cloneQuestions,
    questionImageHtml,
    readQuestionFile,
    formatDate,
    loadLocalBankCache,
    saveLocalBankCache,
  } = S;

  const SESSION_STORAGE_KEY = "examSessionState";
  const BANK_API_ENDPOINT = "/api/bank";
  const MAX_EXAM_VIOLATIONS = 3;

  // DOM References
  const examTitleInput = document.getElementById("examTitle");
  const durationInput = document.getElementById("duration");
  const shuffleQuestionsInput = document.getElementById("shuffleQuestions");
  const shuffleOptionsInput = document.getElementById("shuffleOptions");
  const questionFileInput = document.getElementById("questionFile");
  const clearQuestionsBtn = document.getElementById("clearQuestionsBtn");
  const startStudyBtn = document.getElementById("startStudyBtn");
  const startExamBtn = document.getElementById("startExamBtn");
  const backToSetupBtn = document.getElementById("backToSetupBtn");
  const retryWrongStudyBtn = document.getElementById("retryWrongStudyBtn");
  const restartStudyBtn = document.getElementById("restartStudyBtn");
  const switchToExamBtn = document.getElementById("switchToExamBtn");
  const endExamBtn = document.getElementById("endExamBtn");
  const submitExamBtn = document.getElementById("submitExamBtn");
  const questionCountLabel = document.getElementById("questionCount");
  const selectedSetLabel = document.getElementById("selectedSetLabel");
  const selectedSetMeta = document.getElementById("selectedSetMeta");
  const dashboardBankGrid = document.getElementById("dashboardBankGrid");
  const dashboardBankSearch = document.getElementById("dashboardBankSearch");
  const refreshDashboardBankBtn = document.getElementById("refreshDashboardBankBtn");
  const workspaceSyncBadge = document.getElementById("workspaceSyncBadge");
  const examPanel = document.getElementById("examPanel");
  const setupPanel = document.getElementById("setupPanel");
  const resultPanel = document.getElementById("resultPanel");
  const examNameLabel = document.getElementById("examName");
  const examSubtitleLabel = document.getElementById("examSubtitle");
  const sessionModeBadge = document.getElementById("sessionModeBadge");
  const sessionIconTile = document.getElementById("sessionIconTile");
  const timerCard = document.getElementById("timerCard");
  const timerLabel = document.getElementById("timer");
  const studyStatsCard = document.getElementById("studyStatsCard");
  const studyCorrectStat = document.getElementById("studyCorrectStat");
  const studyWrongStat = document.getElementById("studyWrongStat");
  const studyAccuracyStat = document.getElementById("studyAccuracyStat");
  const studyMiniSummary = document.getElementById("studyMiniSummary");
  const studyCorrectMini = document.getElementById("studyCorrectMini");
  const studyWrongMini = document.getElementById("studyWrongMini");
  const progressCardTitle = document.getElementById("progressCardTitle");
  const examPaletteLegend = document.getElementById("examPaletteLegend");
  const studyPaletteLegend = document.getElementById("studyPaletteLegend");
  const resultHeading = document.getElementById("resultHeading");
  const resultSubheading = document.getElementById("resultSubheading");
  const resultIconTile = document.getElementById("resultIconTile");
  const resultAuditBox = document.getElementById("resultAuditBox");
  const questionsContainer = document.getElementById("questionsContainer");
  const resultSummary = document.getElementById("resultSummary");
  const resultDetails = document.getElementById("resultDetails");
  const currentQuestionNumber = document.getElementById("currentQuestionNumber");
  const totalQuestions = document.getElementById("totalQuestions");
  const questionStatusText = document.getElementById("questionStatusText");
  const answeredCount = document.getElementById("answeredCount");
  const totalCount = document.getElementById("totalCount");
  const reviewCount = document.getElementById("reviewCount");
  const questionPalette = document.getElementById("questionPalette");
  const uploadPlaceholder = document.getElementById("uploadPlaceholder");
  const uploadMessage = document.getElementById("uploadMessage");
  const prevQuestionBtn = document.getElementById("prevQuestionBtn");
  const nextQuestionBtn = document.getElementById("nextQuestionBtn");
  const toggleReviewBtn = document.getElementById("toggleReviewBtn");

  // Lockdown DOM
  const lockdownBar = document.getElementById("lockdownBar");
  const violationCounterBadge = document.getElementById("violationCounterBadge");
  const lockdownConsentModal = document.getElementById("lockdownConsentModal");
  const cancelLockdownStartBtn = document.getElementById("cancelLockdownStartBtn");
  const confirmLockdownStartBtn = document.getElementById("confirmLockdownStartBtn");
  const examLockOverlay = document.getElementById("examLockOverlay");
  const lockOverlayReason = document.getElementById("lockOverlayReason");
  const lockOverlayCount = document.getElementById("lockOverlayCount");
  const resumeFullscreenBtn = document.getElementById("resumeFullscreenBtn");
  const lockdownToast = document.getElementById("lockdownToast");

  // State
  let questionBank = [];
  let questionList = [];
  let fullQuestionBackup = null;
  let isRetrySubsetMode = false;
  let answers = [];
  let markedForReview = [];
  let studyChecked = [];
  let studyEssayVerdict = [];
  let essayGrades = [];
  let currentQuestionIndex = 0;
  let timer = null;
  let secondsLeft = 0;
  let activeQuestionSetId = null;
  let loadedSourceName = null;
  let examDeadline = null;
  let activePanel = "setup";
  let sessionMode = "exam"; // "exam" | "study"
  let sessionSaveWarned = false;

  // Lockdown State
  let lockdownActive = false;
  let examViolations = [];
  let examForcedByViolation = false;
  let lastViolationAt = 0;
  let lockdownGraceUntil = 0;
  let toastTimer = null;
  let devtoolsCheckInterval = null;

  function isStudyMode() {
    return sessionMode === "study";
  }

  function showUploadMessage(message, type = "success") {
    uploadMessage.textContent = message;
    uploadMessage.classList.remove("hidden", "success", "error");
    uploadMessage.classList.add(type);
  }

  function clearUploadMessage() {
    uploadMessage.textContent = "";
    uploadMessage.className = "upload-message hidden";
  }

  function showLockdownToast(message) {
    lockdownToast.textContent = message;
    lockdownToast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      lockdownToast.classList.add("hidden");
    }, 2400);
  }

  /* ==================== BANK SOAL LOADING (READ-ONLY) ==================== */

  function updateWorkspaceBadge(mode, text) {
    workspaceSyncBadge.classList.toggle("is-cloud", mode === "cloud");
    const span = workspaceSyncBadge.querySelector("span");
    if (span) span.textContent = text;
  }

  function updateSelectedSummary() {
    questionCountLabel.textContent = questionList.length;
    document.getElementById("reviewStep").classList.toggle("ready", questionList.length > 0);
    if (questionList.length) {
      selectedSetLabel.textContent = loadedSourceName || "Paket soal aktif";
      const essayCount = questionList.filter((q) => q.type === "essay").length;
      const mcCount = questionList.length - essayCount;
      selectedSetMeta.innerHTML = `${mcCount} pilihan ganda${essayCount ? ` &bull; ${essayCount} esai` : ""}. Siap untuk <strong>Mode Belajar</strong> atau <strong>Simulasi Ujian</strong>.`;
    } else {
      selectedSetLabel.textContent = "Belum ada paket soal dipilih";
      selectedSetMeta.innerHTML = "Pilih salah satu paket soal di atas untuk mulai <strong>Mode Belajar</strong> atau <strong>Simulasi Ujian</strong>.";
    }
  }

  function renderDashboardBankGrid() {
    const query = dashboardBankSearch.value.trim().toLowerCase();
    const filtered = questionBank.filter((item) => !query || item.name.toLowerCase().includes(query));
    dashboardBankGrid.innerHTML = "";

    if (!questionBank.length) {
      dashboardBankGrid.innerHTML = `
        <div class="dashboard-bank-empty">
          <strong>Belum ada paket soal di Bank Soal.</strong>
          <p>Buka <a href="bank-soal.html">halaman Bank Soal</a> untuk mengusulkan paket baru, atau gunakan upload file sementara di bawah.</p>
        </div>
      `;
      return;
    }

    if (!filtered.length) {
      dashboardBankGrid.innerHTML = `<div class="dashboard-bank-empty"><p>Tidak ada paket soal yang cocok dengan "<strong>${sanitizeText(query)}</strong>".</p></div>`;
      return;
    }

    filtered.forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dashboard-bank-card";
      btn.setAttribute("role", "option");
      const isSelected = item.id === activeQuestionSetId;
      btn.setAttribute("aria-selected", String(isSelected));
      if (isSelected) btn.classList.add("is-selected");
      btn.innerHTML = `
        <div class="dbc-top">
          <strong>${sanitizeText(item.name)}</strong>
          <span class="dbc-count">${item.questions.length} soal</span>
        </div>
        <small>Diperbarui ${formatDate(item.updatedAt)}</small>
      `;
      btn.addEventListener("click", () => selectBankSet(item.id));
      dashboardBankGrid.appendChild(btn);
    });
  }

  function selectBankSet(id, { silent = false } = {}) {
    const found = questionBank.find((item) => item.id === id);
    if (!found) return false;
    try {
      fullQuestionBackup = null;
      isRetrySubsetMode = false;
      questionList = cloneQuestions(found.questions);
      activeQuestionSetId = found.id;
      loadedSourceName = found.name;
      localStorage.setItem(SELECTED_BANK_SET_KEY, found.id);
      uploadPlaceholder.textContent = "Tidak ada file sementara dipilih";
      resetQuestionState();
      updateSelectedSummary();
      renderDashboardBankGrid();
      saveSession();
      if (!silent) {
        showUploadMessage(`Paket "${found.name}" (${found.questions.length} soal) siap dikerjakan.`, "success");
      }
      return true;
    } catch (error) {
      if (!silent) showUploadMessage(`Paket soal rusak: ${error.message}`, "error");
      return false;
    }
  }

  async function fetchCloudBank({ silent = true } = {}) {
    refreshDashboardBankBtn.disabled = true;
    try {
      const response = await fetch(BANK_API_ENDPOINT, { cache: "no-store" });
      let data = null;
      try { data = await response.json(); } catch (_) {}

      if (response.ok && data && data.configured && Array.isArray(data.items)) {
        questionBank = data.items.filter((item) => item && item.id && item.name && Array.isArray(item.questions));
        saveLocalBankCache(questionBank);
        updateWorkspaceBadge("cloud", `Cloud Bank Soal (${questionBank.length} paket)`);

        // Apply pending selection from bank-soal.html if user just clicked "Gunakan Soal Ini"
        const preselected = localStorage.getItem(SELECTED_BANK_SET_KEY);
        if (activePanel === "setup" && preselected && questionBank.some((b) => b.id === preselected)) {
          if (activeQuestionSetId !== preselected || !questionList.length) {
            selectBankSet(preselected, { silent: true });
          }
        } else if (activePanel === "setup" && !questionList.length && questionBank.length === 1) {
          selectBankSet(questionBank[0].id, { silent: true });
        }

        renderDashboardBankGrid();
        if (!silent) showUploadMessage(`Bank Soal berhasil dimuat ulang (${questionBank.length} paket).`, "success");
        return;
      }

      if (response.status === 503 || response.status === 404) {
        updateWorkspaceBadge("local", "Mode Lokal");
      } else {
        updateWorkspaceBadge("local", "Gagal memuat Cloud");
        if (!silent) showUploadMessage(data?.error || "Gagal memuat Bank Soal dari server.", "error");
      }
    } catch (_) {
      updateWorkspaceBadge("local", questionBank.length ? "Cache Offline" : "Mode Lokal");
      if (!silent) showUploadMessage("Tidak dapat terhubung ke server. Menampilkan cache lokal.", "error");
    } finally {
      refreshDashboardBankBtn.disabled = false;
      renderDashboardBankGrid();
    }
  }

  /* ==================== SHUFFLE & SESSION STATE ==================== */

  function resetQuestionState() {
    answers = [];
    markedForReview = [];
    studyChecked = [];
    studyEssayVerdict = [];
    essayGrades = [];
    currentQuestionIndex = 0;
    questionsContainer.innerHTML = "";
    questionPalette.innerHTML = "";
    currentQuestionNumber.textContent = "0";
    totalQuestions.textContent = "0";
    totalCount.textContent = "0";
    answeredCount.textContent = "0";
    reviewCount.textContent = "0";
    questionStatusText.textContent = "Belum dijawab";
  }

  function restoreFullQuestionBackupIfNeeded() {
    if (Array.isArray(fullQuestionBackup) && fullQuestionBackup.length) {
      questionList = cloneQuestions(fullQuestionBackup);
      fullQuestionBackup = null;
      updateSelectedSummary();
    }
    isRetrySubsetMode = false;
  }

  function shuffleArray(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function shuffleQuestionOptions(item) {
    if (item.type === "essay" || !Array.isArray(item.options) || item.options.length < 2) {
      return item;
    }
    const correctIdx = OPTION_KEYS.indexOf(item.answer);
    const paired = item.options.map((text, index) => ({ text, isCorrect: index === correctIdx }));
    const shuffled = shuffleArray(paired);
    const newCorrectIdx = shuffled.findIndex((entry) => entry.isCorrect);
    return {
      ...item,
      options: shuffled.map((entry) => entry.text),
      answer: OPTION_KEYS[newCorrectIdx >= 0 ? newCorrectIdx : 0],
    };
  }

  function prepareSessionQuestions(sourceQuestions) {
    let list = cloneQuestions(sourceQuestions);
    if (shuffleQuestionsInput.checked) list = shuffleArray(list);
    if (shuffleOptionsInput.checked) list = list.map(shuffleQuestionOptions);
    return list;
  }

  function saveSession() {
    const state = {
      version: 3,
      panel: activePanel,
      mode: sessionMode,
      examTitle: examTitleInput.value,
      duration: durationInput.value,
      shuffleQuestions: shuffleQuestionsInput.checked,
      shuffleOptions: shuffleOptionsInput.checked,
      isRetrySubsetMode,
      examName: examNameLabel.textContent,
      deadline: examDeadline,
      secondsLeft,
      activeQuestionSetId,
      sourceName: loadedSourceName,
      inlineQuestions: activeQuestionSetId && !fullQuestionBackup ? null : questionList,
      fullQuestionBackup,
      answers,
      markedForReview,
      studyChecked,
      studyEssayVerdict,
      currentQuestionIndex,
      essayGrades,
      examViolations,
      examForcedByViolation,
    };
    try {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      if (!sessionSaveWarned) {
        sessionSaveWarned = true;
        dialog.showAlertDialog({
          title: "Progres Tidak Tersimpan",
          message: "Penyimpanan browser penuh sehingga progres tidak dapat disimpan otomatis.",
          tone: "warning",
        });
      }
    }
  }

  function loadSession() {
    let stored = null;
    try { stored = JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY) || "null"); } catch (_) { return; }
    if (!stored || ![1, 2, 3].includes(stored.version)) return;

    sessionMode = stored.mode === "study" ? "study" : "exam";
    examTitleInput.value = typeof stored.examTitle === "string" ? stored.examTitle : "";
    if (stored.duration != null && stored.duration !== "") durationInput.value = stored.duration;
    shuffleQuestionsInput.checked = Boolean(stored.shuffleQuestions);
    shuffleOptionsInput.checked = Boolean(stored.shuffleOptions);
    isRetrySubsetMode = Boolean(stored.isRetrySubsetMode);
    examViolations = Array.isArray(stored.examViolations) ? stored.examViolations : [];
    examForcedByViolation = Boolean(stored.examForcedByViolation);

    let restored = [];
    if (Array.isArray(stored.fullQuestionBackup) && stored.fullQuestionBackup.length) {
      try { fullQuestionBackup = cloneQuestions(stored.fullQuestionBackup); } catch (_) { fullQuestionBackup = null; }
    }

    if (stored.activeQuestionSetId && !fullQuestionBackup) {
      const set = questionBank.find((item) => item.id === stored.activeQuestionSetId);
      if (set) {
        try {
          restored = cloneQuestions(set.questions);
          loadedSourceName = set.name;
        } catch (_) { restored = []; }
      }
    }
    if (!restored.length && Array.isArray(stored.inlineQuestions)) {
      try { restored = cloneQuestions(stored.inlineQuestions); } catch (_) { restored = []; }
      if (restored.length) loadedSourceName = stored.sourceName || "File soal sementara";
    }

    questionList = restored;
    activeQuestionSetId =
      stored.activeQuestionSetId && questionBank.some((item) => item.id === stored.activeQuestionSetId)
        ? stored.activeQuestionSetId
        : null;

    answers = Array.isArray(stored.answers)
      ? stored.answers.slice(0, questionList.length).map((v) => (v == null ? null : String(v)))
      : [];
    while (answers.length < questionList.length) answers.push(null);

    markedForReview = Array.isArray(stored.markedForReview)
      ? stored.markedForReview.slice(0, questionList.length).map(Boolean)
      : [];
    while (markedForReview.length < questionList.length) markedForReview.push(false);

    studyChecked = Array.isArray(stored.studyChecked)
      ? stored.studyChecked.slice(0, questionList.length).map(Boolean)
      : [];
    while (studyChecked.length < questionList.length) studyChecked.push(false);

    studyEssayVerdict = Array.isArray(stored.studyEssayVerdict)
      ? stored.studyEssayVerdict.slice(0, questionList.length).map((v) => (["correct", "partial", "wrong"].includes(v) ? v : null))
      : [];
    while (studyEssayVerdict.length < questionList.length) studyEssayVerdict.push(null);

    currentQuestionIndex = Math.max(0, Math.min(Number(stored.currentQuestionIndex) || 0, Math.max(questionList.length - 1, 0)));
    essayGrades = Array.isArray(stored.essayGrades)
      ? stored.essayGrades.slice(0, questionList.length).map((v) => (typeof v === "number" && v >= 0 && v <= 100 ? v : null))
      : [];
    while (essayGrades.length < questionList.length) essayGrades.push(null);

    updateSelectedSummary();

    const panel = ["setup", "exam", "result"].includes(stored.panel) ? stored.panel : "setup";
    if (panel === "result" && questionList.length) {
      renderResultPanel();
      showPanel(resultPanel);
      return;
    }
    if (panel === "exam" && questionList.length) {
      examNameLabel.textContent = stored.examName || (isStudyMode() ? "Sesi Belajar" : "Simulasi Ujian");
      applySessionModeUI();
      renderCurrentQuestion();
      updateExamMeta();
      if (isStudyMode()) {
        showPanel(examPanel);
        return;
      }
      const remaining = stored.deadline
        ? Math.ceil((Number(stored.deadline) - Date.now()) / 1000)
        : Math.max(0, Math.ceil(Number(stored.secondsLeft) || 0));
      if (remaining > 0) {
        secondsLeft = remaining;
        showPanel(examPanel);
        startTimer();
        activateExamLockdown({ requireFullscreenNow: true });
        return;
      }
      essayGrades = questionList.map(() => null);
      renderResultPanel();
      showPanel(resultPanel);
      return;
    }
    restoreFullQuestionBackupIfNeeded();
    showPanel(setupPanel);
  }

  /* ==================== STRICT EXAM LOCKDOWN ENGINE ==================== */

  function isInFullscreen() {
    return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  }

  function requestAppFullscreen() {
    const el = document.documentElement;
    const req = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
    if (!req) return Promise.resolve(false);
    try {
      const p = req.call(el);
      return p && typeof p.then === "function" ? p.then(() => true).catch(() => false) : Promise.resolve(true);
    } catch (_) {
      return Promise.resolve(false);
    }
  }

  function exitAppFullscreen() {
    if (!isInFullscreen()) return;
    const exit = document.exitFullscreen || document.webkitExitFullscreen || document.msExitFullscreen;
    if (!exit) return;
    try {
      const p = exit.call(document);
      if (p && typeof p.catch === "function") p.catch(() => {});
    } catch (_) {}
  }

  function updateViolationUI() {
    const count = examViolations.length;
    violationCounterBadge.textContent = `Pelanggaran: ${count} / ${MAX_EXAM_VIOLATIONS}`;
    violationCounterBadge.classList.toggle("is-danger", count > 0);
  }

  function showLockShield(reason, { countViolation = true } = {}) {
    if (!lockdownActive) return;

    if (countViolation) {
      const now = Date.now();
      if (now < lockdownGraceUntil) return;
      if (now - lastViolationAt > 1400) {
        lastViolationAt = now;
        examViolations.push({
          reason,
          time: new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
        });
        saveSession();
      }
    }

    updateViolationUI();

    if (examViolations.length >= MAX_EXAM_VIOLATIONS) {
      examForcedByViolation = true;
      deactivateExamLockdown();
      submitExam();
      dialog.showAlertDialog({
        title: "Ujian Diakhiri Otomatis",
        message: `Anda mencapai batas maksimal ${MAX_EXAM_VIOLATIONS} pelanggaran pengawasan ujian. Jawaban terakhir Anda telah dikunci dan dikirim.`,
        confirmText: "Lihat Hasil",
        tone: "danger",
      });
      return;
    }

    document.body.classList.add("exam-shielded");
    lockOverlayReason.textContent = reason;
    lockOverlayCount.textContent = `Pelanggaran ${examViolations.length} dari ${MAX_EXAM_VIOLATIONS}`;
    examLockOverlay.classList.remove("hidden");
  }

  function hideLockShield() {
    document.body.classList.remove("exam-shielded");
    examLockOverlay.classList.add("hidden");
  }

  function onLockdownContextMenu(event) {
    if (!lockdownActive) return;
    event.preventDefault();
    showLockdownToast("Klik kanan diblokir selama Simulasi Ujian.");
  }

  function onLockdownClipboard(event) {
    if (!lockdownActive) return;
    event.preventDefault();
    showLockdownToast("Menyalin, memotong, dan menempel diblokir selama Simulasi Ujian.");
  }

  function onLockdownSelectStart(event) {
    if (!lockdownActive) return;
    if (event.target && event.target.id === "essayAnswer") return;
    event.preventDefault();
  }

  function onLockdownDragStart(event) {
    if (!lockdownActive) return;
    event.preventDefault();
  }

  function onLockdownKeyDown(event) {
    if (!lockdownActive) return;
    const key = event.key.toLowerCase();
    const ctrlOrMeta = event.ctrlKey || event.metaKey;

    // PrintScreen detection
    if (event.key === "PrintScreen") {
      event.preventDefault();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText("").catch(() => {});
      }
      showLockShield("Percobaan tangkapan layar (PrintScreen) terdeteksi.");
      return;
    }

    // DevTools / Function keys
    if (event.key === "F12" || (ctrlOrMeta && event.shiftKey && ["i", "j", "c", "k", "s"].includes(key))) {
      event.preventDefault();
      showLockdownToast("Shortcut inspeksi / tangkapan layar diblokir.");
      return;
    }

    // Browser search, copy, paste, print, save, source, new tab/window
    if (ctrlOrMeta && ["c", "x", "v", "a", "p", "s", "u", "f", "g", "h", "j", "k", "l", "n", "t", "w"].includes(key)) {
      event.preventDefault();
      showLockdownToast("Shortcut keyboard diblokir selama Simulasi Ujian.");
    }
  }

  function onLockdownVisibilityChange() {
    if (!lockdownActive) return;
    if (document.hidden) {
      showLockShield("Terdeteksi berpindah tab atau meminimalkan jendela ujian (dilarang membuka Google/AI).");
    }
  }

  function onLockdownWindowBlur() {
    if (!lockdownActive) return;
    if (dialog.isOpen()) return;
    showLockShield("Jendela ujian kehilangan fokus (terdeteksi membuka aplikasi/jendela lain).");
  }

  function onLockdownFullscreenChange() {
    if (!lockdownActive) return;
    if (!isInFullscreen()) {
      showLockShield("Anda keluar dari mode Layar Penuh (Fullscreen wajib selama ujian).");
    } else {
      hideLockShield();
    }
  }

  function activateExamLockdown({ requireFullscreenNow = false } = {}) {
    if (isStudyMode()) return;
    lockdownActive = true;
    lockdownGraceUntil = Date.now() + 900;
    document.body.classList.add("exam-lockdown");
    lockdownBar.classList.remove("hidden");
    updateViolationUI();

    document.addEventListener("contextmenu", onLockdownContextMenu, true);
    document.addEventListener("copy", onLockdownClipboard, true);
    document.addEventListener("cut", onLockdownClipboard, true);
    document.addEventListener("paste", onLockdownClipboard, true);
    document.addEventListener("selectstart", onLockdownSelectStart, true);
    document.addEventListener("dragstart", onLockdownDragStart, true);
    document.addEventListener("keydown", onLockdownKeyDown, true);
    document.addEventListener("visibilitychange", onLockdownVisibilityChange);
    window.addEventListener("blur", onLockdownWindowBlur);
    document.addEventListener("fullscreenchange", onLockdownFullscreenChange);
    document.addEventListener("webkitfullscreenchange", onLockdownFullscreenChange);

    clearInterval(devtoolsCheckInterval);
    devtoolsCheckInterval = setInterval(() => {
      if (!lockdownActive || !isInFullscreen()) return;
      const widthGap = window.outerWidth - window.innerWidth;
      const heightGap = window.outerHeight - window.innerHeight;
      if (widthGap > 210 || heightGap > 230) {
        showLockShield("Terdeteksi jendela inspeksi (DevTools) terbuka saat ujian.");
      }
    }, 2000);

    if (requireFullscreenNow && !isInFullscreen()) {
      showLockShield("Sesi ujian dipulihkan. Masuk kembali ke Layar Penuh untuk melanjutkan.", { countViolation: false });
    }
  }

  function deactivateExamLockdown() {
    lockdownActive = false;
    document.body.classList.remove("exam-lockdown", "exam-shielded");
    lockdownBar.classList.add("hidden");
    examLockOverlay.classList.add("hidden");
    clearInterval(devtoolsCheckInterval);
    devtoolsCheckInterval = null;

    document.removeEventListener("contextmenu", onLockdownContextMenu, true);
    document.removeEventListener("copy", onLockdownClipboard, true);
    document.removeEventListener("cut", onLockdownClipboard, true);
    document.removeEventListener("paste", onLockdownClipboard, true);
    document.removeEventListener("selectstart", onLockdownSelectStart, true);
    document.removeEventListener("dragstart", onLockdownDragStart, true);
    document.removeEventListener("keydown", onLockdownKeyDown, true);
    document.removeEventListener("visibilitychange", onLockdownVisibilityChange);
    window.removeEventListener("blur", onLockdownWindowBlur);
    document.removeEventListener("fullscreenchange", onLockdownFullscreenChange);
    document.removeEventListener("webkitfullscreenchange", onLockdownFullscreenChange);

    exitAppFullscreen();
  }

  /* ==================== MODE UI & PANELS ==================== */

  function applySessionModeUI() {
    const study = isStudyMode();
    document.body.classList.toggle("study-mode", study && activePanel === "exam");

    const shuffleTags = [];
    if (shuffleQuestionsInput.checked) shuffleTags.push("Soal Acak");
    if (shuffleOptionsInput.checked) shuffleTags.push("Jawaban Acak");
    const shuffleSuffix = shuffleTags.length ? ` • ${shuffleTags.join(" & ")}` : "";

    sessionModeBadge.classList.toggle("hidden", !study && !shuffleTags.length);
    sessionModeBadge.textContent = study
      ? `${isRetrySubsetMode ? "Mode Belajar • Perbaikan Soal Salah" : "Mode Belajar • Koreksi Langsung"}${shuffleSuffix}`
      : shuffleTags.join(" & ");
    examSubtitleLabel.textContent = study
      ? "Jawaban langsung dikoreksi begitu kamu memilih. Fokus pahami konsepnya!"
      : "Mode Simulasi Ujian Ketat — dilarang keluar layar penuh atau membuka tab lain.";

    sessionIconTile.classList.toggle("study-tile", study);
    sessionIconTile.innerHTML = `<i data-icon="${study ? "spark" : "shield"}"></i>`;
    window.renderIcons(sessionIconTile);

    timerCard.classList.toggle("hidden", study);
    studyStatsCard.classList.toggle("hidden", !study);
    studyMiniSummary.classList.toggle("hidden", !study);
    examPaletteLegend.classList.toggle("hidden", study);
    studyPaletteLegend.classList.toggle("hidden", !study);
    progressCardTitle.textContent = study ? "Progres belajar" : "Progres pengerjaan";

    endExamBtn.innerHTML = `<i data-icon="exit"></i>${study ? "Keluar Belajar" : "Akhiri Ujian"}`;
    window.renderIcons(endExamBtn);

    submitExamBtn.className = `${study ? "study-btn" : "primary"} submit-button`;
    submitExamBtn.innerHTML = `<i data-icon="${study ? "award" : "send"}"></i>${study ? "Selesai & Lihat Ringkasan Belajar" : "Selesai dan Kirim"}`;
    window.renderIcons(submitExamBtn);
  }

  function showPanel(panel) {
    setupPanel.classList.add("hidden");
    examPanel.classList.add("hidden");
    resultPanel.classList.add("hidden");
    document.body.classList.toggle("exam-mode", panel === examPanel);
    document.getElementById("setupLayout").classList.toggle("hidden", panel !== setupPanel);
    panel.classList.remove("hidden");
    activePanel = panel === setupPanel ? "setup" : panel === examPanel ? "exam" : "result";
    document.body.classList.toggle("study-mode", activePanel === "exam" && isStudyMode());
    saveSession();
  }

  function returnToSetup() {
    stopTimer();
    deactivateExamLockdown();
    restoreFullQuestionBackupIfNeeded();
    showPanel(setupPanel);
  }

  /* ==================== STUDY MODE INSTANT CORRECTION ==================== */

  function getStudyOutcome(index) {
    const item = questionList[index];
    if (!item || !studyChecked[index]) return null;
    if (item.type === "essay") return studyEssayVerdict[index] || null;
    return answers[index] === item.answer ? "correct" : "wrong";
  }

  function computeStudyStats() {
    let correct = 0;
    let partial = 0;
    let wrong = 0;
    let checkedCount = 0;
    questionList.forEach((_, i) => {
      if (studyChecked[i]) checkedCount++;
      const outcome = getStudyOutcome(i);
      if (outcome === "correct") correct++;
      else if (outcome === "partial") partial++;
      else if (outcome === "wrong") wrong++;
    });
    const evaluated = correct + partial + wrong;
    const accuracy = evaluated ? Math.round(((correct + partial * 0.5) / evaluated) * 100) : 0;
    return { correct, partial, wrong, evaluated, checkedCount, accuracy };
  }

  function resetSingleStudyQuestion(index) {
    answers[index] = null;
    studyChecked[index] = false;
    studyEssayVerdict[index] = null;
    essayGrades[index] = null;
    renderCurrentQuestion();
    updateExamMeta();
    saveSession();
  }

  function setEssaySelfVerdict(index, verdict) {
    studyEssayVerdict[index] = verdict;
    essayGrades[index] = verdict === "correct" ? 100 : verdict === "partial" ? 50 : 0;
    renderCurrentQuestion();
    updateExamMeta();
    saveSession();
  }

  function buildStudyFeedbackHtml(item, index) {
    if (!isStudyMode() || !studyChecked[index]) return "";
    const explanationHtml = item.explanation
      ? `<div class="feedback-explanation"><strong>Pembahasan</strong><div class="preserve-lines">${sanitizeText(item.explanation)}</div></div>`
      : "";

    if (item.type === "essay") {
      const verdict = studyEssayVerdict[index];
      const toneClass = verdict === "correct" ? "is-correct" : verdict === "wrong" ? "is-wrong" : verdict === "partial" ? "is-partial" : "";
      const titleText =
        verdict === "correct"
          ? "Ditandai: Benar / Sudah Paham"
          : verdict === "partial"
            ? "Ditandai: Sebagian Benar (50%)"
            : verdict === "wrong"
              ? "Ditandai: Perlu Dipelajari Lagi"
              : "Bandingkan jawabanmu dengan kunci acuan";
      const iconChar = verdict === "correct" ? "✓" : verdict === "wrong" ? "✗" : verdict === "partial" ? "~" : "i";
      return `
        <div class="instant-feedback ${toneClass}" role="status" aria-live="polite">
          <div class="feedback-header">
            <div class="feedback-title"><span class="feedback-icon" aria-hidden="true">${iconChar}</span><span>${titleText}</span></div>
            <button type="button" class="secondary small-button" id="retryCurrentQuestionBtn"><i data-icon="refresh"></i>Ulangi Soal</button>
          </div>
          <div class="feedback-key-answer"><strong>Jawaban acuan:</strong><div class="preserve-lines">${sanitizeText(item.answer || "Tidak disediakan pada paket soal.")}</div></div>
          ${explanationHtml}
          <div class="essay-self-check">
            <span>Nilai pemahamanmu untuk soal esai ini:</span>
            <div class="self-check-buttons">
              <button type="button" class="self-check-btn ${verdict === "correct" ? "active-correct" : ""}" data-verdict="correct">✓ Benar / Paham</button>
              <button type="button" class="self-check-btn ${verdict === "partial" ? "active-partial" : ""}" data-verdict="partial">~ Sebagian (50%)</button>
              <button type="button" class="self-check-btn ${verdict === "wrong" ? "active-wrong" : ""}" data-verdict="wrong">✗ Perlu Dipelajari</button>
            </div>
          </div>
        </div>
      `;
    }

    const selected = answers[index];
    const isCorrect = selected === item.answer;
    return `
      <div class="instant-feedback ${isCorrect ? "is-correct" : "is-wrong"}" role="status" aria-live="polite">
        <div class="feedback-header">
          <div class="feedback-title">
            <span class="feedback-icon" aria-hidden="true">${isCorrect ? "✓" : "✗"}</span>
            <span>${isCorrect ? "Benar! Jawaban kamu tepat." : "Belum tepat. Yuk pelajari jawabannya!"}</span>
          </div>
          <button type="button" class="secondary small-button" id="retryCurrentQuestionBtn"><i data-icon="refresh"></i>Coba Ulang</button>
        </div>
        ${
          isCorrect
            ? `<div class="feedback-body">Pilihan kamu <strong>${formatAnswerWithOption(selected, item.options)}</strong> sesuai dengan kunci jawaban.</div>`
            : `<div class="feedback-body">Pilihan kamu: <strong class="wrong">${formatAnswerWithOption(selected, item.options)}</strong></div>
               <div class="feedback-key-answer"><strong>Jawaban yang benar:</strong> ${formatAnswerWithOption(item.answer, item.options)}</div>`
        }
        ${explanationHtml}
      </div>
    `;
  }

  function renderCurrentQuestion() {
    questionsContainer.innerHTML = "";
    const item = questionList[currentQuestionIndex];
    if (!item) return;

    const answer = answers[currentQuestionIndex];
    const study = isStudyMode();
    const checked = study && Boolean(studyChecked[currentQuestionIndex]);

    const card = document.createElement("div");
    card.className = "question-card";

    let answerMarkup = "";
    if (item.type === "essay") {
      answerMarkup = `
        <label for="essayAnswer">Jawaban esai</label>
        <textarea id="essayAnswer" rows="7" placeholder="Tulis jawaban Anda di sini..." autocomplete="off" spellcheck="false"></textarea>
        ${
          study && !checked
            ? `<div class="essay-study-actions">
                 <button type="button" class="study-btn" id="checkEssayBtn"><i data-icon="check"></i>Periksa Jawaban</button>
                 <small>Klik untuk langsung melihat jawaban acuan &amp; pembahasan.</small>
               </div>`
            : ""
        }
      `;
    } else {
      answerMarkup = item.options
        .map((option, optionIndex) => {
          const key = String.fromCharCode(65 + optionIndex);
          const isSelected = answer === key;
          let extraClasses = "";
          let tagHtml = "";
          if (checked) {
            extraClasses = " is-locked";
            if (isSelected && key === item.answer) {
              extraClasses += " is-correct";
              tagHtml = `<em class="option-feedback-tag tag-correct">✓ Benar</em>`;
            } else if (isSelected && key !== item.answer) {
              extraClasses += " is-wrong";
              tagHtml = `<em class="option-feedback-tag tag-wrong">✗ Pilihanmu</em>`;
            } else if (key === item.answer) {
              extraClasses += " is-correct-answer";
              tagHtml = `<em class="option-feedback-tag tag-correct">✓ Kunci Jawaban</em>`;
            }
          }
          return `
            <label class="answer-option${extraClasses}">
              <input type="radio" name="answer" value="${key}" ${isSelected ? "checked" : ""} ${checked ? "disabled" : ""} />
              <span><strong>${key}</strong><span>${sanitizeText(option)}</span></span>
              ${tagHtml}
            </label>`;
        })
        .join("");
    }

    card.innerHTML = `
      <h3>Soal ${currentQuestionIndex + 1}</h3>
      <p class="preserve-lines">${sanitizeText(item.question)}</p>
      ${questionImageHtml(item)}
      ${answerMarkup}
      ${buildStudyFeedbackHtml(item, currentQuestionIndex)}
    `;
    questionsContainer.appendChild(card);
    window.renderIcons(card);

    if (item.type === "essay") {
      const input = document.getElementById("essayAnswer");
      input.value = answer || "";
      input.addEventListener("input", () => {
        answers[currentQuestionIndex] = input.value;
        updateExamMeta();
        saveSession();
      });
      const checkBtn = document.getElementById("checkEssayBtn");
      if (checkBtn) {
        checkBtn.addEventListener("click", () => {
          studyChecked[currentQuestionIndex] = true;
          renderCurrentQuestion();
          updateExamMeta();
          saveSession();
        });
      }
      card.querySelectorAll("[data-verdict]").forEach((btn) => {
        btn.addEventListener("click", () => setEssaySelfVerdict(currentQuestionIndex, btn.dataset.verdict));
      });
    } else {
      questionsContainer.querySelectorAll("input[name='answer']").forEach((input) => {
        input.addEventListener("change", () => {
          answers[currentQuestionIndex] = input.value;
          if (isStudyMode()) {
            studyChecked[currentQuestionIndex] = true;
            renderCurrentQuestion();
          }
          updateExamMeta();
          saveSession();
        });
      });
    }

    const retryBtn = document.getElementById("retryCurrentQuestionBtn");
    if (retryBtn) {
      retryBtn.addEventListener("click", () => resetSingleStudyQuestion(currentQuestionIndex));
    }
  }

  function updateExamMeta() {
    currentQuestionNumber.textContent = currentQuestionIndex + 1;
    totalQuestions.textContent = questionList.length;
    totalCount.textContent = questionList.length;

    const study = isStudyMode();
    const answeredTotal = study
      ? questionList.filter((item, idx) => (item.type === "essay" ? studyChecked[idx] || Boolean(answers[idx]?.trim()) : Boolean(answers[idx]?.trim()))).length
      : answers.filter((value) => value && value.trim()).length;

    answeredCount.textContent = answeredTotal;
    reviewCount.textContent = markedForReview.filter(Boolean).length;

    const percent = questionList.length ? Math.round((answeredTotal / questionList.length) * 100) : 0;
    document.getElementById("examProgress").value = percent;
    document.getElementById("progressPercent").textContent = `${percent}%`;

    if (study) {
      const stats = computeStudyStats();
      studyCorrectStat.textContent = stats.correct;
      studyWrongStat.textContent = stats.wrong;
      studyAccuracyStat.textContent = `${stats.accuracy}%`;
      studyCorrectMini.textContent = `${stats.correct} benar`;
      studyWrongMini.textContent = `${stats.wrong} salah`;
    }

    updateQuestionStatus();
    prevQuestionBtn.disabled = currentQuestionIndex === 0;
    nextQuestionBtn.disabled = currentQuestionIndex === questionList.length - 1;
    updateQuestionPalette();
  }

  function updateQuestionStatus() {
    const answered = Boolean(answers[currentQuestionIndex]?.trim());
    const flagged = markedForReview[currentQuestionIndex];
    const study = isStudyMode();
    const outcome = study ? getStudyOutcome(currentQuestionIndex) : null;

    questionStatusText.classList.remove("is-answered", "is-review", "is-correct-status", "is-wrong-status");
    let status = answered ? "Terjawab" : "Belum dijawab";
    if (study && studyChecked[currentQuestionIndex]) {
      if (outcome === "correct") { status = "Benar"; questionStatusText.classList.add("is-correct-status"); }
      else if (outcome === "wrong") { status = "Salah"; questionStatusText.classList.add("is-wrong-status"); }
      else if (outcome === "partial") { status = "Sebagian benar"; questionStatusText.classList.add("is-answered"); }
      else { status = "Kunci dibuka"; questionStatusText.classList.add("is-answered"); }
    } else if (answered) {
      questionStatusText.classList.add("is-answered");
    }

    if (flagged) questionStatusText.classList.add("is-review");
    toggleReviewBtn.setAttribute("aria-pressed", String(Boolean(flagged)));
    questionStatusText.textContent = flagged ? `${status} - Ditandai untuk review` : status;
    toggleReviewBtn.textContent = flagged ? "Hapus Review" : "Tandai Review";
  }

  function updateQuestionPalette() {
    questionPalette.innerHTML = "";
    let activeButton = null;
    const study = isStudyMode();

    questionList.forEach((_, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "question-nav-button";
      if (study) {
        const outcome = getStudyOutcome(index);
        if (outcome === "correct") button.classList.add("study-correct");
        else if (outcome === "wrong") button.classList.add("study-wrong");
        else if (outcome === "partial") button.classList.add("study-partial");
        else if (markedForReview[index]) button.classList.add("review");
        else button.classList.add("study-empty");
      } else {
        if (answers[index]?.trim()) button.classList.add("answered");
        if (markedForReview[index]) button.classList.add("review");
      }
      if (index === currentQuestionIndex) {
        button.classList.add("active");
        activeButton = button;
      }
      button.textContent = index + 1;
      button.addEventListener("click", () => setCurrentQuestion(index));
      questionPalette.appendChild(button);
    });

    if (activeButton) activeButton.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  function setCurrentQuestion(index) {
    if (index < 0 || index >= questionList.length) return;
    currentQuestionIndex = index;
    renderCurrentQuestion();
    updateExamMeta();
    saveSession();
  }

  /* ==================== TIMER & START / SUBMIT ==================== */

  function formatTime(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  function startTimer() {
    stopTimer();
    timerLabel.textContent = formatTime(secondsLeft);
    timerCard.classList.toggle("urgent", secondsLeft > 0 && secondsLeft <= 60);
    examDeadline = Date.now() + secondsLeft * 1000;
    const deadline = examDeadline;
    timer = setInterval(() => {
      secondsLeft = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      timerLabel.textContent = formatTime(secondsLeft);
      timerCard.classList.toggle("urgent", secondsLeft > 0 && secondsLeft <= 60);
      if (secondsLeft <= 0) {
        stopTimer();
        submitExam();
      }
    }, 1000);
  }

  function stopTimer() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    timerCard.classList.remove("urgent");
  }

  function initializeSessionState() {
    answers = Array(questionList.length).fill(null);
    markedForReview = Array(questionList.length).fill(false);
    studyChecked = Array(questionList.length).fill(false);
    studyEssayVerdict = Array(questionList.length).fill(null);
    essayGrades = Array(questionList.length).fill(null);
    examViolations = [];
    examForcedByViolation = false;
    currentQuestionIndex = 0;
    updateSelectedSummary();
  }

  async function startStudyMode(customSubset = null) {
    if (!customSubset) restoreFullQuestionBackupIfNeeded();
    if (!customSubset && !questionList.length) {
      await dialog.showAlertDialog({
        title: "Paket Soal Belum Dipilih",
        message: "Pilih salah satu paket soal di Dashboard (atau upload file sementara) untuk memulai Mode Belajar.",
        confirmText: "Oke",
        tone: "warning",
      });
      return;
    }

    stopTimer();
    deactivateExamLockdown();
    examDeadline = null;
    secondsLeft = 0;
    sessionMode = "study";

    if (Array.isArray(customSubset) && customSubset.length) {
      if (!fullQuestionBackup) fullQuestionBackup = cloneQuestions(questionList);
      isRetrySubsetMode = true;
      questionList = prepareSessionQuestions(customSubset);
    } else if (shuffleQuestionsInput.checked || shuffleOptionsInput.checked) {
      fullQuestionBackup = cloneQuestions(questionList);
      isRetrySubsetMode = false;
      questionList = prepareSessionQuestions(questionList);
    }

    examNameLabel.textContent = examTitleInput.value.trim() || loadedSourceName || "Sesi Belajar";
    initializeSessionState();
    applySessionModeUI();
    renderCurrentQuestion();
    updateExamMeta();
    showPanel(examPanel);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function prepareExamStart() {
    restoreFullQuestionBackupIfNeeded();
    if (!questionList.length) {
      await dialog.showAlertDialog({
        title: "Paket Soal Belum Dipilih",
        message: "Pilih salah satu paket soal di Dashboard untuk memulai Simulasi Ujian.",
        confirmText: "Oke",
        tone: "warning",
      });
      return;
    }

    const duration = Number(durationInput.value);
    if (!Number.isFinite(duration) || duration <= 0) {
      await dialog.showAlertDialog({
        title: "Durasi Tidak Valid",
        message: "Masukkan durasi ujian dalam menit dengan nilai lebih dari 0.",
        confirmText: "Oke",
        tone: "warning",
      });
      return;
    }

    // Show pre-exam lockdown consent modal so user click triggers fullscreen synchronously
    lockdownConsentModal.classList.remove("hidden");
    confirmLockdownStartBtn.focus();
  }

  function launchLockedExamNow() {
    lockdownConsentModal.classList.add("hidden");
    // Trigger Fullscreen synchronously inside user click gesture!
    requestAppFullscreen();

    const duration = Number(durationInput.value) || 30;
    const title = examTitleInput.value.trim() || loadedSourceName || "Simulasi Ujian";

    if (shuffleQuestionsInput.checked || shuffleOptionsInput.checked) {
      fullQuestionBackup = cloneQuestions(questionList);
      questionList = prepareSessionQuestions(questionList);
    }

    sessionMode = "exam";
    examNameLabel.textContent = title;
    secondsLeft = duration * 60;
    initializeSessionState();
    applySessionModeUI();
    renderCurrentQuestion();
    updateExamMeta();
    showPanel(examPanel);
    startTimer();
    activateExamLockdown({ requireFullscreenNow: false });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function getWrongQuestionsForRetry() {
    return questionList.filter((item, index) => {
      if (item.type === "essay") {
        if (isStudyMode()) return studyEssayVerdict[index] === "wrong" || studyEssayVerdict[index] === "partial";
        return essayGrades[index] !== null && essayGrades[index] < 100;
      }
      return answers[index] !== item.answer;
    });
  }

  function updateResultSummary() {
    const study = isStudyMode();
    resultSummary.classList.toggle("study-summary", study);

    const mcItems = questionList.filter((item) => item.type !== "essay");
    const mcCorrect = questionList.reduce((n, item, i) => n + (item.type !== "essay" && answers[i] === item.answer ? 1 : 0), 0);
    const essays = questionList.map((item, i) => (item.type === "essay" ? i : -1)).filter((i) => i >= 0);

    if (study) {
      const stats = computeStudyStats();
      const unanswered = questionList.length - stats.checkedCount;
      const wrongList = getWrongQuestionsForRetry();
      resultSummary.innerHTML = `
        <span class="result-badge"><strong>Akurasi Belajar:</strong> ${stats.accuracy}%</span>
        <p>Pilihan ganda benar: <strong class="correct">${mcCorrect}</strong> dari ${mcItems.length}. ${
          essays.length ? `Esai terpantau: <strong>${essays.filter((i) => studyEssayVerdict[i]).length}</strong> dari ${essays.length}.` : ""
        }</p>
        <p>Ringkasan evaluasi: <strong class="correct">${stats.correct} benar</strong>${
          stats.partial ? `, <strong class="partial">${stats.partial} sebagian</strong>` : ""
        }, <strong class="wrong">${stats.wrong} salah</strong>${unanswered ? `, dan ${unanswered} belum diperiksa` : ""}.</p>
      `;
      retryWrongStudyBtn.classList.toggle("hidden", wrongList.length === 0);
      if (wrongList.length > 0) {
        retryWrongStudyBtn.innerHTML = `<i data-icon="refresh"></i>Latih Ulang Soal Salah (${wrongList.length})`;
        window.renderIcons(retryWrongStudyBtn);
      }
      restartStudyBtn.classList.remove("hidden");
      switchToExamBtn.classList.remove("hidden");
      return;
    }

    const pending = essays.filter((i) => essayGrades[i] === null).length;
    const points = mcCorrect + essays.reduce((n, i) => n + (essayGrades[i] || 0) / 100, 0);
    const wrongList = getWrongQuestionsForRetry();

    resultSummary.innerHTML =
      `<p>Pilihan ganda benar: ${mcCorrect} dari ${mcItems.length}.</p>` +
      (pending
        ? `<p role="status">Menunggu penilaian ${pending} esai. Nilai akhir belum tersedia.</p>`
        : `<span class="result-badge"><strong>Nilai akhir:</strong> ${Math.round((points / questionList.length) * 100)} %</span>`) +
      (essays.length ? "<p>Setiap soal berbobot sama. Nilai esai diisi penilai dari 0 sampai 100.</p>" : "");

    retryWrongStudyBtn.classList.toggle("hidden", wrongList.length === 0);
    if (wrongList.length > 0) {
      retryWrongStudyBtn.innerHTML = `<i data-icon="spark"></i>Pelajari Soal yang Salah (${wrongList.length})`;
      window.renderIcons(retryWrongStudyBtn);
    }
    restartStudyBtn.classList.add("hidden");
    switchToExamBtn.classList.add("hidden");
  }

  function renderResultPanel() {
    const study = isStudyMode();
    resultHeading.textContent = study ? "Ringkasan Mode Belajar" : "Hasil Simulasi Ujian";
    resultSubheading.textContent = study
      ? "Tinjau kembali jawaban dan pembahasan, atau latih ulang soal yang masih salah."
      : "Setiap latihan adalah satu langkah kemajuan.";
    resultIconTile.classList.toggle("study-tile", study);
    resultIconTile.innerHTML = `<i data-icon="${study ? "spark" : "award"}"></i>`;
    window.renderIcons(resultIconTile);

    if (!study) {
      resultAuditBox.classList.remove("hidden");
      resultAuditBox.classList.toggle("is-clean", examViolations.length === 0);
      resultAuditBox.classList.toggle("is-flagged", examViolations.length > 0);
      if (examViolations.length === 0) {
        resultAuditBox.innerHTML = `<strong><i data-icon="shield"></i> Laporan Pengawasan: Bersih (0 Pelanggaran)</strong><p>Ujian diselesaikan penuh dalam mode pengawasan tanpa pelanggaran.</p>`;
      } else {
        resultAuditBox.innerHTML = `
          <strong><i data-icon="alert"></i> Laporan Pengawasan: ${examViolations.length} Pelanggaran Tercatat ${examForcedByViolation ? "(Diakhiri Otomatis)" : ""}</strong>
          <ul>${examViolations.map((v) => `<li><strong>${sanitizeText(v.time)}</strong> — ${sanitizeText(v.reason)}</li>`).join("")}</ul>
        `;
      }
      window.renderIcons(resultAuditBox);
    } else {
      resultAuditBox.classList.add("hidden");
    }

    resultDetails.innerHTML = questionList
      .map((item, index) => {
        const selected = answers[index];
        const essay = item.type === "essay";
        const gradeValue = essayGrades[index] ?? "";
        const explanationBlock = item.explanation
          ? `<div class="result-explanation"><strong>Pembahasan:</strong><div class="preserve-lines">${sanitizeText(item.explanation)}</div></div>`
          : "";
        let content = "";
        if (essay) {
          const verdict = studyEssayVerdict[index];
          const verdictLabel =
            verdict === "correct"
              ? '<span class="correct">Benar / Paham (100)</span>'
              : verdict === "partial"
                ? '<span class="partial">Sebagian Benar (50)</span>'
                : verdict === "wrong"
                  ? '<span class="wrong">Perlu Dipelajari (0)</span>'
                  : "<span>Belum dievaluasi</span>";
          content = `
            <p><strong>Jawaban Anda:</strong></p>
            <p class="preserve-lines">${sanitizeText(selected?.trim() || "Belum dijawab")}</p>
            <p><strong>Jawaban acuan:</strong></p>
            <p class="preserve-lines">${sanitizeText(item.answer || "Tidak disediakan")}</p>
            ${
              study
                ? `<p><strong>Evaluasi mandiri:</strong> ${verdictLabel}</p>`
                : `<label for="essayGrade${index}">Nilai esai (0-100)</label>
                   <input id="essayGrade${index}" data-grade="${index}" type="number" min="0" max="100" step="any" placeholder="Belum dinilai" value="${gradeValue}" />
                   <small class="grade-error" aria-live="polite"></small>`
            }
            ${explanationBlock}
          `;
        } else {
          content = `
            <p><strong>Jawaban Anda:</strong> <span class="${selected === item.answer ? "correct" : "wrong"}">${formatAnswerWithOption(selected, item.options)}</span></p>
            <p><strong>Jawaban benar:</strong> ${formatAnswerWithOption(item.answer, item.options)}</p>
            ${explanationBlock}
          `;
        }
        return `<div class="result-row"><h3>Soal ${index + 1} - ${essay ? "Esai" : "Pilihan ganda"}</h3><p class="preserve-lines">${sanitizeText(item.question)}</p>${questionImageHtml(item)}${content}</div>`;
      })
      .join("");

    resultDetails.querySelectorAll("[data-grade]").forEach((input) => {
      input.addEventListener("input", () => {
        const value = Number(input.value);
        const valid = input.value !== "" && Number.isFinite(value) && value >= 0 && value <= 100;
        essayGrades[Number(input.dataset.grade)] = valid ? value : null;
        input.nextElementSibling.textContent = !valid && (input.value !== "" || input.validity.badInput) ? "Masukkan nilai 0-100." : "";
        updateResultSummary();
        saveSession();
      });
    });

    updateResultSummary();
  }

  function submitExam() {
    dialog.closeIfOpen(false);
    stopTimer();
    deactivateExamLockdown();
    if (!isStudyMode()) {
      essayGrades = questionList.map(() => null);
    }
    renderResultPanel();
    showPanel(resultPanel);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function confirmSubmitExam() {
    if (isStudyMode()) {
      const uncheckedCount = studyChecked.filter((v) => !v).length;
      if (uncheckedCount > 0) {
        const shouldFinish = await dialog.showConfirmDialog({
          title: "Lihat Ringkasan Belajar?",
          message: `Masih ada ${uncheckedCount} soal yang belum diperiksa. Tetap lihat ringkasan belajar sekarang?`,
          confirmText: "Lihat Ringkasan",
          cancelText: "Lanjut Belajar",
          tone: "info",
        });
        if (!shouldFinish) return;
      }
      submitExam();
      return;
    }

    const unansweredCount = questionList.length - answers.filter((v) => v && v.trim()).length;
    const shouldSubmit = await dialog.showConfirmDialog({
      title: "Kirim Jawaban Ujian?",
      message: unansweredCount
        ? `Masih ada ${unansweredCount} soal belum dijawab. Kirim jawaban sekarang?`
        : "Jawaban akan dikunci, mode layar penuh ditutup, dan hasil ujian ditampilkan.",
      confirmText: "Kirim",
      cancelText: "Cek Lagi",
      tone: unansweredCount ? "warning" : "info",
    });
    if (shouldSubmit) submitExam();
  }

  /* ==================== EVENT LISTENERS ==================== */

  dashboardBankSearch.addEventListener("input", renderDashboardBankGrid);
  refreshDashboardBankBtn.addEventListener("click", () => fetchCloudBank({ silent: false }));

  questionFileInput.addEventListener("change", async (event) => {
    clearUploadMessage();
    const file = event.target.files[0];
    if (!file) {
      uploadPlaceholder.textContent = "Tidak ada file sementara dipilih";
      return;
    }
    try {
      const loaded = await readQuestionFile(file);
      fullQuestionBackup = null;
      isRetrySubsetMode = false;
      questionList = loaded;
      activeQuestionSetId = null;
      loadedSourceName = `${file.name} (Sementara)`;
      uploadPlaceholder.textContent = file.name;
      resetQuestionState();
      updateSelectedSummary();
      renderDashboardBankGrid();
      saveSession();
      showUploadMessage(`Memuat ${loaded.length} soal sementara dari "${file.name}".`, "success");
    } catch (error) {
      showUploadMessage(`Gagal memuat file: ${error.message}`, "error");
    } finally {
      questionFileInput.value = "";
    }
  });

  clearQuestionsBtn.addEventListener("click", async () => {
    fullQuestionBackup = null;
    questionList = [];
    activeQuestionSetId = null;
    loadedSourceName = null;
    localStorage.removeItem(SELECTED_BANK_SET_KEY);
    uploadPlaceholder.textContent = "Tidak ada file sementara dipilih";
    resetQuestionState();
    updateSelectedSummary();
    renderDashboardBankGrid();
    clearUploadMessage();
    saveSession();
  });

  examTitleInput.addEventListener("input", saveSession);
  durationInput.addEventListener("input", saveSession);
  shuffleQuestionsInput.addEventListener("change", saveSession);
  shuffleOptionsInput.addEventListener("change", saveSession);

  startStudyBtn.addEventListener("click", () => startStudyMode());
  startExamBtn.addEventListener("click", prepareExamStart);
  cancelLockdownStartBtn.addEventListener("click", () => lockdownConsentModal.classList.add("hidden"));
  confirmLockdownStartBtn.addEventListener("click", launchLockedExamNow);
  lockdownConsentModal.addEventListener("click", (e) => {
    if (e.target === lockdownConsentModal) lockdownConsentModal.classList.add("hidden");
  });

  resumeFullscreenBtn.addEventListener("click", async () => {
    lockdownGraceUntil = Date.now() + 900;
    const ok = await requestAppFullscreen();
    if (ok || isInFullscreen()) {
      hideLockShield();
    } else {
      showLockdownToast("Browser menolak layar penuh. Pastikan izin Fullscreen aktif lalu coba lagi.");
    }
  });

  submitExamBtn.addEventListener("click", confirmSubmitExam);
  prevQuestionBtn.addEventListener("click", () => setCurrentQuestion(currentQuestionIndex - 1));
  nextQuestionBtn.addEventListener("click", () => setCurrentQuestion(currentQuestionIndex + 1));
  toggleReviewBtn.addEventListener("click", () => {
    markedForReview[currentQuestionIndex] = !markedForReview[currentQuestionIndex];
    updateExamMeta();
    saveSession();
  });

  backToSetupBtn.addEventListener("click", returnToSetup);
  retryWrongStudyBtn.addEventListener("click", () => {
    const wrongSubset = getWrongQuestionsForRetry();
    if (wrongSubset.length) startStudyMode(wrongSubset);
  });
  restartStudyBtn.addEventListener("click", () => startStudyMode());
  switchToExamBtn.addEventListener("click", prepareExamStart);

  endExamBtn.addEventListener("click", async () => {
    const study = isStudyMode();
    const shouldEnd = await dialog.showConfirmDialog({
      title: study ? "Keluar dari Mode Belajar?" : "Akhiri Simulasi Ujian?",
      message: study
        ? "Progres sesi belajar saat ini akan ditutup dan Anda kembali ke Dashboard."
        : "Progres jawaban saat ini akan ditinggalkan dan Anda keluar dari mode layar penuh.",
      confirmText: study ? "Keluar" : "Akhiri",
      cancelText: study ? "Lanjut Belajar" : "Lanjut Ujian",
      tone: "danger",
    });
    if (!shouldEnd) return;
    stopTimer();
    deactivateExamLockdown();
    restoreFullQuestionBackupIfNeeded();
    answers = Array(questionList.length).fill(null);
    markedForReview = Array(questionList.length).fill(false);
    studyChecked = Array(questionList.length).fill(false);
    studyEssayVerdict = Array(questionList.length).fill(null);
    showPanel(setupPanel);
  });

  document.addEventListener("keydown", (event) => {
    if (dialog.isOpen()) return;
    if (event.key === "Escape" && !lockdownConsentModal.classList.contains("hidden")) {
      lockdownConsentModal.classList.add("hidden");
      return;
    }
    if (activePanel === "exam" && examLockOverlay.classList.contains("hidden")) {
      const tag = document.activeElement?.tagName;
      if (tag === "TEXTAREA" || tag === "INPUT" || tag === "SELECT") return;
      if (event.key === "ArrowLeft" && !prevQuestionBtn.disabled) {
        event.preventDefault();
        setCurrentQuestion(currentQuestionIndex - 1);
      } else if (event.key === "ArrowRight" && !nextQuestionBtn.disabled) {
        event.preventDefault();
        setCurrentQuestion(currentQuestionIndex + 1);
      }
    }
  });

  // Boot
  questionBank = loadLocalBankCache();
  loadSession();
  renderDashboardBankGrid();
  updateSelectedSummary();
  fetchCloudBank({ silent: true });

  window.addEventListener("pagehide", saveSession);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") saveSession();
  });
})();
