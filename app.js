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
const openQuestionBankBtn = document.getElementById("openQuestionBankBtn");
const questionBankModal = document.getElementById("questionBankModal");
const closeQuestionBankBtn = document.getElementById("closeQuestionBankBtn");
const bankFileInput = document.getElementById("bankFileInput");
const bankReplaceFileInput = document.getElementById("bankReplaceFileInput");
const bankUploadPlaceholder = document.getElementById("bankUploadPlaceholder");
const bankMessage = document.getElementById("bankMessage");
const bankCount = document.getElementById("bankCount");
const questionBankList = document.getElementById("questionBankList");
const bankSelectionHint = document.getElementById("bankSelectionHint");
const applyBankSelectionBtn = document.getElementById("applyBankSelectionBtn");
const workspaceSyncBadge = document.getElementById("workspaceSyncBadge");
const cloudStatusBadge = document.getElementById("cloudStatusBadge");
const cloudStatusText = document.getElementById("cloudStatusText");
const syncCloudBankBtn = document.getElementById("syncCloudBankBtn");
const cloudPinBtn = document.getElementById("cloudPinBtn");
const appDialog = document.getElementById("appDialog");
const appDialogIcon = document.getElementById("appDialogIcon");
const appDialogTitle = document.getElementById("appDialogTitle");
const appDialogMessage = document.getElementById("appDialogMessage");
const appDialogInputLabel = document.getElementById("appDialogInputLabel");
const appDialogInput = document.getElementById("appDialogInput");
const appDialogCancelBtn = document.getElementById("appDialogCancelBtn");
const appDialogConfirmBtn = document.getElementById("appDialogConfirmBtn");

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
let questionBank = [];
let activeQuestionSetId = null;
let checkedQuestionSetId = null;
let pendingReplaceQuestionSetId = null;
let activeDialogState = null;
let loadedSourceName = null;
let examDeadline = null;
let activePanel = "setup";
let sessionMode = "exam"; // "exam" | "study"
let sessionSaveTimer = null;
let sessionSaveWarned = false;

const QUESTION_BANK_STORAGE_KEY = "examQuestionBank";
const SESSION_STORAGE_KEY = "examSessionState";
const CLOUD_PIN_SESSION_KEY = "examCloudBankPin";
const BANK_API_ENDPOINT = "/api/bank";
const OPTION_KEYS = ["A", "B", "C", "D", "E"];

let cloudSyncEnabled = false;
let cloudProviderName = null;
let cloudPinRequired = false;
let cloudPinUnlocked = false;
let cloudSyncInFlight = false;

function isStudyMode() {
  return sessionMode === "study";
}

function updateQuestionCount() {
  questionCountLabel.textContent = questionList.length;
  document.getElementById("reviewStep").classList.toggle("ready", questionList.length > 0);
  renderLoadedQuestions();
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

function showBankMessage(message, type = "success") {
  bankMessage.textContent = message;
  bankMessage.classList.remove("hidden", "success", "error");
  bankMessage.classList.add(type);
}

function clearBankMessage() {
  bankMessage.textContent = "";
  bankMessage.className = "upload-message hidden";
}

function setDialogTone(tone) {
  appDialog.classList.remove("tone-info", "tone-warning", "tone-danger");
  appDialog.classList.add(`tone-${tone}`);
}

function getDialogIcon(mode, tone) {
  if (mode === "prompt") return "A";
  if (tone === "info") return "i";
  if (tone === "danger") return "!";
  return "?";
}

function openAppDialog({
  mode = "confirm",
  title = "Konfirmasi",
  message = "Lanjutkan tindakan ini?",
  confirmText = "Lanjutkan",
  cancelText = "Batal",
  tone = "warning",
  inputLabel = "Nama",
  inputValue = "",
  inputType = "text",
  inputPlaceholder = "",
} = {}) {
  return new Promise((resolve) => {
    activeDialogState = {
      mode,
      resolve,
      lastFocusedElement: document.activeElement,
    };

    appDialogTitle.textContent = title;
    appDialogMessage.textContent = message;
    appDialogConfirmBtn.textContent = confirmText;
    appDialogCancelBtn.textContent = cancelText;
    appDialogConfirmBtn.className = tone === "danger" ? "danger" : "primary";
    appDialogCancelBtn.classList.toggle("hidden", mode === "alert");
    appDialogIcon.textContent = getDialogIcon(mode, tone);
    setDialogTone(tone);

    const needsInput = mode === "prompt";
    appDialogInputLabel.textContent = inputLabel;
    appDialogInput.type = inputType;
    appDialogInput.placeholder = inputPlaceholder;
    appDialogInput.autocomplete = inputType === "password" ? "off" : "on";
    appDialogInput.value = inputValue;
    appDialogInputLabel.classList.toggle("hidden", !needsInput);
    appDialogInput.classList.toggle("hidden", !needsInput);

    appDialog.classList.remove("hidden");
    requestAnimationFrame(() => {
      appDialog.classList.add("is-visible");
      if (needsInput) {
        appDialogInput.focus();
        appDialogInput.select();
        return;
      }
      if (mode === "alert") {
        appDialogConfirmBtn.focus();
        return;
      }
      appDialogCancelBtn.focus();
    });
  });
}

function closeAppDialog(value) {
  if (!activeDialogState) return;

  const { resolve, lastFocusedElement } = activeDialogState;
  activeDialogState = null;
  appDialog.classList.remove("is-visible");

  setTimeout(() => {
    appDialog.classList.add("hidden");
    appDialog.classList.remove("tone-info", "tone-warning", "tone-danger");
    if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
      lastFocusedElement.focus();
    }
    resolve(value);
  }, 180);
}

function showConfirmDialog(options) {
  return openAppDialog({ mode: "confirm", ...options });
}

function showAlertDialog(options) {
  return openAppDialog({
    mode: "alert",
    title: "Perhatian",
    confirmText: "Mengerti",
    tone: "info",
    ...options,
  });
}

function showPromptDialog(options) {
  return openAppDialog({
    mode: "prompt",
    confirmText: "Simpan",
    ...options,
  });
}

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
    updateQuestionCount();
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
  const paired = item.options.map((text, index) => ({
    text,
    isCorrect: index === correctIdx,
  }));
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
  if (shuffleQuestionsInput.checked) {
    list = shuffleArray(list);
  }
  if (shuffleOptionsInput.checked) {
    list = list.map(shuffleQuestionOptions);
  }
  return list;
}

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
    : "Kerjakan dengan teliti. Kamu pasti bisa.";

  sessionIconTile.classList.toggle("study-tile", study);
  sessionIconTile.innerHTML = `<i data-icon="${study ? "spark" : "file"}"></i>`;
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

window.returnToSetup = () => {
  stopTimer();
  restoreFullQuestionBackupIfNeeded();
  showPanel(setupPanel);
};

