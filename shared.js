// Shared utilities across Dashboard, Bank Soal, and management views.
(() => {
  const OPTION_KEYS = ["A", "B", "C", "D", "E"];
  const QUESTION_BANK_STORAGE_KEY = "examQuestionBank";
  const LOCAL_USER_BANK_KEY = "localUserQuestionSets";
  const SELECTED_BANK_SET_KEY = "selectedBankSetId";
  const USER_REQUEST_IDS_KEY = "userSubmittedBankRequestIds";

  function sanitizeText(text) {
    const div = document.createElement("div");
    div.textContent = text == null ? "" : String(text);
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
    if (!["multiple-choice", "essay"].includes(type)) {
      throw new Error("Jenis soal harus multiple-choice atau essay.");
    }
    const question = String(item.question || "").trim();
    if (!question) throw new Error("Pertanyaan tidak boleh kosong.");
    const image = String(item.image || "").trim();
    if (
      image &&
      (!/^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/]+={0,2}$/i.test(image) || image.length > 2800000)
    ) {
      throw new Error("Gambar harus data URL PNG/JPEG/WebP/GIF maksimal 2 MB.");
    }
    const explanation = String(item.explanation || item.pembahasan || item.penjelasan || "").trim();
    if (type === "essay") {
      return { type, question, image, options: [], answer: String(item.answer || "").trim(), explanation };
    }
    const options = item.options;
    const answer = String(item.answer || "").trim().toUpperCase();
    if (
      !Array.isArray(options) ||
      options.length < 3 ||
      options.length > 5 ||
      options.some((v) => typeof v !== "string" || !v.trim())
    ) {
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

  function parseQuestionsFromFile(file, text) {
    if (file.name.toLowerCase().endsWith(".csv")) {
      return parseCsvToQuestions(text);
    }
    return parseJsonToQuestions(text);
  }

  function readQuestionFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          resolve(parseQuestionsFromFile(file, event.target.result));
        } catch (error) {
          reject(error);
        }
      };
      reader.onerror = () => reject(new Error("File tidak bisa dibaca."));
      reader.readAsText(file, "UTF-8");
    });
  }

  function readImageFileAsDataUrl(file) {
    return new Promise(async (resolve, reject) => {
      if (!["image/png", "image/jpeg", "image/webp", "image/gif"].includes(file.type) || file.size > 2 * 1024 * 1024) {
        reject(new Error("Pilih PNG/JPEG/WebP/GIF maksimal 2 MB."));
        return;
      }
      try {
        const data = await new Promise((res, rej) => {
          const reader = new FileReader();
          reader.onload = () => res(reader.result);
          reader.onerror = () => rej(new Error("Gambar tidak bisa dibaca."));
          reader.readAsDataURL(file);
        });
        const img = new Image();
        img.src = data;
        await img.decode();
        resolve(data);
      } catch (_) {
        reject(new Error("Gambar gagal dibaca atau rusak."));
      }
    });
  }

  function formatDate(value) {
    if (!value) return "-";
    return new Date(value).toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function createQuestionSetId() {
    return `soal-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function loadLocalBankCache() {
    try {
      const stored = JSON.parse(localStorage.getItem(QUESTION_BANK_STORAGE_KEY) || "[]");
      return Array.isArray(stored)
        ? stored.filter((item) => item && item.id && item.name && Array.isArray(item.questions))
        : [];
    } catch (_) {
      return [];
    }
  }

  function saveLocalBankCache(items) {
    try {
      localStorage.setItem(QUESTION_BANK_STORAGE_KEY, JSON.stringify(items));
      return true;
    } catch (_) {
      return false;
    }
  }

  function loadLocalUserSets() {
    try {
      const stored = JSON.parse(localStorage.getItem(LOCAL_USER_BANK_KEY) || "[]");
      return Array.isArray(stored)
        ? stored.filter((item) => item && item.id && item.name && Array.isArray(item.questions))
        : [];
    } catch (_) {
      return [];
    }
  }

  function saveLocalUserSets(items) {
    try {
      localStorage.setItem(LOCAL_USER_BANK_KEY, JSON.stringify(items));
      return true;
    } catch (_) {
      return false;
    }
  }

  function downloadJsonFile(data, filename) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // Reusable modal dialog controller (requires #appDialog markup in page)
  function initAppDialog() {
    const appDialog = document.getElementById("appDialog");
    if (!appDialog) {
      return {
        openAppDialog: () => Promise.resolve(false),
        showConfirmDialog: () => Promise.resolve(false),
        showAlertDialog: () => Promise.resolve(true),
        showPromptDialog: () => Promise.resolve(null),
        closeIfOpen: () => {},
        isOpen: () => false,
      };
    }

    const appDialogIcon = document.getElementById("appDialogIcon");
    const appDialogTitle = document.getElementById("appDialogTitle");
    const appDialogMessage = document.getElementById("appDialogMessage");
    const appDialogInputLabel = document.getElementById("appDialogInputLabel");
    const appDialogInput = document.getElementById("appDialogInput");
    const appDialogCancelBtn = document.getElementById("appDialogCancelBtn");
    const appDialogConfirmBtn = document.getElementById("appDialogConfirmBtn");

    let activeState = null;

    function getIcon(mode, tone) {
      if (mode === "prompt") return "A";
      if (tone === "info") return "i";
      if (tone === "danger") return "!";
      return "?";
    }

    function close(value) {
      if (!activeState) return;
      const { resolve, lastFocusedElement } = activeState;
      activeState = null;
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
        activeState = { mode, resolve, lastFocusedElement: document.activeElement };
        appDialogTitle.textContent = title;
        appDialogMessage.textContent = message;
        appDialogConfirmBtn.textContent = confirmText;
        appDialogCancelBtn.textContent = cancelText;
        appDialogConfirmBtn.className = tone === "danger" ? "danger" : "primary";
        appDialogCancelBtn.classList.toggle("hidden", mode === "alert");
        appDialogIcon.textContent = getIcon(mode, tone);
        appDialog.classList.remove("tone-info", "tone-warning", "tone-danger");
        appDialog.classList.add(`tone-${tone}`);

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
          } else if (mode === "alert") {
            appDialogConfirmBtn.focus();
          } else {
            appDialogCancelBtn.focus();
          }
        });
      });
    }

    appDialogConfirmBtn.addEventListener("click", () => {
      if (!activeState) return;
      close(activeState.mode === "prompt" ? appDialogInput.value : true);
    });
    appDialogCancelBtn.addEventListener("click", () => {
      if (!activeState) return;
      close(activeState.mode === "prompt" ? null : false);
    });
    appDialog.addEventListener("click", (event) => {
      if (event.target !== appDialog || !activeState) return;
      close(activeState.mode === "prompt" ? null : false);
    });
    document.addEventListener("keydown", (event) => {
      if (!activeState) return;
      if (event.key === "Escape") {
        close(activeState.mode === "prompt" ? null : false);
      } else if (event.key === "Enter" && activeState.mode === "prompt" && document.activeElement === appDialogInput) {
        close(appDialogInput.value);
      }
    });

    return {
      openAppDialog,
      showConfirmDialog: (opts) => openAppDialog({ mode: "confirm", ...opts }),
      showAlertDialog: (opts) =>
        openAppDialog({ mode: "alert", title: "Perhatian", confirmText: "Mengerti", tone: "info", ...opts }),
      showPromptDialog: (opts) => openAppDialog({ mode: "prompt", confirmText: "Simpan", ...opts }),
      closeIfOpen: (val = false) => close(val),
      isOpen: () => Boolean(activeState),
    };
  }

  window.AppShared = {
    OPTION_KEYS,
    QUESTION_BANK_STORAGE_KEY,
    LOCAL_USER_BANK_KEY,
    SELECTED_BANK_SET_KEY,
    USER_REQUEST_IDS_KEY,
    sanitizeText,
    formatAnswerWithOption,
    normalizeQuestion,
    cloneQuestions,
    questionImageHtml,
    parseCsvRows,
    parseCsvToQuestions,
    parseJsonToQuestions,
    parseQuestionsFromFile,
    readQuestionFile,
    readImageFileAsDataUrl,
    formatDate,
    createQuestionSetId,
    loadLocalBankCache,
    saveLocalBankCache,
    loadLocalUserSets,
    saveLocalUserSets,
    downloadJsonFile,
    initAppDialog,
  };
})();
