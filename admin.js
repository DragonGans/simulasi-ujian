(() => {
  const S = window.AppShared;
  const dialog = S.initAppDialog();
  const {
    OPTION_KEYS,
    sanitizeText,
    normalizeQuestion,
    cloneQuestions,
    questionImageHtml,
    readQuestionFile,
    readImageFileAsDataUrl,
    formatDate,
    downloadJsonFile,
  } = S;

  const ADMIN_API = "/api/admin";

  // Views & Login
  const adminLoginView = document.getElementById("adminLoginView");
  const adminAppView = document.getElementById("adminAppView");
  const adminLoginForm = document.getElementById("adminLoginForm");
  const adminUsername = document.getElementById("adminUsername");
  const adminPassword = document.getElementById("adminPassword");
  const adminLoginError = document.getElementById("adminLoginError");
  const adminLoginSubmitBtn = document.getElementById("adminLoginSubmitBtn");

  // App UI
  const navAdminRequests = document.getElementById("navAdminRequests");
  const navAdminSets = document.getElementById("navAdminSets");
  const navAdminPractice = document.getElementById("navAdminPractice");
  const sidebarPendingBadge = document.getElementById("sidebarPendingBadge");
  const adminUserBadge = document.getElementById("adminUserBadge");
  const adminRefreshBtn = document.getElementById("adminRefreshBtn");
  const adminLogoutBtn = document.getElementById("adminLogoutBtn");
  const adminLogoutTopBtn = document.getElementById("adminLogoutTopBtn");
  const adminKpiGrid = document.getElementById("adminKpiGrid");
  const kpiPendingCount = document.getElementById("kpiPendingCount");
  const kpiSetsCount = document.getElementById("kpiSetsCount");
  const kpiTotalQuestions = document.getElementById("kpiTotalQuestions");
  const adminBanner = document.getElementById("adminBanner");
  const adminRequestsSection = document.getElementById("adminRequestsSection");
  const adminSetsSection = document.getElementById("adminSetsSection");
  const adminPracticeSection = document.getElementById("adminPracticeSection");
  const adminPracticeFrame = document.getElementById("adminPracticeFrame");
  const adminRequestsList = document.getElementById("adminRequestsList");
  const adminSetsList = document.getElementById("adminSetsList");
  const adminSetSearch = document.getElementById("adminSetSearch");
  const adminCreateSetBtn = document.getElementById("adminCreateSetBtn");

  // Set Editor Modal
  const adminSetEditorModal = document.getElementById("adminSetEditorModal");
  const adminEditorTitle = document.getElementById("adminEditorTitle");
  const closeAdminEditorBtn = document.getElementById("closeAdminEditorBtn");
  const cancelAdminEditorBtn = document.getElementById("cancelAdminEditorBtn");
  const saveAdminSetBtn = document.getElementById("saveAdminSetBtn");
  const admSetName = document.getElementById("admSetName");
  const admFileInput = document.getElementById("admFileInput");
  const admFilePlaceholder = document.getElementById("admFilePlaceholder");
  const admEditorMessage = document.getElementById("admEditorMessage");
  const admQuestionCount = document.getElementById("admQuestionCount");
  const admQuestionList = document.getElementById("admQuestionList");
  const admToggleAddQBtn = document.getElementById("admToggleAddQBtn");
  const admQuestionForm = document.getElementById("admQuestionForm");
  const admQFormTitle = document.getElementById("admQFormTitle");
  const aqType = document.getElementById("aqType");
  const aqChoiceCount = document.getElementById("aqChoiceCount");
  const aqChoiceCountWrap = document.getElementById("aqChoiceCountWrap");
  const aqQuestion = document.getElementById("aqQuestion");
  const aqImageInput = document.getElementById("aqImageInput");
  const aqImagePreview = document.getElementById("aqImagePreview");
  const aqRemoveImageBtn = document.getElementById("aqRemoveImageBtn");
  const aqChoicesWrap = document.getElementById("aqChoicesWrap");
  const aqEssayWrap = document.getElementById("aqEssayWrap");
  const aqAnswer = document.getElementById("aqAnswer");
  const aqReference = document.getElementById("aqReference");
  const aqExplanation = document.getElementById("aqExplanation");
  const aqCancelItemBtn = document.getElementById("aqCancelItemBtn");

  // Request Preview Modal
  const adminReqPreviewModal = document.getElementById("adminReqPreviewModal");
  const adminReqPreviewTitle = document.getElementById("adminReqPreviewTitle");
  const adminReqPreviewMeta = document.getElementById("adminReqPreviewMeta");
  const adminReqPreviewBody = document.getElementById("adminReqPreviewBody");
  const adminReqPreviewActions = document.getElementById("adminReqPreviewActions");
  const closeAdminReqPreviewBtn = document.getElementById("closeAdminReqPreviewBtn");

  // State
  let sets = [];
  let requests = [];
  let requestFilter = "pending";
  let editingSetId = null;
  let draftQuestions = [];
  let editingQIdx = -1;
  let draftImage = "";

  function showBanner(msg, type = "success") {
    adminBanner.textContent = msg;
    adminBanner.className = `upload-message ${type}`;
  }

  function showEditorMsg(msg, type = "success") {
    admEditorMessage.textContent = msg;
    admEditorMessage.className = `upload-message ${type}`;
  }

  function clearEditorMsg() {
    admEditorMessage.textContent = "";
    admEditorMessage.className = "upload-message hidden";
  }

  function showLoginView(errorMsg = "") {
    adminAppView.classList.add("hidden");
    adminLoginView.classList.remove("hidden");
    if (errorMsg) {
      adminLoginError.textContent = errorMsg;
      adminLoginError.classList.remove("hidden");
    } else {
      adminLoginError.classList.add("hidden");
    }
    adminPassword.value = "";
  }

  function showAppView(username) {
    adminLoginView.classList.add("hidden");
    adminAppView.classList.remove("hidden");
    const span = adminUserBadge.querySelector("span");
    if (span) span.textContent = username || "admin";
  }

  async function apiCall(method, query = "", body = null) {
    const res = await fetch(`${ADMIN_API}${query}`, {
      method,
      credentials: "same-origin",
      headers: body !== null ? { "Content-Type": "application/json" } : {},
      body: body !== null ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
    const data = await res.json().catch(() => null);
    if (res.status === 401 && !query.includes("action=login")) {
      showLoginView("Sesi admin telah berakhir. Silakan login kembali.");
      throw new Error("Sesi berakhir.");
    }
    if (!res.ok) {
      throw new Error(data?.error || `Server error (${res.status})`);
    }
    return data;
  }

  async function checkSession() {
    try {
      const data = await apiCall("GET", "?action=session");
      if (data.authenticated) {
        showAppView(data.username);
        await loadAdminData({ silent: true });
      } else {
        showLoginView();
      }
    } catch (_) {
      showLoginView("Server API belum aktif. Pastikan dijalankan di Vercel dengan Environment Variables Supabase.");
    }
  }

  async function loadAdminData({ silent = true } = {}) {
    adminRefreshBtn.disabled = true;
    try {
      const data = await apiCall("GET");
      sets = Array.isArray(data.sets) ? data.sets : [];
      requests = Array.isArray(data.requests) ? data.requests : [];
      renderKpis();
      renderRequests();
      renderSets();
      if (!silent) showBanner("Data Bank Soal & permintaan berhasil dimuat ulang.", "success");
    } catch (error) {
      if (error.message !== "Sesi berakhir.") showBanner(error.message, "error");
    } finally {
      adminRefreshBtn.disabled = false;
    }
  }

  function renderKpis() {
    const pendingCount = requests.filter((r) => r.status === "pending").length;
    const totalQ = sets.reduce((acc, s) => acc + (s.questions?.length || 0), 0);
    kpiPendingCount.textContent = pendingCount;
    kpiSetsCount.textContent = sets.length;
    kpiTotalQuestions.textContent = totalQ;
    sidebarPendingBadge.textContent = pendingCount;
    sidebarPendingBadge.classList.toggle("hidden", pendingCount === 0);
  }

  /* ==================== REQUESTS QUEUE ==================== */

  function actionBadgeHtml(action) {
    if (action === "create") return '<span class="req-action-badge act-create">Tambah Paket Baru</span>';
    if (action === "update") return '<span class="req-action-badge act-update">Edit Paket</span>';
    return '<span class="req-action-badge act-delete">Hapus Paket</span>';
  }

  function statusBadgeHtml(status) {
    if (status === "approved") return '<span class="req-status-badge st-approved">Disetujui</span>';
    if (status === "rejected") return '<span class="req-status-badge st-rejected">Ditolak</span>';
    return '<span class="req-status-badge st-pending">Menunggu</span>';
  }

  function renderRequests() {
    const filtered = requests.filter((r) => requestFilter === "all" || r.status === requestFilter);
    adminRequestsList.innerHTML = "";

    if (!filtered.length) {
      adminRequestsList.innerHTML = `
        <div class="bank-empty">
          <span class="empty-art" aria-hidden="true"><i data-icon="inbox"></i></span>
          <strong>Tidak ada permintaan pada filter ini.</strong>
          <p>Permintaan tambah, edit, atau hapus soal dari pengguna akan muncul di sini.</p>
        </div>
      `;
      window.renderIcons(adminRequestsList);
      return;
    }

    filtered.forEach((req) => {
      const count = Array.isArray(req.proposedQuestions) ? req.proposedQuestions.length : null;
      const card = document.createElement("article");
      card.className = "request-card";
      card.innerHTML = `
        <div class="request-card-top">
          <div class="request-badges">
            ${actionBadgeHtml(req.action)}
            ${statusBadgeHtml(req.status)}
          </div>
          <small>${formatDate(req.createdAt)}</small>
        </div>
        <h4>${sanitizeText(req.proposedName || req.targetSetName)}${count != null ? ` (${count} soal)` : ""}</h4>
        <p class="request-meta">
          Pengusul: <strong>${sanitizeText(req.requesterName)}</strong>
          ${req.action === "update" && req.proposedName !== req.targetSetName ? ` &middot; Paket asal: <em>${sanitizeText(req.targetSetName)}</em>` : ""}
          ${req.note ? ` &middot; Catatan: ${sanitizeText(req.note)}` : ""}
        </p>
        ${req.adminNote ? `<div class="request-admin-note"><strong>Catatan Admin:</strong> ${sanitizeText(req.adminNote)}</div>` : ""}
        <div class="bpc-actions" style="margin-top:12px;">
          ${count != null ? `<button type="button" class="secondary small-button" data-ract="preview" data-id="${sanitizeText(req.id)}"><i data-icon="eye"></i>Tinjau Soal (${count})</button>` : ""}
          ${
            req.status === "pending"
              ? `<button type="button" class="study-btn small-button" data-ract="approve" data-id="${sanitizeText(req.id)}"><i data-icon="check"></i>Setujui (Approve)</button>
                 <button type="button" class="danger small-button" data-ract="reject" data-id="${sanitizeText(req.id)}"><i data-icon="x"></i>Tolak</button>`
              : `<button type="button" class="danger small-button" data-ract="delete" data-id="${sanitizeText(req.id)}"><i data-icon="trash"></i>Hapus Riwayat</button>`
          }
        </div>
      `;
      adminRequestsList.appendChild(card);
    });
    window.renderIcons(adminRequestsList);
  }

  async function approveRequest(reqId) {
    const reqItem = requests.find((r) => r.id === reqId);
    if (!reqItem) return;
    const actionText = reqItem.action === "create" ? "menambahkan paket baru" : reqItem.action === "update" ? "memperbarui paket" : "MENGHAPUS paket";
    const ok = await dialog.showConfirmDialog({
      title: "Setujui Permintaan?",
      message: `Setujui pengajuan untuk ${actionText} "${reqItem.proposedName || reqItem.targetSetName}"? Perubahan langsung aktif untuk semua pengguna.`,
      confirmText: "Ya, Setujui",
      cancelText: "Batal",
      tone: reqItem.action === "delete" ? "danger" : "info",
    });
    if (!ok) return;

    try {
      await apiCall("POST", "", { action: "approve_request", requestId: reqId });
      closeReqPreview();
      showBanner(`Permintaan "${reqItem.proposedName || reqItem.targetSetName}" berhasil disetujui dan diterapkan!`, "success");
      await loadAdminData({ silent: true });
    } catch (error) {
      showBanner(`Gagal menyetujui: ${error.message}`, "error");
    }
  }

  async function rejectRequest(reqId) {
    const reqItem = requests.find((r) => r.id === reqId);
    if (!reqItem) return;
    const note = await dialog.showPromptDialog({
      title: "Tolak Permintaan?",
      message: `Tuliskan alasan penolakan untuk "${reqItem.proposedName || reqItem.targetSetName}" (opsional):`,
      inputLabel: "Catatan penolakan",
      inputPlaceholder: "Contoh: Kunci jawaban belum lengkap",
      confirmText: "Tolak Permintaan",
      tone: "danger",
    });
    if (note === null) return;

    try {
      await apiCall("POST", "", { action: "reject_request", requestId: reqId, adminNote: note.trim() });
      closeReqPreview();
      showBanner(`Permintaan "${reqItem.proposedName || reqItem.targetSetName}" ditolak.`, "success");
      await loadAdminData({ silent: true });
    } catch (error) {
      showBanner(`Gagal menolak: ${error.message}`, "error");
    }
  }

  async function deleteRequestRecord(reqId) {
    try {
      await apiCall("DELETE", `?id=${encodeURIComponent(reqId)}`, { action: "delete_request", requestId: reqId });
      showBanner("Riwayat permintaan dihapus.", "success");
      await loadAdminData({ silent: true });
    } catch (error) {
      showBanner(`Gagal menghapus riwayat: ${error.message}`, "error");
    }
  }

  function openReqPreview(reqId) {
    const req = requests.find((r) => r.id === reqId);
    if (!req) return;
    const qs = Array.isArray(req.proposedQuestions) ? req.proposedQuestions : [];
    adminReqPreviewTitle.textContent = req.proposedName || req.targetSetName;
    adminReqPreviewMeta.textContent = `${qs.length} soal · Pengusul: ${req.requesterName}${req.note ? ` · ${req.note}` : ""}`;
    adminReqPreviewBody.innerHTML = qs
      .map((q, i) => {
        const body =
          q.type === "essay"
            ? `<p><strong>Acuan Esai:</strong> ${sanitizeText(q.answer || "-")}</p>`
            : `<ul class="preview-options">${q.options
                .map((o, idx) => {
                  const key = OPTION_KEYS[idx];
                  return `<li class="${key === q.answer ? "preview-correct-opt" : ""}"><strong>${key}.</strong> ${sanitizeText(o)}${key === q.answer ? " ✓" : ""}</li>`;
                })
                .join("")}</ul>`;
        const exp = q.explanation ? `<p class="preview-exp"><strong>Pembahasan:</strong> ${sanitizeText(q.explanation)}</p>` : "";
        return `<div class="preview-q-item"><h4>Soal ${i + 1} (${q.type === "essay" ? "Esai" : "PG"})</h4><p class="preserve-lines">${sanitizeText(q.question)}</p>${questionImageHtml(q)}${body}${exp}</div>`;
      })
      .join("");

    adminReqPreviewActions.innerHTML =
      req.status === "pending"
        ? `<button type="button" class="study-btn" id="previewApproveBtn"><i data-icon="check"></i>Setujui</button>
           <button type="button" class="danger" id="previewRejectBtn"><i data-icon="x"></i>Tolak</button>
           <button type="button" class="secondary" id="previewCloseBtn">Tutup</button>`
        : `<button type="button" class="secondary" id="previewCloseBtn">Tutup</button>`;
    window.renderIcons(adminReqPreviewActions);

    const ap = document.getElementById("previewApproveBtn");
    const rj = document.getElementById("previewRejectBtn");
    const cl = document.getElementById("previewCloseBtn");
    if (ap) ap.addEventListener("click", () => approveRequest(req.id));
    if (rj) rj.addEventListener("click", () => rejectRequest(req.id));
    if (cl) cl.addEventListener("click", closeReqPreview);

    adminReqPreviewModal.classList.remove("hidden");
  }

  function closeReqPreview() {
    adminReqPreviewModal.classList.add("hidden");
  }

  /* ==================== DIRECT BANK SOAL CRUD ==================== */

  function renderSets() {
    const query = adminSetSearch.value.trim().toLowerCase();
    const filtered = sets.filter((s) => !query || s.name.toLowerCase().includes(query));
    adminSetsList.innerHTML = "";

    if (!filtered.length) {
      adminSetsList.innerHTML = `
        <div class="bank-empty">
          <span class="empty-art" aria-hidden="true"><i data-icon="database"></i></span>
          <strong>${sets.length ? "Tidak ada paket soal yang cocok." : "Belum ada paket soal resmi."}</strong>
          <p>Klik <strong>Tambah Paket Soal</strong> untuk membuat atau upload paket pertama.</p>
        </div>
      `;
      window.renderIcons(adminSetsList);
      return;
    }

    filtered.forEach((set) => {
      const essayCount = set.questions.filter((q) => q.type === "essay").length;
      const mcCount = set.questions.length - essayCount;
      const card = document.createElement("article");
      card.className = "bank-page-card";
      card.innerHTML = `
        <div class="bpc-header">
          <div>
            <h3>${sanitizeText(set.name)}</h3>
            <p class="bpc-meta">${set.questions.length} soal (${mcCount} PG${essayCount ? `, ${essayCount} Esai` : ""}) &middot; Update ${formatDate(set.updatedAt)}</p>
          </div>
        </div>
        <div class="bpc-actions">
          <button type="button" class="primary small-button" data-sact="edit" data-id="${sanitizeText(set.id)}"><i data-icon="edit"></i>Edit Soal</button>
          <button type="button" class="secondary small-button" data-sact="download" data-id="${sanitizeText(set.id)}"><i data-icon="download"></i>Unduh JSON</button>
          <button type="button" class="danger small-button" data-sact="delete" data-id="${sanitizeText(set.id)}"><i data-icon="trash"></i>Hapus</button>
        </div>
      `;
      adminSetsList.appendChild(card);
    });
    window.renderIcons(adminSetsList);
  }

  function updateAqVisibility() {
    const essay = aqType.value === "essay";
    const count = Number(aqChoiceCount.value);
    aqChoiceCountWrap.classList.toggle("hidden", essay);
    aqChoicesWrap.classList.toggle("hidden", essay);
    aqEssayWrap.classList.toggle("hidden", !essay);
    OPTION_KEYS.forEach((key, idx) => {
      const input = document.getElementById(`aqOpt${key}`);
      input.closest(".field").classList.toggle("hidden", idx >= count);
      input.disabled = essay || idx >= count;
      input.required = !input.disabled;
    });
    const prev = aqAnswer.value;
    const keys = OPTION_KEYS.slice(0, count);
    aqAnswer.replaceChildren(...keys.map((k) => new Option(k, k)));
    aqAnswer.value = keys.includes(prev) ? prev : "A";
    aqAnswer.disabled = essay;
  }

  function clearAdmDraftImage() {
    draftImage = "";
    aqImageInput.value = "";
    aqImagePreview.removeAttribute("src");
    aqImagePreview.classList.add("hidden");
    aqRemoveImageBtn.classList.add("hidden");
  }

  function openAdmQForm(index = -1) {
    editingQIdx = index;
    admQuestionForm.classList.remove("hidden");
    admQuestionForm.reset();
    clearAdmDraftImage();

    if (index >= 0 && draftQuestions[index]) {
      const q = draftQuestions[index];
      admQFormTitle.textContent = `Edit Butir Soal #${index + 1}`;
      aqType.value = q.type === "essay" ? "essay" : "multiple-choice";
      if (q.type !== "essay") aqChoiceCount.value = String(q.options.length);
      updateAqVisibility();
      aqQuestion.value = q.question;
      aqExplanation.value = q.explanation || "";
      if (q.type === "essay") {
        aqReference.value = q.answer || "";
      } else {
        q.options.forEach((opt, i) => {
          document.getElementById(`aqOpt${OPTION_KEYS[i]}`).value = opt;
        });
        aqAnswer.value = q.answer;
      }
      if (q.image) {
        draftImage = q.image;
        aqImagePreview.src = q.image;
        aqImagePreview.classList.remove("hidden");
        aqRemoveImageBtn.classList.remove("hidden");
      }
    } else {
      admQFormTitle.textContent = "Tambah Butir Soal Baru";
      aqType.value = "multiple-choice";
      aqChoiceCount.value = "4";
      updateAqVisibility();
    }
    aqQuestion.focus();
  }

  function closeAdmQForm() {
    editingQIdx = -1;
    admQuestionForm.classList.add("hidden");
    admQuestionForm.reset();
    clearAdmDraftImage();
  }

  function renderAdmDraftQuestions() {
    admQuestionCount.textContent = draftQuestions.length;
    admQuestionList.innerHTML = "";
    if (!draftQuestions.length) {
      admQuestionList.innerHTML = `<p class="empty-draft-hint">Belum ada butir soal. Upload JSON/CSV atau klik <strong>Tambah Butir Soal</strong>.</p>`;
      return;
    }
    draftQuestions.forEach((q, idx) => {
      const row = document.createElement("div");
      row.className = "editable-q-row";
      const tag = q.type === "essay" ? "Esai" : `PG (${q.options.length}) · Kunci ${q.answer}`;
      row.innerHTML = `
        <div class="eq-copy">
          <strong>#${idx + 1} · ${tag}${q.image ? " · Gambar" : ""}${q.explanation ? " · Pembahasan" : ""}</strong>
          <p>${sanitizeText(q.question)}</p>
        </div>
        <div class="eq-actions">
          <button type="button" class="secondary small-button" data-qact="edit" data-idx="${idx}">Edit</button>
          <button type="button" class="danger small-button" data-qact="delete" data-idx="${idx}">Hapus</button>
        </div>
      `;
      admQuestionList.appendChild(row);
    });
  }

  function openSetEditor(set = null) {
    clearEditorMsg();
    closeAdmQForm();
    admFileInput.value = "";
    admFilePlaceholder.textContent = "Opsional — bisa juga tambah/edit soal satu per satu di bawah";
    if (set) {
      editingSetId = set.id;
      adminEditorTitle.textContent = `Edit Paket: ${set.name}`;
      admSetName.value = set.name;
      draftQuestions = cloneQuestions(set.questions);
    } else {
      editingSetId = null;
      adminEditorTitle.textContent = "Tambah Paket Soal Baru";
      admSetName.value = "";
      draftQuestions = [];
    }
    renderAdmDraftQuestions();
    adminSetEditorModal.classList.remove("hidden");
    admSetName.focus();
  }

  function closeSetEditor() {
    adminSetEditorModal.classList.add("hidden");
    closeAdmQForm();
  }

  async function saveAdminSet() {
    clearEditorMsg();
    const name = admSetName.value.trim();
    if (!name) {
      showEditorMsg("Nama paket soal wajib diisi.", "error");
      return;
    }
    if (!draftQuestions.length) {
      showEditorMsg("Tambahkan minimal 1 butir soal.", "error");
      return;
    }

    saveAdminSetBtn.disabled = true;
    try {
      if (editingSetId) {
        await apiCall("PUT", "", { action: "update_set", id: editingSetId, name, questions: draftQuestions });
        showBanner(`Paket "${name}" berhasil diperbarui di Cloud.`, "success");
      } else {
        await apiCall("POST", "", { action: "create_set", name, questions: draftQuestions });
        showBanner(`Paket baru "${name}" (${draftQuestions.length} soal) berhasil ditambahkan ke Cloud.`, "success");
      }
      closeSetEditor();
      await loadAdminData({ silent: true });
    } catch (error) {
      showEditorMsg(`Gagal menyimpan: ${error.message}`, "error");
    } finally {
      saveAdminSetBtn.disabled = false;
    }
  }

  async function deleteAdminSet(setId) {
    const set = sets.find((s) => s.id === setId);
    if (!set) return;
    const ok = await dialog.showConfirmDialog({
      title: "Hapus Paket Soal Resmi?",
      message: `Paket "${set.name}" (${set.questions.length} soal) akan dihapus permanen dari Cloud untuk semua pengguna.`,
      confirmText: "Hapus Permanen",
      cancelText: "Batal",
      tone: "danger",
    });
    if (!ok) return;

    try {
      await apiCall("DELETE", `?id=${encodeURIComponent(set.id)}`, { action: "delete_set", id: set.id });
      showBanner(`Paket "${set.name}" berhasil dihapus.`, "success");
      await loadAdminData({ silent: true });
    } catch (error) {
      showBanner(`Gagal menghapus: ${error.message}`, "error");
    }
  }

  /* ==================== NAV & EVENTS ==================== */

  function syncEmbeddedPracticeFrame() {
    if (!adminPracticeFrame.getAttribute("src")) return;
    try {
      adminPracticeFrame.contentWindow?.postMessage("refresh-bank", window.location.origin);
    } catch (_) {}
  }

  function switchSection(section) {
    const isReq = section === "requests";
    const isSets = section === "sets";
    const isPractice = section === "practice";

    navAdminRequests.classList.toggle("active", isReq);
    navAdminSets.classList.toggle("active", isSets);
    navAdminPractice.classList.toggle("active", isPractice);

    adminRequestsSection.classList.toggle("hidden", !isReq);
    adminSetsSection.classList.toggle("hidden", !isSets);
    adminPracticeSection.classList.toggle("hidden", !isPractice);
    adminKpiGrid.classList.toggle("hidden", isPractice);

    if (isPractice) {
      if (!adminPracticeFrame.getAttribute("src")) {
        adminPracticeFrame.src = "index.html?embed=1";
      } else {
        syncEmbeddedPracticeFrame();
      }
    }
  }

  adminLoginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    adminLoginError.classList.add("hidden");
    adminLoginSubmitBtn.disabled = true;
    try {
      const data = await apiCall("POST", "?action=login", {
        username: adminUsername.value.trim(),
        password: adminPassword.value,
      });
      showAppView(data.username);
      await loadAdminData({ silent: true });
    } catch (error) {
      adminLoginError.textContent = error.message;
      adminLoginError.classList.remove("hidden");
    } finally {
      adminLoginSubmitBtn.disabled = false;
    }
  });

  async function doLogout() {
    try { await apiCall("POST", "?action=logout"); } catch (_) {}
    adminPracticeFrame.removeAttribute("src");
    switchSection("requests");
    showLoginView();
  }

  adminLogoutBtn.addEventListener("click", doLogout);
  adminLogoutTopBtn.addEventListener("click", doLogout);
  navAdminRequests.addEventListener("click", () => switchSection("requests"));
  navAdminSets.addEventListener("click", () => switchSection("sets"));
  navAdminPractice.addEventListener("click", () => switchSection("practice"));
  adminRefreshBtn.addEventListener("click", () => {
    loadAdminData({ silent: false });
    syncEmbeddedPracticeFrame();
  });
  adminCreateSetBtn.addEventListener("click", () => openSetEditor(null));
  adminSetSearch.addEventListener("input", renderSets);

  document.querySelectorAll(".filter-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      requestFilter = btn.dataset.filter;
      document.querySelectorAll(".filter-pill").forEach((b) => b.classList.toggle("active", b === btn));
      renderRequests();
    });
  });

  adminRequestsList.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-ract]");
    if (!btn) return;
    const id = btn.dataset.id;
    const act = btn.dataset.ract;
    if (act === "preview") openReqPreview(id);
    if (act === "approve") approveRequest(id);
    if (act === "reject") rejectRequest(id);
    if (act === "delete") deleteRequestRecord(id);
  });

  adminSetsList.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-sact]");
    if (!btn) return;
    const id = btn.dataset.id;
    const act = btn.dataset.sact;
    const set = sets.find((s) => s.id === id);
    if (!set) return;
    if (act === "edit") openSetEditor(set);
    if (act === "download") downloadJsonFile(set.questions, `${set.name.replace(/[^a-z0-9-_]+/gi, "_")}.json`);
    if (act === "delete") deleteAdminSet(id);
  });

  closeAdminEditorBtn.addEventListener("click", closeSetEditor);
  cancelAdminEditorBtn.addEventListener("click", closeSetEditor);
  adminSetEditorModal.addEventListener("click", (e) => { if (e.target === adminSetEditorModal) closeSetEditor(); });
  saveAdminSetBtn.addEventListener("click", saveAdminSet);

  closeAdminReqPreviewBtn.addEventListener("click", closeReqPreview);
  adminReqPreviewModal.addEventListener("click", (e) => { if (e.target === adminReqPreviewModal) closeReqPreview(); });

  admFileInput.addEventListener("change", async (e) => {
    clearEditorMsg();
    const file = e.target.files[0];
    if (!file) return;
    try {
      const loaded = await readQuestionFile(file);
      draftQuestions = loaded;
      admFilePlaceholder.textContent = `${file.name} (${loaded.length} soal dimuat)`;
      if (!admSetName.value.trim()) admSetName.value = file.name.replace(/\.(json|csv)$/i, "");
      renderAdmDraftQuestions();
      showEditorMsg(`Berhasil memuat ${loaded.length} soal dari "${file.name}".`, "success");
    } catch (error) {
      showEditorMsg(`Gagal membaca file: ${error.message}`, "error");
    } finally {
      admFileInput.value = "";
    }
  });

  admToggleAddQBtn.addEventListener("click", () => openAdmQForm(-1));
  aqCancelItemBtn.addEventListener("click", closeAdmQForm);
  aqType.addEventListener("change", updateAqVisibility);
  aqChoiceCount.addEventListener("change", updateAqVisibility);

  aqImageInput.addEventListener("change", async () => {
    const file = aqImageInput.files[0];
    clearAdmDraftImage();
    if (!file) return;
    try {
      draftImage = await readImageFileAsDataUrl(file);
      aqImagePreview.src = draftImage;
      aqImagePreview.classList.remove("hidden");
      aqRemoveImageBtn.classList.remove("hidden");
    } catch (error) {
      showEditorMsg(error.message, "error");
    }
  });
  aqRemoveImageBtn.addEventListener("click", clearAdmDraftImage);

  admQuestionForm.addEventListener("submit", (e) => {
    e.preventDefault();
    clearEditorMsg();
    try {
      const count = Number(aqChoiceCount.value);
      const item = normalizeQuestion({
        type: aqType.value,
        question: aqQuestion.value,
        options: OPTION_KEYS.slice(0, count).map((k) => document.getElementById(`aqOpt${k}`).value),
        answer: aqType.value === "essay" ? aqReference.value : aqAnswer.value,
        image: draftImage,
        explanation: aqExplanation.value,
      });
      if (editingQIdx >= 0) {
        draftQuestions[editingQIdx] = item;
        showEditorMsg(`Butir soal #${editingQIdx + 1} diperbarui.`, "success");
      } else {
        draftQuestions.push(item);
        showEditorMsg(`Butir soal #${draftQuestions.length} ditambahkan.`, "success");
      }
      closeAdmQForm();
      renderAdmDraftQuestions();
    } catch (error) {
      showEditorMsg(error.message, "error");
    }
  });

  admQuestionList.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-qact]");
    if (!btn) return;
    const idx = Number(btn.dataset.idx);
    if (btn.dataset.qact === "edit") openAdmQForm(idx);
    if (btn.dataset.qact === "delete") {
      draftQuestions.splice(idx, 1);
      renderAdmDraftQuestions();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!adminReqPreviewModal.classList.contains("hidden")) closeReqPreview();
      else if (!adminSetEditorModal.classList.contains("hidden")) closeSetEditor();
    }
  });

  // Boot
  checkSession();
})();