function sanitizeText(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function formatAnswerWithOption(answer, options) {
  if (!answer) return "Belum dijawab";

  const optionIndex = answer.charCodeAt(0) - 65;
  const optionText = options[optionIndex];
  if (optionText === undefined) return sanitizeText(answer);

  return `${sanitizeText(answer)}. ${sanitizeText(optionText)}`;
}

function normalizeQuestion(item) {
  if (!item || typeof item !== "object") throw new Error("Data soal tidak valid.");
  const type = String(item.type || "multiple-choice").trim().toLowerCase();
  if (!["multiple-choice", "essay"].includes(type)) throw new Error("Jenis soal harus multiple-choice atau essay.");
  const question = String(item.question || "").trim();
  if (!question) throw new Error("Pertanyaan tidak boleh kosong.");
  const image = String(item.image || "").trim();
  if (image && (!/^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/]+={0,2}$/i.test(image) || image.length > 2800000)) {
    throw new Error("Gambar harus data URL PNG/JPEG/WebP/GIF maksimal 2 MB. Gunakan unggah gambar pada input manual.");
  }
  const explanation = String(item.explanation || item.pembahasan || item.penjelasan || "").trim();
  if (type === "essay") {
    return { type, question, image, options: [], answer: String(item.answer || "").trim(), explanation };
  }
  const options = item.options;
  const answer = String(item.answer || "").trim().toUpperCase();
  if (!Array.isArray(options) || options.length < 3 || options.length > 5 || options.some((v) => typeof v !== "string" || !v.trim())) {
    throw new Error("Pilihan ganda memerlukan 3, 4, atau 5 pilihan terisi (ABC, ABCD, atau ABCDE).");
  }
  if (!OPTION_KEYS.slice(0, options.length).includes(answer)) {
    throw new Error(`Kunci jawaban harus salah satu dari ${OPTION_KEYS.slice(0, options.length).join(", ")}.`);
  }
  return { type, question, image, options: options.map((v) => v.trim()), answer, explanation };
}

function cloneQuestions(questions) {
  return questions.map(normalizeQuestion);
}

function questionImageHtml(item) {
  return item.image ? `<img class="question-image" src="${item.image}" alt="Gambar pendukung soal" />` : "";
}

function setLoadedQuestions(questions, sourceName, sourceId = null) {
  fullQuestionBackup = null;
  questionList = cloneQuestions(questions);
  activeQuestionSetId = sourceId;
  loadedSourceName = sourceName || null;
  resetQuestionState();
  updateQuestionCount();
  uploadPlaceholder.textContent = sourceName || "File soal terpilih";
  saveSession();
}

