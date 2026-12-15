(() => {
  const S = window.AppShared;
  const dialog = S.initAppDialog();
  const {
    OPTION_KEYS,
    SELECTED_BANK_SET_KEY,
    USER_REQUEST_IDS_KEY,
    sanitizeText,
    normalizeQuestion,
    cloneQuestions,
    questionImageHtml,
    readQuestionFile,
    readImageFileAsDataUrl,
    formatDate,
    createQuestionSetId,
    loadLocalBankCache,
    saveLocalBankCache,
    loadLocalUserSets,
    saveLocalUserSets,
    downloadJsonFile,
  } = S;

  const bankCloudBadge = document.getElementById("bankCloudBadge");
  const tabOfficialBtn = document.getElementById("tabOfficialBtn");
  const tabLocalBtn = document.getElementById("tabLocalBtn");
  const tabMyRequestsBtn = document.getElementById("tabMyRequestsBtn");
  const officialCountPill = document.getElementById("officialCountPill");
  const localCountPill = document.getElementById("localCountPill");
  const myRequestsCountPill = document.getElementById("myRequestsCountPill");
  const officialBankSection = document.getElementById("officialBankSection");
  const localBankSection = document.getElementById("localBankSection");
  const myRequestsSection = document.getElementById("myRequestsSection");
  const refreshBankPageBtn = document.getElementById("refreshBankPageBtn");
  const openNewLocalBtn = document.getElementById("openNewLocalBtn");
  const openNewRequestBtn = document.getElementById("openNewRequestBtn");
  const quickLocalFileInput = document.getElementById("quickLocalFileInput");
  const bankPageBanner = document.getElementById("bankPageBanner");
  const bankSearchInput = document.getElementById("bankSearchInput");
  const officialBankList = document.getElementById("officialBankList");
  const localBankList = document.getElementById("localBankList");
  const myRequestsList = document.getElementById("myRequestsList");

  // Preview Modal
  const previewModal = document.getElementById("previewModal");
  const previewModalTitle = document.getElementById("previewModalTitle");
  const previewModalMeta = document.getElementById("previewModalMeta");
  const previewQuestionList = document.getElementById("previewQuestionList");
  const closePreviewModalBtn = document.getElementById("closePreviewModalBtn");
  const closePreviewFooterBtn = document.getElementById("closePreviewFooterBtn");
  const useFromPreviewBtn = document.getElementById("useFromPreviewBtn");

  // Unified Editor Modal
  const requestEditorModal = document.getElementById("requestEditorModal");
  const requestModalTitle = document.getElementById("requestModalTitle");
  const requestModalSubtitle = document.getElementById("requestModalSubtitle");
  const cloudMetaFields = document.getElementById("cloudMetaFields");
  const closeRequestModalBtn = document.getElementById("closeRequestModalBtn");
  const cancelRequestModalBtn = document.getElementById("cancelRequestModalBtn");
  const submitRequestBtn = document.getElementById("submitRequestBtn");
  const reqSetName = document.getElementById("reqSetName");
  const reqRequesterName = document.getElementById("reqRequesterName");
  const reqNote = document.getElementById("reqNote");
  const reqFileInput = document.getElementById("reqFileInput");
  const reqFilePlaceholder = document.getElementById("reqFilePlaceholder");
  const reqEditorMessage = document.getElementById("reqEditorMessage");
  const reqQuestionCount = document.getElementById("reqQuestionCount");
  const reqQuestionList = document.getElementById("reqQuestionList");
  const toggleAddQuestionFormBtn = document.getElementById("toggleAddQuestionFormBtn");
  const reqQuestionForm = document.getElementById("reqQuestionForm");
  const reqQuestionFormTitle = document.getElementById("reqQuestionFormTitle");
  const rqType = document.getElementById("rqType");
  const rqChoiceCount = document.getElementById("rqChoiceCount");
  const rqChoiceCountWrap = document.getElementById("rqChoiceCountWrap");
  const rqQuestion = document.getElementById("rqQuestion");
  const rqImageInput = document.getElementById("rqImageInput");
  const rqImagePreview = document.getElementById("rqImagePreview");
  const rqRemoveImageBtn = document.getElementById("rqRemoveImageBtn");
  const rqChoicesWrap = document.getElementById("rqChoicesWrap");
  const rqEssayWrap = document.getElementById("rqEssayWrap");
  const rqAnswer = document.getElementById("rqAnswer");
  const rqReference = document.getElementById("rqReference");
  const rqExplanation = document.getElementById("rqExplanation");
  const rqCancelItemBtn = document.getElementById("rqCancelItemBtn");

  let officialSets = [];
  let localSets = [];
  let myRequests = [];
  let previewSetId = null;

  // Editor state: "create" | "update" | "local-create" | "local-edit"
  let editorMode = "create";
  let editorTargetSetId = null;
  let draftQuestions = [];
  let editingQuestionIndex = -1;
  let draftImage = "";

  function showBanner(msg, type = "success") {
    bankPageBanner.textContent = msg;
    bankPageBanner.className = `upload-message ${type}`;
  }

  function showReqMsg(msg, type = "success") {
    reqEditorMessage.textContent = msg;
    reqEditorMessage.className = `upload-message ${type}`;
  }

  function clearReqMsg() {
    reqEditorMessage.textContent = "";
    reqEditorMessage.className = "upload-message hidden";
  }

  function getSavedRequestIds() {
    try {
      const parsed = JSON.parse(localStorage.getItem(USER_REQUEST_IDS_KEY) || "[]");
      return Array.isArray(parsed) ? parsed.filter((v) => typeof v === "string") : [];
    } catch (_) {
      return [];
    }
  }

  function saveRequestId(id) {
    const ids = getSavedRequestIds().filter((x) => x !== id);
    ids.unshift(id);
    localStorage.setItem(USER_REQUEST_IDS_KEY, JSON.stringify(ids.slice(0, 40)));
  }

  function updateCloudBadge(isCloud, label) {
    bankCloudBadge.classList.toggle("is-cloud", isCloud);
    const span = bankCloudBadge.querySelector("span");
    if (span) span.textContent = label;
  }

  /* ==================== LOAD DATA ==================== */

  async function loadOfficialBank({ silent = true } = {}) {
    refreshBankPageBtn.disabled = true;
    try {
      const res = await fetch("/api/bank", { cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (res.ok && data && data.configured && Array.isArray(data.items)) {
        officialSets = data.items;
        saveLocalBankCache(officialSets);
        updateCloudBadge(true, `Cloud (${officialSets.length}) · Lokal (${localSets.length})`);
        if (!silent) showBanner(`Daftar Bank Soal diperbarui (${officialSets.length} paket Cloud).`, "success");
      } else {
        updateCloudBadge(false, `Lokal (${localSets.length} paket)`);
        if (!silent && data?.error) showBanner(data.error, "error");
      }
    } catch (_) {
      updateCloudBadge(false, `Offline · Lokal (${localSets.length})`);
      if (!silent) showBanner("Gagal terhubung ke server. Menampilkan cache lokal.", "error");
    } finally {
      refreshBankPageBtn.disabled = false;
      renderOfficialBank();
    }
  }

  async function loadMyRequests() {
    const ids = getSavedRequestIds();
    if (!ids.length) {
      myRequests = [];
      renderMyRequests();
      return;
    }
    try {
      const res = await fetch(`/api/requests?ids=${encodeURIComponent(ids.join(","))}`, { cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (res.ok && data && Array.isArray(data.items)) {
        myRequests = data.items;
      }
    } catch (_) {}
    renderMyRequests();
  }

  /* ==================== RENDER OFFICIAL CLOUD BANK ==================== */

  function renderOfficialBank() {
    officialCountPill.textContent = officialSets.length;
    const query = bankSearchInput.value.trim().toLowerCase();
    const filtered = officialSets.filter((item) => !query || item.name.toLowerCase().includes(query));
    officialBankList.innerHTML = "";

    if (!officialSets.length) {
      officialBankList.innerHTML = `
        <div class="bank-empty">
          <span class="empty-art" aria-hidden="true"><i data-icon="cloud"></i></span>
          <strong>Belum ada paket soal di Cloud.</strong>
          <p>Klik <strong>Ajukan ke Cloud</strong> atau upload dulu di tab <strong>Soal Lokal</strong> lalu kirim ke Cloud.</p>
        </div>
      `;
      window.renderIcons(officialBankList);
      return;
    }

    if (!filtered.length) {
      officialBankList.innerHTML = `<div class="bank-empty"><p>Tidak ada paket soal Cloud yang cocok dengan "<strong>${sanitizeText(query)}</strong>".</p></div>`;
      return;
    }

    const activeId = localStorage.getItem(SELECTED_BANK_SET_KEY);
    filtered.forEach((set) => {
      const essayCount = set.questions.filter((q) => q.type === "essay").length;
      const mcCount = set.questions.length - essayCount;
      const card = document.createElement("article");
      card.className = `bank-page-card${set.id === activeId ? " is-active-set" : ""}`;
      card.innerHTML = `
        <div class="bpc-header">
          <div>
            <h3>${sanitizeText(set.name)}</h3>
            <p class="bpc-meta">${set.questions.length} soal (${mcCount} PG${essayCount ? `, ${essayCount} Esai` : ""}) &middot; Update ${formatDate(set.updatedAt)}</p>
          </div>
          ${set.id === activeId ? '<span class="active-chip">Terpilih</span>' : '<span class="source-badge is-cloud">Cloud</span>'}
        </div>
        <div class="bpc-actions">
          <button type="button" class="primary small-button" data-act="use" data-id="${sanitizeText(set.id)}"><i data-icon="play"></i>Gunakan di Dashboard</button>
          <button type="button" class="secondary small-button" data-act="preview" data-id="${sanitizeText(set.id)}"><i data-icon="eye"></i>Pratinjau</button>
          <button type="button" class="secondary small-button" data-act="req-edit" data-id="${sanitizeText(set.id)}"><i data-icon="edit"></i>Ajukan Edit</button>
          <button type="button" class="danger small-button" data-act="req-delete" data-id="${sanitizeText(set.id)}"><i data-icon="trash"></i>Ajukan Hapus</button>
        </div>
      `;
      officialBankList.appendChild(card);
    });
    window.renderIcons(officialBankList);
  }

  /* ==================== RENDER LOCAL DEVICE BANK ==================== */

  function renderLocalBank() {
    localCountPill.textContent = localSets.length;
    localBankList.innerHTML = "";

    if (!localSets.length) {
      localBankList.innerHTML = `
        <div class="bank-empty">
          <span class="empty-art" aria-hidden="true"><i data-icon="upload"></i></span>
          <strong>Belum ada Soal Lokal di perangkat ini.</strong>
          <p>Klik <strong>Upload Lokal</strong> atau <strong>Impor Cepat JSON / CSV</strong> untuk langsung menyimpan soal di browser dan memakainya di Dashboard. Nanti bisa langsung di-<em>Upload ke Cloud</em> kapan saja.</p>
        </div>
      `;
      window.renderIcons(localBankList);
      return;
    }

    const activeId = localStorage.getItem(SELECTED_BANK_SET_KEY);
    localSets.forEach((set) => {
      const essayCount = set.questions.filter((q) => q.type === "essay").length;
      const mcCount = set.questions.length - essayCount;
      const card = document.createElement("article");
      card.className = `bank-page-card${set.id === activeId ? " is-active-set" : ""}`;
      card.innerHTML = `
        <div class="bpc-header">
          <div>
            <h3>${sanitizeText(set.name)}</h3>
            <p class="bpc-meta">${set.questions.length} soal (${mcCount} PG${essayCount ? `, ${essayCount} Esai` : ""}) &middot; Lokal &middot; ${formatDate(set.updatedAt)}</p>
          </div>
          ${set.id === activeId ? '<span class="active-chip">Terpilih</span>' : '<span class="source-badge is-local">Lokal</span>'}
        </div>
        <div class="bpc-actions">
          <button type="button" class="primary small-button" data-lact="use" data-id="${sanitizeText(set.id)}"><i data-icon="play"></i>Gunakan</button>
          <button type="button" class="study-btn small-button" data-lact="upcloud" data-id="${sanitizeText(set.id)}"><i data-icon="cloud"></i>Upload ke Cloud</button>
          <button type="button" class="secondary small-button" data-lact="preview" data-id="${sanitizeText(set.id)}"><i data-icon="eye"></i>Pratinjau</button>
          <button type="button" class="secondary small-button" data-lact="edit" data-id="${sanitizeText(set.id)}"><i data-icon="edit"></i>Edit</button>
          <button type="button" class="secondary small-button" data-lact="download" data-id="${sanitizeText(set.id)}"><i data-icon="download"></i>JSON</button>
          <button type="button" class="danger small-button" data-lact="delete" data-id="${sanitizeText(set.id)}"><i data-icon="trash"></i>Hapus</button>
        </div>
      `;
      localBankList.appendChild(card);
    });
    window.renderIcons(localBankList);
  }

  async function deleteLocalSet(setId) {
    const set = localSets.find((s) => s.id === setId);
    if (!set) return;
    const ok = await dialog.showConfirmDialog({
      title: "Hapus Soal Lokal?",
      message: `Paket lokal "${set.name}" akan dihapus dari penyimpanan browser perangkat ini.`,
      confirmText: "Hapus",
      cancelText: "Batal",
      tone: "danger",
    });
    if (!ok) return;
    localSets = localSets.filter((s) => s.id !== setId);
    saveLocalUserSets(localSets);
    if (localStorage.getItem(SELECTED_BANK_SET_KEY) === setId) {
      localStorage.removeItem(SELECTED_BANK_SET_KEY);
    }
    renderLocalBank();
    showBanner(`Paket lokal "${set.name}" dihapus.`, "success");
  }

  /* ==================== RENDER MY REQUESTS ==================== */

  function actionBadgeHtml(action) {
    if (action === "create") return '<span class="req-action-badge act-create">Tambah Paket Baru</span>';
    if (action === "update") return '<span class="req-action-badge act-update">Edit Paket</span>';
    return '<span class="req-action-badge act-delete">Hapus Paket</span>';
  }

  function statusBadgeHtml(status) {
    if (status === "approved") return '<span class="req-status-badge st-approved">Disetujui</span>';
    if (status === "rejected") return '<span class="req-status-badge st-rejected">Ditolak</span>';
    return '<span class="req-status-badge st-pending">Menunggu Persetujuan</span>';
  }

  function renderMyRequests() {
    myRequestsCountPill.textContent = myRequests.length;
    myRequestsList.innerHTML = "";

    if (!myRequests.length) {
      myRequestsList.innerHTML = `
        <div class="bank-empty">
          <span class="empty-art" aria-hidden="true"><i data-icon="inbox"></i></span>
          <strong>Belum ada pengajuan Cloud dari browser ini.</strong>
          <p>Setiap permintaan tambah, upload dari lokal ke Cloud, edit, atau hapus soal akan tampil statusnya di sini.</p>
        </div>
      `;
      window.renderIcons(myRequestsList);
      return;
    }

    myRequests.forEach((req) => {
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
        <h4>${sanitizeText(req.proposedName || req.targetSetName)}${req.questionCount != null ? ` (${req.questionCount} soal)` : ""}</h4>
        <p class="request-meta">Pengusul: <strong>${sanitizeText(req.requesterName)}</strong>${req.note ? ` &middot; Catatan: ${sanitizeText(req.note)}` : ""}</p>
        ${req.adminNote ? `<div class="request-admin-note"><strong>Catatan Peninjau:</strong> ${sanitizeText(req.adminNote)}</div>` : ""}
      `;
      myRequestsList.appendChild(card);
    });
  }

  /* ==================== PREVIEW MODAL ==================== */

  function openPreview(set) {
    if (!set) return;
    previewSetId = set.id;
    previewModalTitle.textContent = set.name;
    previewModalMeta.textContent = `${set.questions.length} soal · Diperbarui ${formatDate(set.updatedAt)}`;
    previewQuestionList.innerHTML = set.questions
      .map((q, idx) => {
        const opts =
          q.type === "essay"
            ? `<p class="preview-essay-tag">Jenis: Esai</p>`
            : `<ul class="preview-options">${q.options
                .map((opt, i) => `<li><strong>${OPTION_KEYS[i]}.</strong> ${sanitizeText(opt)}</li>`)
                .join("")}</ul>`;
        return `
          <div class="preview-q-item">
            <h4>Soal ${idx + 1}</h4>
            <p class="preserve-lines">${sanitizeText(q.question)}</p>
            ${questionImageHtml(q)}
            ${opts}
          </div>
        `;
      })
      .join("");
    previewModal.classList.remove("hidden");
  }

  function closePreview() {
    previewModal.classList.add("hidden");
    previewSetId = null;
  }

  function useSetInDashboard(setId) {
    localStorage.setItem(SELECTED_BANK_SET_KEY, setId);
    window.location.href = "index.html";
  }

  /* ==================== UNIFIED EDITOR MODAL ==================== */

  function updateRqFormVisibility() {
    const essay = rqType.value === "essay";
    const count = Number(rqChoiceCount.value);
    rqChoiceCountWrap.classList.toggle("hidden", essay);
    rqChoicesWrap.classList.toggle("hidden", essay);
    rqEssayWrap.classList.toggle("hidden", !essay);
    OPTION_KEYS.forEach((key, idx) => {
      const input = document.getElementById(`rqOpt${key}`);
      input.closest(".field").classList.toggle("hidden", idx >= count);
      input.disabled = essay || idx >= count;
      input.required = !input.disabled;
    });
    const prev = rqAnswer.value;
    const keys = OPTION_KEYS.slice(0, count);
    rqAnswer.replaceChildren(...keys.map((k) => new Option(k, k)));
    rqAnswer.value = keys.includes(prev) ? prev : "A";
    rqAnswer.disabled = essay;
  }

  function clearDraftImage() {
    draftImage = "";
    rqImageInput.value = "";
    rqImagePreview.removeAttribute("src");
    rqImagePreview.classList.add("hidden");
    rqRemoveImageBtn.classList.add("hidden");
  }

  function openQuestionInlineForm(index = -1) {
    editingQuestionIndex = index;
    reqQuestionForm.classList.remove("hidden");
    reqQuestionForm.reset();
    clearDraftImage();

    if (index >= 0 && draftQuestions[index]) {
      const q = draftQuestions[index];
      reqQuestionFormTitle.textContent = `Edit Butir Soal #${index + 1}`;
      rqType.value = q.type === "essay" ? "essay" : "multiple-choice";
      if (q.type !== "essay") rqChoiceCount.value = String(q.options.length);
      updateRqFormVisibility();
      rqQuestion.value = q.question;
      rqExplanation.value = q.explanation || "";
      if (q.type === "essay") {
        rqReference.value = q.answer || "";
      } else {
        q.options.forEach((opt, i) => {
          document.getElementById(`rqOpt${OPTION_KEYS[i]}`).value = opt;
        });
        rqAnswer.value = q.answer;
      }
      if (q.image) {
        draftImage = q.image;
        rqImagePreview.src = q.image;
        rqImagePreview.classList.remove("hidden");
        rqRemoveImageBtn.classList.remove("hidden");
      }
    } else {
      reqQuestionFormTitle.textContent = "Tambah Butir Soal Baru";
      rqType.value = "multiple-choice";
      rqChoiceCount.value = "4";
      updateRqFormVisibility();
    }
    rqQuestion.focus();
  }

  function closeQuestionInlineForm() {
    editingQuestionIndex = -1;
    reqQuestionForm.classList.add("hidden");
    reqQuestionForm.reset();
    clearDraftImage();
  }

  function renderDraftQuestions() {
    reqQuestionCount.textContent = draftQuestions.length;
    reqQuestionList.innerHTML = "";
    if (!draftQuestions.length) {
      reqQuestionList.innerHTML = `<p class="empty-draft-hint">Belum ada butir soal. Upload file JSON/CSV di atas atau klik <strong>Tambah Butir Soal</strong>.</p>`;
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
      reqQuestionList.appendChild(row);
    });
  }

  function openEditorModal(mode, sourceSet = null) {
    editorMode = mode;
    editorTargetSetId = sourceSet ? sourceSet.id : null;
    clearReqMsg();
    closeQuestionInlineForm();
    reqFileInput.value = "";
    reqFilePlaceholder.textContent = "Opsional — bisa juga tambah/edit soal satu per satu di bawah";
    reqNote.value = "";

    const isLocalMode = mode === "local-create" || mode === "local-edit";
    cloudMetaFields.classList.toggle("hidden", isLocalMode);

    if (mode === "local-create") {
      requestModalTitle.textContent = "Upload / Buat Soal Lokal";
      requestModalSubtitle.textContent = "Tersimpan langsung di browser perangkat ini dan langsung bisa dipakai di Dashboard. Nanti bisa di-Upload ke Cloud kapan saja.";
      submitRequestBtn.innerHTML = '<i data-icon="save"></i>Simpan ke Soal Lokal';
      reqSetName.value = "";
      draftQuestions = [];
    } else if (mode === "local-edit" && sourceSet) {
      requestModalTitle.textContent = `Edit Soal Lokal: ${sourceSet.name}`;
      requestModalSubtitle.textContent = "Perubahan langsung tersimpan di browser perangkat ini.";
      submitRequestBtn.innerHTML = '<i data-icon="save"></i>Simpan Perubahan Lokal';
      reqSetName.value = sourceSet.name;
      draftQuestions = cloneQuestions(sourceSet.questions);
    } else if (mode === "update" && sourceSet) {
      requestModalTitle.textContent = `Ajukan Edit Cloud: ${sourceSet.name}`;
      requestModalSubtitle.textContent = "Ubah nama, ganti file, atau edit butir soal lalu kirim ke peninjauan Cloud.";
      submitRequestBtn.innerHTML = '<i data-icon="send"></i>Kirim Pengajuan Edit';
      reqSetName.value = sourceSet.name;
      draftQuestions = cloneQuestions(sourceSet.questions);
    } else {
      // mode === "create" (either fresh or from local "Upload ke Cloud"!)
      requestModalTitle.textContent = sourceSet ? `Upload ke Cloud: ${sourceSet.name}` : "Ajukan Paket Soal ke Cloud";
      requestModalSubtitle.textContent = "Paket soal akan dikirim ke antrean persetujuan agar tersedia lintas perangkat di Bank Soal Cloud.";
      submitRequestBtn.innerHTML = '<i data-icon="cloud"></i>Kirim ke Cloud (Minta Approval)';
      reqSetName.value = sourceSet ? sourceSet.name : "";
      draftQuestions = sourceSet ? cloneQuestions(sourceSet.questions) : [];
      editorTargetSetId = null;
    }

    window.renderIcons(submitRequestBtn);
    renderDraftQuestions();
    requestEditorModal.classList.remove("hidden");
    reqSetName.focus();
  }

  function closeEditorModal() {
    requestEditorModal.classList.add("hidden");
    closeQuestionInlineForm();
  }

  async function submitDeleteRequest(setId) {
    const set = officialSets.find((s) => s.id === setId);
    if (!set) return;

    const reason = await dialog.showPromptDialog({
      title: `Ajukan Hapus "${set.name}"?`,
      message: "Paket soal Cloud tidak langsung terhapus — permintaan akan dikirim ke peninjauan terlebih dahulu. Tuliskan alasan penghapusan:",
      inputLabel: "Alasan penghapusan",
      inputPlaceholder: "Contoh: Paket duplikat / soal sudah kedaluwarsa",
      confirmText: "Kirim Pengajuan Hapus",
      tone: "danger",
    });
    if (reason === null) return;

    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "delete",
          targetSetId: set.id,
          requesterName: reqRequesterName.value.trim() || "Pengguna",
          note: reason.trim(),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || `Server error (${res.status})`);
      if (data?.request?.id) saveRequestId(data.request.id);
      showBanner(`Pengajuan hapus "${set.name}" berhasil dikirim dan menunggu persetujuan.`, "success");
      await loadMyRequests();
    } catch (error) {
      showBanner(`Gagal mengirim pengajuan hapus: ${error.message}`, "error");
    }
  }

  async function handleEditorSubmit() {
    clearReqMsg();
    const proposedName = reqSetName.value.trim();
    if (!proposedName) {
      showReqMsg("Nama paket soal wajib diisi.", "error");
      return;
    }
    if (!draftQuestions.length) {
      showReqMsg("Tambahkan minimal 1 butir soal terlebih dahulu.", "error");
      return;
    }

    // Local save path
    if (editorMode === "local-create" || editorMode === "local-edit") {
      const now = new Date().toISOString();
      if (editorMode === "local-edit" && editorTargetSetId) {
        const target = localSets.find((s) => s.id === editorTargetSetId);
        if (target) {
          target.name = proposedName;
          target.questions = cloneQuestions(draftQuestions);
          target.updatedAt = now;
        }
      } else {
        const newLocal = {
          id: `lokal-${createQuestionSetId()}`,
          name: proposedName,
          questions: cloneQuestions(draftQuestions),
          createdAt: now,
          updatedAt: now,
        };
        localSets.unshift(newLocal);
      }

      if (!saveLocalUserSets(localSets)) {
        showReqMsg("Gagal menyimpan lokal — penyimpanan browser mungkin penuh.", "error");
        return;
      }

      closeEditorModal();
      renderLocalBank();
      switchTab("local");
      showBanner(`Paket lokal "${proposedName}" (${draftQuestions.length} soal) tersimpan! Bisa langsung dipakai di Dashboard atau di-Upload ke Cloud.`, "success");
      return;
    }

    // Cloud request path ("create" or "update")
    submitRequestBtn.disabled = true;
    try {
      const payload = {
        action: editorMode,
        targetSetId: editorTargetSetId,
        proposedName,
        proposedQuestions: draftQuestions,
        requesterName: reqRequesterName.value.trim() || "Pengguna",
        note: reqNote.value.trim(),
      };
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || `Server error (${res.status})`);
      if (data?.request?.id) saveRequestId(data.request.id);

      closeEditorModal();
      showBanner(
        editorMode === "create"
          ? `Pengajuan upload ke Cloud "${proposedName}" (${draftQuestions.length} soal) berhasil dikirim! Menunggu persetujuan.`
          : `Pengajuan edit Cloud "${proposedName}" berhasil dikirim! Menunggu persetujuan.`,
        "success",
      );
      await loadMyRequests();
      switchTab("requests");
    } catch (error) {
      showReqMsg(`Gagal mengirim pengajuan: ${error.message}`, "error");
    } finally {
      submitRequestBtn.disabled = false;
    }
  }

  /* ==================== TABS & EVENTS ==================== */

  function switchTab(tab) {
    const isOfficial = tab === "official";
    const isLocal = tab === "local";
    const isReq = tab === "requests";

    tabOfficialBtn.classList.toggle("active", isOfficial);
    tabOfficialBtn.setAttribute("aria-selected", String(isOfficial));
    tabLocalBtn.classList.toggle("active", isLocal);
    tabLocalBtn.setAttribute("aria-selected", String(isLocal));
    tabMyRequestsBtn.classList.toggle("active", isReq);
    tabMyRequestsBtn.setAttribute("aria-selected", String(isReq));

    officialBankSection.classList.toggle("hidden", !isOfficial);
    localBankSection.classList.toggle("hidden", !isLocal);
    myRequestsSection.classList.toggle("hidden", !isReq);

    if (isReq) loadMyRequests();
  }

  tabOfficialBtn.addEventListener("click", () => switchTab("official"));
  tabLocalBtn.addEventListener("click", () => switchTab("local"));
  tabMyRequestsBtn.addEventListener("click", () => switchTab("requests"));
  bankSearchInput.addEventListener("input", renderOfficialBank);

  refreshBankPageBtn.addEventListener("click", () => {
    localSets = loadLocalUserSets();
    renderLocalBank();
    loadOfficialBank({ silent: false });
    loadMyRequests();
  });

  openNewLocalBtn.addEventListener("click", () => openEditorModal("local-create"));
  openNewRequestBtn.addEventListener("click", () => openEditorModal("create"));

  quickLocalFileInput.addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const loaded = await readQuestionFile(file);
      const now = new Date().toISOString();
      const name = file.name.replace(/\.(json|csv)$/i, "");
      localSets.unshift({
        id: `lokal-${createQuestionSetId()}`,
        name,
        questions: loaded,
        createdAt: now,
        updatedAt: now,
      });
      if (!saveLocalUserSets(localSets)) {
        localSets.shift();
        throw new Error("Penyimpanan browser penuh.");
      }
      renderLocalBank();
      showBanner(`File "${file.name}" (${loaded.length} soal) tersimpan di Soal Lokal! Langsung bisa dipakai di Dashboard atau di-Upload ke Cloud.`, "success");
    } catch (error) {
      showBanner(`Gagal impor lokal: ${error.message}`, "error");
    } finally {
      quickLocalFileInput.value = "";
    }
  });

  officialBankList.addEventListener("click", (event) => {
    const btn = event.target.closest("button[data-act]");
    if (!btn) return;
    const id = btn.dataset.id;
    const act = btn.dataset.act;
    const set = officialSets.find((s) => s.id === id);
    if (act === "use") useSetInDashboard(id);
    if (act === "preview") openPreview(set);
    if (act === "req-edit" && set) openEditorModal("update", set);
    if (act === "req-delete") submitDeleteRequest(id);
  });

  localBankList.addEventListener("click", (event) => {
    const btn = event.target.closest("button[data-lact]");
    if (!btn) return;
    const id = btn.dataset.id;
    const act = btn.dataset.lact;
    const set = localSets.find((s) => s.id === id);
    if (!set) return;
    if (act === "use") useSetInDashboard(id);
    if (act === "upcloud") openEditorModal("create", set);
    if (act === "preview") openPreview(set);
    if (act === "edit") openEditorModal("local-edit", set);
    if (act === "download") downloadJsonFile(set.questions, `${set.name.replace(/[^a-z0-9-_]+/gi, "_")}.json`);
    if (act === "delete") deleteLocalSet(id);
  });

  closePreviewModalBtn.addEventListener("click", closePreview);
  closePreviewFooterBtn.addEventListener("click", closePreview);
  useFromPreviewBtn.addEventListener("click", () => {
    if (previewSetId) useSetInDashboard(previewSetId);
  });
  previewModal.addEventListener("click", (e) => {
    if (e.target === previewModal) closePreview();
  });

  closeRequestModalBtn.addEventListener("click", closeEditorModal);
  cancelRequestModalBtn.addEventListener("click", closeEditorModal);
  requestEditorModal.addEventListener("click", (e) => {
    if (e.target === requestEditorModal) closeEditorModal();
  });
  submitRequestBtn.addEventListener("click", handleEditorSubmit);

  reqFileInput.addEventListener("change", async (e) => {
    clearReqMsg();
    const file = e.target.files[0];
    if (!file) return;
    try {
      const loaded = await readQuestionFile(file);
      draftQuestions = loaded;
      reqFilePlaceholder.textContent = `${file.name} (${loaded.length} soal dimuat)`;
      if (!reqSetName.value.trim()) {
        reqSetName.value = file.name.replace(/\.(json|csv)$/i, "");
      }
      renderDraftQuestions();
      showReqMsg(`Berhasil memuat ${loaded.length} soal dari "${file.name}".`, "success");
    } catch (error) {
      showReqMsg(`Gagal membaca file: ${error.message}`, "error");
    } finally {
      reqFileInput.value = "";
    }
  });

  toggleAddQuestionFormBtn.addEventListener("click", () => openQuestionInlineForm(-1));
  rqCancelItemBtn.addEventListener("click", closeQuestionInlineForm);
  rqType.addEventListener("change", updateRqFormVisibility);
  rqChoiceCount.addEventListener("change", updateRqFormVisibility);

  rqImageInput.addEventListener("change", async () => {
    const file = rqImageInput.files[0];
    clearDraftImage();
    if (!file) return;
    try {
      draftImage = await readImageFileAsDataUrl(file);
      rqImagePreview.src = draftImage;
      rqImagePreview.classList.remove("hidden");
      rqRemoveImageBtn.classList.remove("hidden");
    } catch (error) {
      showReqMsg(error.message, "error");
    }
  });
  rqRemoveImageBtn.addEventListener("click", clearDraftImage);

  reqQuestionForm.addEventListener("submit", (e) => {
    e.preventDefault();
    clearReqMsg();
    try {
      const count = Number(rqChoiceCount.value);
      const item = normalizeQuestion({
        type: rqType.value,
        question: rqQuestion.value,
        options: OPTION_KEYS.slice(0, count).map((k) => document.getElementById(`rqOpt${k}`).value),
        answer: rqType.value === "essay" ? rqReference.value : rqAnswer.value,
        image: draftImage,
        explanation: rqExplanation.value,
      });
      if (editingQuestionIndex >= 0) {
        draftQuestions[editingQuestionIndex] = item;
        showReqMsg(`Butir soal #${editingQuestionIndex + 1} diperbarui.`, "success");
      } else {
        draftQuestions.push(item);
        showReqMsg(`Butir soal #${draftQuestions.length} ditambahkan.`, "success");
      }
      closeQuestionInlineForm();
      renderDraftQuestions();
    } catch (error) {
      showReqMsg(error.message, "error");
    }
  });

  reqQuestionList.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-qact]");
    if (!btn) return;
    const idx = Number(btn.dataset.idx);
    if (btn.dataset.qact === "edit") openQuestionInlineForm(idx);
    if (btn.dataset.qact === "delete") {
      draftQuestions.splice(idx, 1);
      renderDraftQuestions();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!previewModal.classList.contains("hidden")) closePreview();
      else if (!requestEditorModal.classList.contains("hidden")) closeEditorModal();
    }
  });

  // Boot
  officialSets = loadLocalBankCache();
  localSets = loadLocalUserSets();
  renderOfficialBank();
  renderLocalBank();
  loadOfficialBank({ silent: true });
  loadMyRequests();
})();