function createQuestionSetId() {
  return `soal-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function parseQuestionsFromFile(file, text) {
  if (file.name.toLowerCase().endsWith(".csv")) {
    return parseCsvToQuestions(text);
  }
  return parseJsonToQuestions(text);
}

function readQuestionFile(file, onSuccess, onError) {
  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const questions = parseQuestionsFromFile(file, event.target.result);
      onSuccess(questions);
    } catch (error) {
      onError(error);
    }
  };
  reader.onerror = () => {
    onError(new Error("File tidak bisa dibaca."));
  };
  reader.readAsText(file, "UTF-8");
}

function loadQuestionBank() {
  try {
    const stored = JSON.parse(localStorage.getItem(QUESTION_BANK_STORAGE_KEY) || "[]");
    questionBank = Array.isArray(stored)
      ? stored.filter((item) => item && item.id && item.name && Array.isArray(item.questions))
      : [];
  } catch (error) {
    questionBank = [];
    showUploadMessage("Data bank soal tidak bisa dibaca, bank soal dikosongkan.", "error");
  }
}

function saveQuestionBank({ silentError = false } = {}) {
  try {
    localStorage.setItem(QUESTION_BANK_STORAGE_KEY, JSON.stringify(questionBank));
    return true;
  } catch (error) {
    if (!silentError) {
      showBankMessage("Bank soal gagal disimpan. Ruang penyimpanan browser mungkin penuh.", "error");
    }
    return false;
  }
}

function updateCloudStatusUI(state, text) {
  cloudStatusBadge.classList.remove("is-cloud", "is-syncing", "is-local", "is-error");
  cloudStatusBadge.classList.add(`is-${state}`);
  cloudStatusText.textContent = text;
  syncCloudBankBtn.classList.toggle("hidden", !cloudSyncEnabled && state !== "error");
  syncCloudBankBtn.disabled = state === "syncing";

  cloudPinBtn.classList.toggle("hidden", !(cloudSyncEnabled && cloudPinRequired));
  if (cloudSyncEnabled && cloudPinRequired) {
    cloudPinBtn.innerHTML = `<i data-icon="lock"></i>${cloudPinUnlocked ? "Kunci PIN" : "Buka PIN"}`;
    window.renderIcons(cloudPinBtn);
  }

  if (workspaceSyncBadge) {
    workspaceSyncBadge.classList.toggle("is-cloud", cloudSyncEnabled);
    const labelSpan = workspaceSyncBadge.querySelector("span");
    if (labelSpan) {
      labelSpan.textContent = cloudSyncEnabled ? `Cloud Sync (${cloudProviderName})` : "Latihan mandiri";
    }
  }
}

async function promptForCloudPin(isRetry = false) {
  const pin = await showPromptDialog({
    title: "PIN Cloud Bank Soal",
    message: isRetry
      ? "PIN salah. Masukkan kembali PIN Cloud untuk menyimpan perubahan."
      : "Masukkan PIN Cloud untuk menambah, mengubah, atau menghapus file di Bank Soal.",
    inputLabel: "PIN Cloud",
    inputValue: "",
    inputType: "password",
    inputPlaceholder: "Masukkan PIN...",
    confirmText: "Verifikasi",
    tone: "info",
  });
  if (pin === null) return null;
  const trimmed = pin.trim();
  if (!trimmed) return null;
  sessionStorage.setItem(CLOUD_PIN_SESSION_KEY, trimmed);
  return trimmed;
}

async function handleCloudPinToggle() {
  if (!cloudSyncEnabled || !cloudPinRequired) return;
  if (cloudPinUnlocked) {
    sessionStorage.removeItem(CLOUD_PIN_SESSION_KEY);
    cloudPinUnlocked = false;
    updateCloudStatusUI("cloud", `Cloud Sync Aktif · ${cloudProviderName} · Terkunci PIN`);
    showBankMessage("Akses edit Cloud dikunci kembali.");
    return;
  }

  const entered = await promptForCloudPin(false);
  if (!entered) return;

  try {
    const response = await fetch(BANK_API_ENDPOINT, {
      cache: "no-store",
      headers: { "X-Bank-Pin": entered },
    });
    const data = await response.json();
    if (response.ok && data.pinValid) {
      cloudPinUnlocked = true;
      updateCloudStatusUI("cloud", `Cloud Sync Aktif · ${cloudProviderName} · PIN Terbuka`);
      showBankMessage("PIN Cloud benar. Anda sekarang bisa menambah, mengubah, dan menghapus soal.");
    } else {
      sessionStorage.removeItem(CLOUD_PIN_SESSION_KEY);
      cloudPinUnlocked = false;
      updateCloudStatusUI("cloud", `Cloud Sync Aktif · ${cloudProviderName} · Terkunci PIN`);
      showBankMessage("PIN Cloud salah. Silakan coba lagi.", "error");
    }
  } catch (error) {
    showBankMessage("Gagal memverifikasi PIN ke server.", "error");
  }
}

async function requestCloudApi(method, payload = null, query = "", isRetry = false) {
  const headers = {};
  if (payload !== null) headers["Content-Type"] = "application/json";
  const cachedPin = sessionStorage.getItem(CLOUD_PIN_SESSION_KEY);
  if (cachedPin) headers["X-Bank-Pin"] = cachedPin;

  const response = await fetch(`${BANK_API_ENDPOINT}${query}`, {
    method,
    headers,
    body: payload !== null ? JSON.stringify(payload) : undefined,
    cache: "no-store",
  });

  let data = null;
  try {
    data = await response.json();
  } catch (_) {
    data = null;
  }

  if (response.status === 401 && data && data.pinRequired) {
    sessionStorage.removeItem(CLOUD_PIN_SESSION_KEY);
    cloudPinRequired = true;
    cloudPinUnlocked = false;
    updateCloudStatusUI("cloud", `Cloud Sync Aktif · ${cloudProviderName || "Cloud"} · Terkunci PIN`);
    const pin = await promptForCloudPin(isRetry);
    if (pin === null) {
      const cancelErr = new Error("Dibatalkan.");
      cancelErr.cancelled = true;
      throw cancelErr;
    }
    return requestCloudApi(method, payload, query, true);
  }

  if (!response.ok) {
    const err = new Error(data?.error || `Gagal terhubung ke Cloud (${response.status}).`);
    err.status = response.status;
    err.data = data;
    throw err;
  }

  if (cloudPinRequired && cachedPin) {
    cloudPinUnlocked = true;
    updateCloudStatusUI("cloud", `Cloud Sync Aktif · ${cloudProviderName} · PIN Terbuka`);
  }

  return data;
}

async function syncQuestionBankFromCloud({ silent = true } = {}) {
  if (cloudSyncInFlight) return;
  cloudSyncInFlight = true;
  if (!silent || !cloudProviderName) {
    updateCloudStatusUI("syncing", "Menyinkronkan Bank Soal...");
  }

  try {
    const cachedPin = sessionStorage.getItem(CLOUD_PIN_SESSION_KEY);
    const response = await fetch(BANK_API_ENDPOINT, {
      cache: "no-store",
      headers: cachedPin ? { "X-Bank-Pin": cachedPin } : {},
    });
    let data = null;
    try {
      data = await response.json();
    } catch (_) {
      data = null;
    }

    if (response.ok && data && data.configured && Array.isArray(data.items)) {
      cloudSyncEnabled = true;
      cloudProviderName = data.provider === "supabase" ? "Supabase" : "Upstash";
      cloudPinRequired = Boolean(data.pinRequired);
      cloudPinUnlocked = cloudPinRequired ? Boolean(data.pinValid && cachedPin) : false;
      if (cloudPinRequired && cachedPin && !data.pinValid) {
        sessionStorage.removeItem(CLOUD_PIN_SESSION_KEY);
      }

      questionBank = data.items.filter((item) => item && item.id && item.name && Array.isArray(item.questions));
      saveQuestionBank({ silentError: true });

      if (activeQuestionSetId && !questionList.length) {
        const matched = questionBank.find((item) => item.id === activeQuestionSetId);
        if (matched) {
          try {
            questionList = cloneQuestions(matched.questions);
            loadedSourceName = matched.name;
            uploadPlaceholder.textContent = matched.name;
            updateQuestionCount();
          } catch (_) {}
        }
      }

      renderQuestionBank();
      const pinSuffix = cloudPinRequired ? (cloudPinUnlocked ? " · PIN Terbuka" : " · Terkunci PIN") : "";
      updateCloudStatusUI("cloud", `Cloud Sync Aktif · ${cloudProviderName}${pinSuffix}`);
      if (!silent) {
        showBankMessage(`Bank soal tersinkron (${questionBank.length} file dari Cloud ${cloudProviderName}).`);
      }
      return;
    }

    cloudSyncEnabled = false;
    cloudProviderName = null;
    cloudPinRequired = false;
    cloudPinUnlocked = false;
    updateCloudStatusUI("local", "Penyimpanan Lokal (Browser ini)");
  } catch (error) {
    if (cloudSyncEnabled) {
      updateCloudStatusUI("error", "Offline · Menampilkan cache lokal");
      if (!silent) showBankMessage("Tidak dapat terhubung ke server Cloud. Menggunakan cache lokal.", "error");
    } else {
      updateCloudStatusUI("local", "Penyimpanan Lokal (Browser ini)");
    }
  } finally {
    cloudSyncInFlight = false;
    syncCloudBankBtn.disabled = false;
  }
}

function saveSession() {
  clearTimeout(sessionSaveTimer);
  sessionSaveTimer = null;
  const state = {
    version: 2,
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
  };
  try {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    if (!sessionSaveWarned) {
      sessionSaveWarned = true;
      showAlertDialog({
        title: "Progres Tidak Tersimpan",
        message: "Penyimpanan browser penuh atau tidak tersedia sehingga progres tidak bisa disimpan. Unduh JSON sebagai cadangan soal.",
        tone: "warning",
      });
    }
  }
}

function loadSession() {
  let stored = null;
  try {
    stored = JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY) || "null");
  } catch (error) {
    return;
  }
  if (!stored || (stored.version !== 1 && stored.version !== 2)) return;

  sessionMode = stored.mode === "study" ? "study" : "exam";
  examTitleInput.value = typeof stored.examTitle === "string" ? stored.examTitle : "";
  if (stored.duration != null && stored.duration !== "") durationInput.value = stored.duration;
  shuffleQuestionsInput.checked = Boolean(stored.shuffleQuestions);
  shuffleOptionsInput.checked = Boolean(stored.shuffleOptions);
  isRetrySubsetMode = Boolean(stored.isRetrySubsetMode);

  let restored = [];
  if (Array.isArray(stored.fullQuestionBackup) && stored.fullQuestionBackup.length) {
    try {
      fullQuestionBackup = cloneQuestions(stored.fullQuestionBackup);
    } catch (error) {
      fullQuestionBackup = null;
    }
  }

  if (stored.activeQuestionSetId && !fullQuestionBackup) {
    const set = questionBank.find((item) => item.id === stored.activeQuestionSetId);
    if (set) {
      try {
        restored = cloneQuestions(set.questions);
        loadedSourceName = set.name;
      } catch (error) {
        restored = [];
      }
    }
  }
  if (!restored.length && Array.isArray(stored.inlineQuestions)) {
    try {
      restored = cloneQuestions(stored.inlineQuestions);
    } catch (error) {
      restored = [];
    }
    if (restored.length && !fullQuestionBackup) loadedSourceName = stored.sourceName || null;
  }

  questionList = restored;
  activeQuestionSetId =
    stored.activeQuestionSetId && questionBank.some((item) => item.id === stored.activeQuestionSetId)
      ? stored.activeQuestionSetId
      : null;
  uploadPlaceholder.textContent = loadedSourceName || (questionList.length ? "Kumpulan yang sedang disusun" : "Tidak ada file dipilih");

  answers = Array.isArray(stored.answers)
    ? stored.answers.slice(0, questionList.length).map((value) => (value == null ? null : String(value)))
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
    ? stored.essayGrades.slice(0, questionList.length).map((value) => (typeof value === "number" && value >= 0 && value <= 100 ? value : null))
    : [];
  while (essayGrades.length < questionList.length) essayGrades.push(null);

  updateQuestionCount();

  const panel = ["setup", "exam", "result"].includes(stored.panel) ? stored.panel : "setup";
  if (panel === "result" && questionList.length) {
    renderResultPanel();
    showPanel(resultPanel);
    return;
  }
  if (panel === "exam" && questionList.length) {
    examNameLabel.textContent = stored.examName || (isStudyMode() ? "Sesi Belajar" : "Ujian Simulasi");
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
      startTimer();
      showPanel(examPanel);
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

function formatQuestionSetDate(value) {
  if (!value) return "-";
  return new Date(value).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function renderQuestionBank() {
  bankCount.textContent = `${questionBank.length} file`;
  questionBankList.innerHTML = "";

  if (!questionBank.length) {
    questionBankList.innerHTML = `
      <div class="bank-empty">
        <span class="empty-art" aria-hidden="true"><i data-icon="file"></i></span>
        <strong>Belum ada file soal.</strong>
        <p>Upload file JSON atau CSV dari panel tambah file untuk menyimpannya di bank soal.</p>
      </div>
    `;
    window.renderIcons(questionBankList);
    updateBankSelectionControls();
    return;
  }

  questionBank.forEach((item) => {
    const card = document.createElement("article");
    card.className = "bank-item";
    if (item.id === activeQuestionSetId) card.classList.add("active");
    if (item.id === checkedQuestionSetId) card.classList.add("checked");
    const checkboxId = `bankCheck-${sanitizeText(item.id)}`;
    card.innerHTML = `
      <div class="bank-item-top">
        <input type="checkbox" class="bank-check" id="${checkboxId}" data-id="${sanitizeText(item.id)}" ${item.id === checkedQuestionSetId ? "checked" : ""} />
        <label class="bank-item-main" for="${checkboxId}">
          <h4>${sanitizeText(item.name)}</h4>
          <p>${item.questions.length} soal &middot; Update ${formatQuestionSetDate(item.updatedAt)}</p>
        </label>
      </div>
      <div class="bank-item-actions">
        <button type="button" class="secondary small-button" data-action="rename" data-id="${sanitizeText(item.id)}">Ubah Nama</button>
        <button type="button" class="secondary small-button" data-action="replace" data-id="${sanitizeText(item.id)}">Ganti File</button>
        <button type="button" class="danger small-button" data-action="delete" data-id="${sanitizeText(item.id)}">Hapus</button>
      </div>
    `;
    questionBankList.appendChild(card);
  });
  updateBankSelectionControls();
}

function updateBankSelectionControls() {
  const selected = questionBank.find((item) => item.id === checkedQuestionSetId);
  applyBankSelectionBtn.disabled = !selected;
  bankSelectionHint.textContent = selected
    ? `File dicentang: "${selected.name}".`
    : "Centang satu file soal untuk dipilih.";
}

function openQuestionBank() {
  clearBankMessage();
  checkedQuestionSetId = questionBank.some((item) => item.id === activeQuestionSetId)
    ? activeQuestionSetId
    : null;
  renderQuestionBank();
  questionBankModal.classList.remove("hidden");
  syncQuestionBankFromCloud({ silent: true });
}

function closeQuestionBank() {
  questionBankModal.classList.add("hidden");
  checkedQuestionSetId = null;
  pendingReplaceQuestionSetId = null;
}

async function addQuestionSet(file, questions) {
  const now = new Date().toISOString();
  const questionSet = {
    id: createQuestionSetId(),
    name: file.name,
    questions: cloneQuestions(questions),
    createdAt: now,
    updatedAt: now,
  };

  if (cloudSyncEnabled) {
    showBankMessage(`Menyimpan "${file.name}" ke Cloud...`);
    try {
      const res = await requestCloudApi("POST", questionSet);
      const saved = res?.item || questionSet;
      questionBank.unshift(saved);
      saveQuestionBank({ silentError: true });
      renderQuestionBank();
      showBankMessage(`File "${saved.name}" tersimpan & tersinkron ke Cloud.`);
      return true;
    } catch (error) {
      if (error.cancelled) {
        clearBankMessage();
        return false;
      }
      showBankMessage(`Gagal menyimpan ke Cloud: ${error.message}`, "error");
      return false;
    }
  }

  questionBank.unshift(questionSet);
  if (!saveQuestionBank()) {
    questionBank.shift();
    return false;
  }
  renderQuestionBank();
  showBankMessage(`File "${file.name}" berhasil ditambahkan ke bank soal.`);
  return true;
}

async function replaceQuestionSet(id, file, questions) {
  const questionSet = questionBank.find((item) => item.id === id);
  if (!questionSet) {
    showBankMessage("File soal yang ingin diganti tidak ditemukan.", "error");
    return;
  }

  const previous = { ...questionSet };
  const updatedPayload = {
    id: questionSet.id,
    name: file.name,
    questions: cloneQuestions(questions),
    createdAt: questionSet.createdAt,
    updatedAt: new Date().toISOString(),
  };

  if (cloudSyncEnabled) {
    showBankMessage(`Memperbarui "${file.name}" di Cloud...`);
    try {
      const res = await requestCloudApi("PUT", updatedPayload);
      Object.assign(questionSet, res?.item || updatedPayload);
      saveQuestionBank({ silentError: true });
    } catch (error) {
      if (error.cancelled) {
        clearBankMessage();
        return;
      }
      showBankMessage(`Gagal mengganti file di Cloud: ${error.message}`, "error");
      return;
    }
  } else {
    Object.assign(questionSet, updatedPayload);
    if (!saveQuestionBank()) {
      Object.assign(questionSet, previous);
      return;
    }
  }

  if (activeQuestionSetId === id) {
    setLoadedQuestions(questionSet.questions, questionSet.name, questionSet.id);
    stopTimer();
    showPanel(setupPanel);
  }

  renderQuestionBank();
  showBankMessage(`Isi soal berhasil diganti dengan "${file.name}"${cloudSyncEnabled ? " (Cloud)" : ""}.`);
}

function selectQuestionSet(id) {
  const questionSet = questionBank.find((item) => item.id === id);
  if (!questionSet) {
    showBankMessage("File soal tidak ditemukan.", "error");
    return;
  }

  try {
    setLoadedQuestions(questionSet.questions, questionSet.name, questionSet.id);
  } catch (error) {
    showBankMessage(error.message, "error");
    return;
  }
  stopTimer();
  showPanel(setupPanel);
  clearUploadMessage();
  showUploadMessage(`Soal "${questionSet.name}" siap untuk Mode Belajar atau Simulasi Ujian.`, "success");
  renderQuestionBank();
  closeQuestionBank();
}

async function renameQuestionSet(id) {
  const questionSet = questionBank.find((item) => item.id === id);
  if (!questionSet) return;

  const nextName = await showPromptDialog({
    title: "Rename File Soal",
    message: "Masukkan nama baru untuk file soal di bank soal.",
    inputLabel: "Nama file soal",
    inputValue: questionSet.name,
    confirmText: "Simpan",
    tone: "info",
  });

  if (nextName === null) return;

  const trimmedName = nextName.trim();
  if (!trimmedName) {
    showBankMessage("Nama file soal tidak boleh kosong.", "error");
    return;
  }

  const previous = { ...questionSet };
  const nextUpdatedAt = new Date().toISOString();

  if (cloudSyncEnabled) {
    try {
      const res = await requestCloudApi("PUT", {
        id: questionSet.id,
        name: trimmedName,
        updatedAt: nextUpdatedAt,
      });
      Object.assign(questionSet, res?.item || { name: trimmedName, updatedAt: nextUpdatedAt });
      saveQuestionBank({ silentError: true });
    } catch (error) {
      if (error.cancelled) return;
      showBankMessage(`Gagal mengubah nama di Cloud: ${error.message}`, "error");
      return;
    }
  } else {
    questionSet.name = trimmedName;
    questionSet.updatedAt = nextUpdatedAt;
    if (!saveQuestionBank()) {
      Object.assign(questionSet, previous);
      return;
    }
  }

  if (activeQuestionSetId === id) {
    uploadPlaceholder.textContent = trimmedName;
  }

  renderQuestionBank();
  showBankMessage(`Nama file soal berhasil diubah${cloudSyncEnabled ? " di Cloud" : ""}.`);
}

async function deleteQuestionSet(id) {
  const questionSet = questionBank.find((item) => item.id === id);
  if (!questionSet) return;

  const shouldDelete = await showConfirmDialog({
    title: "Hapus File Soal?",
    message: cloudSyncEnabled
      ? `File "${questionSet.name}" akan dihapus dari Cloud Bank Soal di semua perangkat.`
      : `File "${questionSet.name}" akan dihapus dari bank soal.`,
    confirmText: "Hapus",
    cancelText: "Batal",
    tone: "danger",
  });

  if (!shouldDelete) return;

  if (cloudSyncEnabled) {
    try {
      await requestCloudApi("DELETE", null, `?id=${encodeURIComponent(id)}`);
      questionBank = questionBank.filter((item) => item.id !== id);
      saveQuestionBank({ silentError: true });
    } catch (error) {
      if (error.cancelled) return;
      showBankMessage(`Gagal menghapus file di Cloud: ${error.message}`, "error");
      return;
    }
  } else {
    const previous = questionBank;
    questionBank = questionBank.filter((item) => item.id !== id);
    if (!saveQuestionBank()) {
      questionBank = previous;
      return;
    }
  }

  if (activeQuestionSetId === id) {
    activeQuestionSetId = null;
    loadedSourceName = null;
    saveSession();
  }
  if (checkedQuestionSetId === id) checkedQuestionSetId = null;
  renderQuestionBank();
  showBankMessage(`File soal berhasil dihapus${cloudSyncEnabled ? " dari Cloud" : ""}.`);
}

function onQuestionBankAction(event) {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const id = button.dataset.id;
  const action = button.dataset.action;

  if (action === "rename") renameQuestionSet(id);
  if (action === "delete") deleteQuestionSet(id);
  if (action === "replace") {
    pendingReplaceQuestionSetId = id;
    bankReplaceFileInput.click();
  }
}

/* ==================== STUDY MODE INSTANT CORRECTION HELPERS ==================== */

function getStudyOutcome(index) {
  const item = questionList[index];
  if (!item || !studyChecked[index]) return null;
  if (item.type === "essay") {
    return studyEssayVerdict[index] || null;
  }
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
    const toneClass =
      verdict === "correct"
        ? "is-correct"
        : verdict === "wrong"
          ? "is-wrong"
          : verdict === "partial"
            ? "is-partial"
            : "";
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
          <div class="feedback-title">
            <span class="feedback-icon" aria-hidden="true">${iconChar}</span>
            <span>${titleText}</span>
          </div>
          <button type="button" class="secondary small-button" id="retryCurrentQuestionBtn"><i data-icon="refresh"></i>Ulangi Soal</button>
        </div>
        <div class="feedback-key-answer">
          <strong>Jawaban acuan:</strong>
          <div class="preserve-lines">${sanitizeText(item.answer || "Tidak disediakan pada file soal.")}</div>
        </div>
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
      <textarea id="essayAnswer" rows="7" placeholder="Tulis jawaban Anda di sini..."></textarea>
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
      btn.addEventListener("click", () => {
        setEssaySelfVerdict(currentQuestionIndex, btn.dataset.verdict);
      });
    });
  } else {
    const inputs = questionsContainer.querySelectorAll("input[name='answer']");
    inputs.forEach((input) => {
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
  updateNavigationButtons();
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
    if (outcome === "correct") {
      status = "Benar";
      questionStatusText.classList.add("is-correct-status");
    } else if (outcome === "wrong") {
      status = "Salah";
      questionStatusText.classList.add("is-wrong-status");
    } else if (outcome === "partial") {
      status = "Sebagian benar";
      questionStatusText.classList.add("is-answered");
    } else {
      status = "Kunci dibuka";
      questionStatusText.classList.add("is-answered");
    }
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

      if (markedForReview[index] && outcome !== "correct" && outcome !== "wrong") {
        button.classList.add("review");
      }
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

  if (activeButton) {
    activeButton.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
}

function setCurrentQuestion(index) {
  if (index < 0 || index >= questionList.length) return;
  currentQuestionIndex = index;
  renderCurrentQuestion();
  updateExamMeta();
  saveSession();
}

function updateNavigationButtons() {
  prevQuestionBtn.disabled = currentQuestionIndex === 0;
  nextQuestionBtn.disabled = currentQuestionIndex === questionList.length - 1;
}

function onPrevQuestion() {
  setCurrentQuestion(currentQuestionIndex - 1);
}

function onNextQuestion() {
  setCurrentQuestion(currentQuestionIndex + 1);
}

function toggleReview() {
  markedForReview[currentQuestionIndex] = !markedForReview[currentQuestionIndex];
  updateExamMeta();
  saveSession();
}

async function onClearQuestions() {
  const shouldClear = await showConfirmDialog({
    title: "Kosongkan Semua Soal?",
    message: "Semua soal yang sedang dimuat akan dihapus dari sesi ini.",
    confirmText: "Kosongkan",
    cancelText: "Batal",
    tone: "danger",
  });

  if (!shouldClear) return;

  fullQuestionBackup = null;
  questionList = [];
  activeQuestionSetId = null;
  loadedSourceName = null;
  uploadPlaceholder.textContent = "Tidak ada file dipilih";
  resetQuestionState();
  updateQuestionCount();
  clearUploadMessage();
  showUploadMessage("Semua soal berhasil dihapus.", "success");
  saveSession();
}

function normalizeHeaderKey(header) {
  return String(header || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "");
}

function resolveHeaderKey(header) {
  const key = normalizeHeaderKey(header);

  if (/(question|pertanyaan|soal)/.test(key)) return "question";
  if (/(optiona|^a$|opsi1|opsia)/.test(key)) return "A";
  if (/(optionb|^b$|opsi2|opsib)/.test(key)) return "B";
  if (/(optionc|^c$|opsi3|opsic)/.test(key)) return "C";
  if (/(optiond|^d$|opsi4|opsid)/.test(key)) return "D";
  if (/(optione|^e$|opsi5|opsie)/.test(key)) return "E";
  if (/(answer|jawaban|kunci)/.test(key)) return "answer";
  if (/(explanation|pembahasan|penjelasan|keterangan|note|alasan)/.test(key)) return "explanation";
  return null;
}

function parseCsvRows(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  const source = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (char === '"') {
      if (quoted && source[i + 1] === '"') {
        cell += '"';
        i++;
      } else {
        quoted = !quoted;
      }
    } else if (char === "," && !quoted) {
      row.push(cell.trim());
      cell = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && source[i + 1] === "\n") i++;
      row.push(cell.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }
  if (quoted) throw new Error("Tanda kutip CSV tidak ditutup.");
  row.push(cell.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
}

function parseCsvToQuestions(text) {
  const rows = parseCsvRows(text);
  if (rows.length < 2) throw new Error("CSV harus memuat header dan setidaknya satu soal.");
  const headers = rows.shift().map((header) => {
    const key = normalizeHeaderKey(header);
    if (["type", "jenis", "tipe"].includes(key)) return "type";
    if (["image", "gambar"].includes(key)) return "image";
    return resolveHeaderKey(header);
  });
  if (!headers.includes("question")) throw new Error("Header pertanyaan tidak ditemukan.");
  return rows.map((cells, index) => {
    const row = {};
    headers.forEach((key, i) => {
      if (key) row[key] = cells[i] || "";
    });
    const options = OPTION_KEYS.map((key) => row[key] || "");
    while (options.length && !options[options.length - 1].trim()) options.pop();
    try {
      return normalizeQuestion({ ...row, options });
    } catch (error) {
      throw new Error(`Soal CSV ${index + 1}: ${error.message}`);
    }
  });
}

function parseJsonToQuestions(text) {
  const parsed = JSON.parse(text.replace(/^\uFEFF/, ""));
  const items = Array.isArray(parsed) ? parsed : parsed?.questions;
  if (!Array.isArray(items) || !items.length) throw new Error("JSON harus berisi setidaknya satu soal.");
  return cloneQuestions(items);
}

function loadQuestionsFromFile(file) {
  readQuestionFile(
    file,
    (loaded) => {
      setLoadedQuestions(loaded, file.name);
      showUploadMessage(`Berhasil memuat ${loaded.length} soal. Pilih Mode Belajar atau Mulai Ujian.`, "success");
    },
    (error) => {
      showUploadMessage("Gagal memuat file: " + error.message, "error");
    },
  );
}

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function updateTimerUrgency() {
  timerCard.classList.toggle("urgent", secondsLeft > 0 && secondsLeft <= 60);
}

function startTimer() {
  stopTimer();
  timerLabel.textContent = formatTime(secondsLeft);
  updateTimerUrgency();
  examDeadline = Date.now() + secondsLeft * 1000;
  const deadline = examDeadline;
  timer = setInterval(() => {
    secondsLeft = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    timerLabel.textContent = formatTime(secondsLeft);
    updateTimerUrgency();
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
  currentQuestionIndex = 0;
  updateQuestionCount();
}

async function startStudyMode(customSubset = null) {
  if (!customSubset) {
    restoreFullQuestionBackupIfNeeded();
  }

  if (!customSubset && !questionList.length) {
    await showAlertDialog({
      title: "Soal Belum Ada",
      message: "Tambahkan atau upload setidaknya satu soal untuk memulai Mode Belajar.",
      confirmText: "Oke",
      tone: "warning",
    });
    return;
  }

  stopTimer();
  examDeadline = null;
  secondsLeft = 0;
  sessionMode = "study";

  if (Array.isArray(customSubset) && customSubset.length) {
    if (!fullQuestionBackup) {
      fullQuestionBackup = cloneQuestions(questionList);
    }
    isRetrySubsetMode = true;
    questionList = prepareSessionQuestions(customSubset);
  } else if (shuffleQuestionsInput.checked || shuffleOptionsInput.checked) {
    fullQuestionBackup = cloneQuestions(questionList);
    isRetrySubsetMode = false;
    questionList = prepareSessionQuestions(questionList);
  }

  const title = examTitleInput.value.trim() || loadedSourceName || "Sesi Belajar";
  examNameLabel.textContent = title;
  initializeSessionState();
  applySessionModeUI();
  renderCurrentQuestion();
  updateExamMeta();
  showPanel(examPanel);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function startExam() {
  restoreFullQuestionBackupIfNeeded();
  if (!questionList.length) {
    await showAlertDialog({
      title: "Soal Belum Ada",
      message: "Tambahkan atau upload setidaknya satu soal untuk memulai ujian.",
      confirmText: "Oke",
      tone: "warning",
    });
    return;
  }

  const title = examTitleInput.value.trim() || "Ujian Simulasi";
  const duration = Number(durationInput.value);

  if (!Number.isFinite(duration) || duration <= 0) {
    await showAlertDialog({
      title: "Durasi Tidak Valid",
      message: "Masukkan durasi ujian dalam menit dengan nilai lebih dari 0.",
      confirmText: "Oke",
      tone: "warning",
    });
    return;
  }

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
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function getWrongQuestionsForRetry() {
  return questionList.filter((item, index) => {
    if (item.type === "essay") {
      if (isStudyMode()) {
        return studyEssayVerdict[index] === "wrong" || studyEssayVerdict[index] === "partial";
      }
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
  resultHeading.textContent = study ? "Ringkasan Mode Belajar" : "Hasil Ujian";
  resultSubheading.textContent = study
    ? "Tinjau kembali jawaban dan pembahasan, atau latih ulang soal yang masih salah."
    : "Setiap latihan adalah satu langkah kemajuan.";
  resultIconTile.classList.toggle("study-tile", study);
  resultIconTile.innerHTML = `<i data-icon="${study ? "spark" : "award"}"></i>`;
  window.renderIcons(resultIconTile);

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

      return `<div class="result-row">
        <h3>Soal ${index + 1} - ${essay ? "Esai" : "Pilihan ganda"}</h3>
        <p class="preserve-lines">${sanitizeText(item.question)}</p>
        ${questionImageHtml(item)}
        ${content}
      </div>`;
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
  if (activeDialogState) closeAppDialog(false);
  stopTimer();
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
      const shouldFinish = await showConfirmDialog({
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

  const unansweredCount = questionList.length - answers.filter((value) => value && value.trim()).length;
  const shouldSubmit = await showConfirmDialog({
    title: "Kirim Jawaban?",
    message: unansweredCount
      ? `Masih ada ${unansweredCount} soal belum dijawab. Kirim jawaban sekarang?`
      : "Jawaban akan dikunci dan hasil ujian langsung ditampilkan.",
    confirmText: "Kirim",
    cancelText: "Cek Lagi",
    tone: unansweredCount ? "warning" : "info",
  });

  if (shouldSubmit) submitExam();
}

/* ==================== EVENT LISTENERS ==================== */

questionFileInput.addEventListener("change", (event) => {
  clearUploadMessage();
  const file = event.target.files[0];
  if (!file) {
    uploadPlaceholder.textContent = "Tidak ada file dipilih";
    return;
  }
  uploadPlaceholder.textContent = file.name;
  loadQuestionsFromFile(file);
  questionFileInput.value = "";
});

bankFileInput.addEventListener("change", (event) => {
  clearBankMessage();
  const file = event.target.files[0];
  if (!file) {
    bankUploadPlaceholder.textContent = "Pilih file JSON atau CSV";
    return;
  }

  bankUploadPlaceholder.textContent = file.name;
  readQuestionFile(
    file,
    async (loaded) => {
      await addQuestionSet(file, loaded);
      bankFileInput.value = "";
    },
    (error) => {
      showBankMessage("Gagal menambahkan file: " + error.message, "error");
      bankFileInput.value = "";
    },
  );
});

bankReplaceFileInput.addEventListener("change", (event) => {
  clearBankMessage();
  const file = event.target.files[0];
  if (!file || !pendingReplaceQuestionSetId) {
    pendingReplaceQuestionSetId = null;
    bankReplaceFileInput.value = "";
    return;
  }

  const targetId = pendingReplaceQuestionSetId;
  pendingReplaceQuestionSetId = null;
  readQuestionFile(
    file,
    async (loaded) => {
      await replaceQuestionSet(targetId, file, loaded);
      bankReplaceFileInput.value = "";
    },
    (error) => {
      showBankMessage("Gagal mengganti file: " + error.message, "error");
      bankReplaceFileInput.value = "";
    },
  );
});

openQuestionBankBtn.addEventListener("click", openQuestionBank);
closeQuestionBankBtn.addEventListener("click", closeQuestionBank);
syncCloudBankBtn.addEventListener("click", () => syncQuestionBankFromCloud({ silent: false }));
cloudPinBtn.addEventListener("click", handleCloudPinToggle);
questionBankList.addEventListener("click", onQuestionBankAction);
questionBankList.addEventListener("change", (event) => {
  const checkbox = event.target.closest("input.bank-check");
  if (!checkbox) return;
  checkedQuestionSetId = checkbox.checked ? checkbox.dataset.id : null;
  questionBankList.querySelectorAll(".bank-item").forEach((card) => {
    const input = card.querySelector(".bank-check");
    if (input !== checkbox) input.checked = false;
    card.classList.toggle("checked", input.checked);
  });
  updateBankSelectionControls();
});
applyBankSelectionBtn.addEventListener("click", () => {
  if (checkedQuestionSetId) selectQuestionSet(checkedQuestionSetId);
});
clearQuestionsBtn.addEventListener("click", onClearQuestions);
examTitleInput.addEventListener("input", () => saveSession());
durationInput.addEventListener("input", () => saveSession());
shuffleQuestionsInput.addEventListener("change", () => saveSession());
shuffleOptionsInput.addEventListener("change", () => saveSession());
startStudyBtn.addEventListener("click", () => startStudyMode());
startExamBtn.addEventListener("click", startExam);
submitExamBtn.addEventListener("click", confirmSubmitExam);
prevQuestionBtn.addEventListener("click", onPrevQuestion);
nextQuestionBtn.addEventListener("click", onNextQuestion);
toggleReviewBtn.addEventListener("click", toggleReview);

backToSetupBtn.addEventListener("click", () => {
  window.returnToSetup();
});

retryWrongStudyBtn.addEventListener("click", () => {
  const wrongSubset = getWrongQuestionsForRetry();
  if (!wrongSubset.length) return;
  startStudyMode(wrongSubset);
});

restartStudyBtn.addEventListener("click", () => {
  startStudyMode();
});

switchToExamBtn.addEventListener("click", () => {
  startExam();
});

endExamBtn.addEventListener("click", async () => {
  const study = isStudyMode();
  const shouldEnd = await showConfirmDialog({
    title: study ? "Keluar dari Mode Belajar?" : "Akhiri Ujian?",
    message: study
      ? "Progres sesi belajar saat ini akan ditutup dan Anda kembali ke pengaturan."
      : "Progress jawaban saat ini akan ditinggalkan dan Anda kembali ke pengaturan.",
    confirmText: study ? "Keluar" : "Akhiri",
    cancelText: study ? "Lanjut Belajar" : "Lanjut Ujian",
    tone: "danger",
  });

  if (!shouldEnd) return;
  stopTimer();
  restoreFullQuestionBackupIfNeeded();
  answers = Array(questionList.length).fill(null);
  markedForReview = Array(questionList.length).fill(false);
  studyChecked = Array(questionList.length).fill(false);
  studyEssayVerdict = Array(questionList.length).fill(null);
  showPanel(setupPanel);
});

questionBankModal.addEventListener("click", (event) => {
  if (event.target === questionBankModal) closeQuestionBank();
});
appDialogConfirmBtn.addEventListener("click", () => {
  if (!activeDialogState) return;
  closeAppDialog(activeDialogState.mode === "prompt" ? appDialogInput.value : true);
});
appDialogCancelBtn.addEventListener("click", () => {
  if (!activeDialogState) return;
  closeAppDialog(activeDialogState.mode === "prompt" ? null : false);
});
appDialog.addEventListener("click", (event) => {
  if (event.target !== appDialog || !activeDialogState) return;
  closeAppDialog(activeDialogState.mode === "prompt" ? null : false);
});

document.addEventListener("keydown", (event) => {
  if (activeDialogState) {
    if (event.key === "Escape") {
      closeAppDialog(activeDialogState.mode === "prompt" ? null : false);
    }
    if (event.key === "Enter" && activeDialogState.mode === "prompt" && document.activeElement === appDialogInput) {
      closeAppDialog(appDialogInput.value);
    }
    return;
  }

  if (event.key === "Escape" && !questionBankModal.classList.contains("hidden")) {
    closeQuestionBank();
    return;
  }

  // Keyboard arrow navigation during active exam/study session
  if (activePanel === "exam" && questionBankModal.classList.contains("hidden")) {
    const tag = document.activeElement?.tagName;
    if (tag === "TEXTAREA" || tag === "INPUT" || tag === "SELECT") return;
    if (event.key === "ArrowLeft" && !prevQuestionBtn.disabled) {
      event.preventDefault();
      onPrevQuestion();
    } else if (event.key === "ArrowRight" && !nextQuestionBtn.disabled) {
      event.preventDefault();
      onNextQuestion();
    }
  }
});

/* ==================== MANUAL QUESTION EDITOR ==================== */

let manualImage = "";
let imageReadVersion = 0;
let imageLoading = false;
const editorForm = document.getElementById("questionEditorForm");
const imageInput = document.getElementById("questionImageInput");
const imagePreview = document.getElementById("questionImagePreview");
const questionType = document.getElementById("questionType");
const choiceCount = document.getElementById("choiceCount");

function editorMessage(message, error = false) {
  const element = document.getElementById("editorMessage");
  element.textContent = message;
  element.className = `upload-message ${error ? "error" : "success"}`;
}

function clearManualImage() {
  imageReadVersion++;
  imageLoading = false;
  manualImage = "";
  imageInput.value = "";
  imagePreview.removeAttribute("src");
  imagePreview.classList.add("hidden");
  document.getElementById("addManualQuestion").disabled = false;
}

function updateChoiceEditor() {
  const essay = questionType.value === "essay";
  const count = Number(choiceCount.value);
  document.getElementById("choiceCountField").classList.toggle("hidden", essay);
  choiceCount.disabled = essay;
  document.getElementById("manualChoices").classList.toggle("hidden", essay);
  document.getElementById("manualEssay").classList.toggle("hidden", !essay);
  OPTION_KEYS.forEach((key, index) => {
    const input = document.getElementById(`manualOption${key}`);
    input.closest(".field").classList.toggle("hidden", index >= count);
    input.disabled = essay || index >= count;
    input.required = !input.disabled;
  });
  const answerSelect = document.getElementById("manualAnswer");
  const previousAnswer = answerSelect.value;
  const keys = OPTION_KEYS.slice(0, count);
  answerSelect.replaceChildren(...keys.map((key) => new Option(key, key)));
  answerSelect.value = keys.includes(previousAnswer) ? previousAnswer : "A";
  answerSelect.disabled = essay;
}

questionType.addEventListener("change", updateChoiceEditor);
choiceCount.addEventListener("change", updateChoiceEditor);
updateChoiceEditor();

imageInput.addEventListener("change", async () => {
  const file = imageInput.files[0];
  clearManualImage();
  if (!file) return;
  if (!["image/png", "image/jpeg", "image/webp", "image/gif"].includes(file.type) || file.size > 2 * 1024 * 1024) {
    editorMessage("Pilih PNG/JPEG/WebP/GIF maksimal 2 MB.", true);
    return;
  }
  const version = imageReadVersion;
  imageLoading = true;
  document.getElementById("addManualQuestion").disabled = true;
  try {
    const data = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("Gambar tidak bisa dibaca."));
      reader.readAsDataURL(file);
    });
    const decoded = new Image();
    decoded.src = data;
    await decoded.decode();
    if (version !== imageReadVersion) return;
    manualImage = data;
    imagePreview.src = data;
    imagePreview.classList.remove("hidden");
    editorMessage(`Gambar ${file.name} siap ditambahkan.`);
  } catch (error) {
    if (version === imageReadVersion) editorMessage("Gambar gagal dibaca atau rusak.", true);
  } finally {
    if (version === imageReadVersion) {
      imageLoading = false;
      document.getElementById("addManualQuestion").disabled = false;
    }
  }
});

document.getElementById("removeQuestionImage").addEventListener("click", clearManualImage);

editorForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (imageLoading) return;
  try {
    const item = normalizeQuestion({
      type: questionType.value,
      question: document.getElementById("manualQuestion").value,
      options: OPTION_KEYS.slice(0, Number(choiceCount.value)).map((key) => document.getElementById(`manualOption${key}`).value),
      answer: document.getElementById(questionType.value === "essay" ? "manualReference" : "manualAnswer").value,
      image: manualImage,
      explanation: document.getElementById("manualExplanation").value,
    });
    fullQuestionBackup = null;
    questionList.push(item);
    activeQuestionSetId = null;
    loadedSourceName = null;
    resetQuestionState();
    updateQuestionCount();
    uploadPlaceholder.textContent = "Kumpulan soal yang sedang disusun";
    saveSession();
    editorForm.reset();
    questionType.dispatchEvent(new Event("change"));
    clearManualImage();
    editorMessage(`Soal ${questionList.length} berhasil ditambahkan. Simpan ke bank soal atau unduh JSON untuk menyimpannya.`);
  } catch (error) {
    editorMessage(error.message, true);
  }
});

function renderLoadedQuestions() {
  const list = document.getElementById("loadedQuestionList");
  list.innerHTML = "";
  questionList.forEach((item, index) => {
    const row = document.createElement("div");
    row.className = "loaded-question-row";
    const text = document.createElement("span");
    const badges = [
      item.type === "essay" ? "Esai" : `PG ${OPTION_KEYS.slice(0, item.options.length).join("")}`,
      item.image ? "Gambar" : null,
      item.explanation ? "Pembahasan" : null,
    ]
      .filter(Boolean)
      .join(" · ");
    text.textContent = `${index + 1}. [${badges}] ${item.question}`;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "danger small-button";
    button.textContent = "Hapus";
    button.setAttribute("aria-label", `Hapus soal ${index + 1}`);
    button.addEventListener("click", async () => {
      if (
        !(await showConfirmDialog({
          title: "Hapus soal?",
          message: `Hapus soal ${index + 1} dari kumpulan saat ini?`,
          confirmText: "Hapus",
          tone: "danger",
        }))
      ) {
        return;
      }
      fullQuestionBackup = null;
      questionList.splice(index, 1);
      activeQuestionSetId = null;
      loadedSourceName = null;
      resetQuestionState();
      updateQuestionCount();
      saveSession();
    });
    row.append(text, button);
    list.appendChild(row);
  });
}

document.getElementById("saveCurrentQuestions").addEventListener("click", async () => {
  if (!questionList.length) {
    showUploadMessage("Tambahkan soal terlebih dahulu.", "error");
    return;
  }
  const name = await showPromptDialog({
    title: "Simpan kumpulan soal",
    inputValue: examTitleInput.value.trim() || "Kumpulan soal",
    inputLabel: "Nama kumpulan",
    tone: "info",
  });
  if (name === null) return;
  if (!name.trim()) {
    showUploadMessage("Nama kumpulan tidak boleh kosong.", "error");
    return;
  }
  if (await addQuestionSet({ name: name.trim() }, questionList)) {
    activeQuestionSetId = questionBank[0].id;
    saveSession();
    showUploadMessage(
      cloudSyncEnabled
        ? "Kumpulan soal berhasil disimpan & disinkronkan ke Cloud Bank Soal."
        : "Kumpulan soal berhasil disimpan ke bank soal.",
    );
  } else {
    showUploadMessage("Bank soal gagal disimpan. Cek status koneksi/PIN atau unduh JSON sebagai salinan.", "error");
  }
});

document.getElementById("exportQuestions").addEventListener("click", () => {
  if (!questionList.length) {
    showUploadMessage("Tambahkan soal terlebih dahulu.", "error");
    return;
  }
  const blob = new Blob([JSON.stringify(questionList, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "soal-ujian.json";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

loadQuestionBank();
loadSession();
renderQuestionBank();
updateQuestionCount();
syncQuestionBankFromCloud({ silent: true });

window.addEventListener("pagehide", () => saveSession());
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") saveSession();
});
