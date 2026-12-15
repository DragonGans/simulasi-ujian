const {
  getSupabaseConfig,
  getAdminCredentials,
  sendJson,
  parseBody,
  timingSafeMatch,
  createAdminToken,
  verifyAdminRequest,
  setAdminSessionCookie,
  clearAdminSessionCookie,
  sanitizeQuestionsArray,
  validateId,
  validateName,
  listQuestionSets,
  upsertQuestionSet,
  updateQuestionSet,
  deleteQuestionSet,
  listBankRequests,
  getBankRequestById,
  updateBankRequestStatus,
  deleteBankRequest,
} = require("./_lib/store");

function createSetId() {
  return `soal-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

async function handler(req, res) {
  const urlObj = new URL(req.url, "http://localhost");
  const action = String(urlObj.searchParams.get("action") || "").trim().toLowerCase();

  // Auth endpoints
  if (req.method === "POST" && action === "login") {
    const { username: expectedUser, password: expectedPass, secret } = getAdminCredentials();
    if (!expectedPass) {
      return sendJson(res, 503, { error: "ADMIN_PASSWORD atau BANK_PIN belum diatur di Environment Variables." });
    }
    const body = parseBody(req);
    const inputUser = String(body.username || "").trim();
    const inputPass = String(body.password || "").trim();
    if (!inputUser || !inputPass || !timingSafeMatch(inputUser, expectedUser) || !timingSafeMatch(inputPass, expectedPass)) {
      return sendJson(res, 401, { error: "Username atau password tidak sesuai." });
    }
    const token = createAdminToken(expectedUser, secret);
    setAdminSessionCookie(res, token);
    return sendJson(res, 200, { ok: true, username: expectedUser });
  }

  if (req.method === "POST" && action === "logout") {
    clearAdminSessionCookie(res);
    return sendJson(res, 200, { ok: true });
  }

  if (req.method === "GET" && action === "session") {
    const session = verifyAdminRequest(req);
    return sendJson(res, 200, {
      authenticated: session.ok,
      username: session.ok ? session.username : null,
      dbConfigured: Boolean(getSupabaseConfig()),
    });
  }

  // Protected endpoints require valid signed HttpOnly admin cookie
  const session = verifyAdminRequest(req);
  if (!session.ok) {
    return sendJson(res, 401, { error: "Sesi tidak valid atau sudah berakhir. Silakan login kembali." });
  }

  const config = getSupabaseConfig();
  if (!config) {
    return sendJson(res, 503, { error: "Database Supabase belum dikonfigurasi." });
  }

  try {
    if (req.method === "GET") {
      const [sets, requests] = await Promise.all([
        listQuestionSets(config),
        listBankRequests(config),
      ]);
      return sendJson(res, 200, { ok: true, sets, requests });
    }

    const body = parseBody(req);
    const bodyAction = String(body.action || action || "").trim().toLowerCase();

    if (req.method === "POST" && bodyAction === "create_set") {
      const name = validateName(body.name, "Nama paket soal");
      const questions = sanitizeQuestionsArray(body.questions);
      const now = new Date().toISOString();
      const saved = await upsertQuestionSet(config, {
        id: body.id ? validateId(body.id) : createSetId(),
        name,
        questions,
        createdAt: now,
        updatedAt: now,
      });
      return sendJson(res, 201, { ok: true, item: saved });
    }

    if ((req.method === "PUT" || req.method === "POST") && bodyAction === "update_set") {
      const id = validateId(body.id, "ID paket soal");
      const patch = { updatedAt: new Date().toISOString() };
      if (body.name !== undefined) patch.name = validateName(body.name, "Nama paket soal");
      if (body.questions !== undefined) patch.questions = sanitizeQuestionsArray(body.questions);
      const updated = await updateQuestionSet(config, id, patch);
      return sendJson(res, 200, { ok: true, item: updated });
    }

    if (req.method === "DELETE" && (!bodyAction || bodyAction === "delete_set")) {
      const id = validateId(urlObj.searchParams.get("id") || body.id, "ID paket soal");
      await deleteQuestionSet(config, id);
      return sendJson(res, 200, { ok: true, id });
    }

    if (req.method === "POST" && bodyAction === "approve_request") {
      const requestId = validateId(body.requestId, "ID permintaan");
      const reqItem = await getBankRequestById(config, requestId);
      if (!reqItem) {
        return sendJson(res, 404, { error: "Permintaan tidak ditemukan." });
      }
      if (reqItem.status !== "pending") {
        return sendJson(res, 400, { error: `Permintaan ini sudah berstatus ${reqItem.status}.` });
      }

      const now = new Date().toISOString();
      if (reqItem.action === "create") {
        const questions = sanitizeQuestionsArray(reqItem.proposedQuestions);
        const name = validateName(reqItem.proposedName || reqItem.targetSetName, "Nama paket soal");
        await upsertQuestionSet(config, {
          id: createSetId(),
          name,
          questions,
          createdAt: now,
          updatedAt: now,
        });
      } else if (reqItem.action === "update") {
        const targetId = validateId(reqItem.targetSetId, "ID paket soal");
        const questions = sanitizeQuestionsArray(reqItem.proposedQuestions);
        const name = validateName(reqItem.proposedName || reqItem.targetSetName, "Nama paket soal");
        await updateQuestionSet(config, targetId, { name, questions, updatedAt: now });
      } else if (reqItem.action === "delete") {
        const targetId = validateId(reqItem.targetSetId, "ID paket soal");
        await deleteQuestionSet(config, targetId);
      }

      const updatedReq = await updateBankRequestStatus(config, requestId, {
        status: "approved",
        adminNote: body.adminNote || "Disetujui oleh admin.",
      });
      return sendJson(res, 200, { ok: true, request: updatedReq });
    }

    if (req.method === "POST" && bodyAction === "reject_request") {
      const requestId = validateId(body.requestId, "ID permintaan");
      const reqItem = await getBankRequestById(config, requestId);
      if (!reqItem) {
        return sendJson(res, 404, { error: "Permintaan tidak ditemukan." });
      }
      if (reqItem.status !== "pending") {
        return sendJson(res, 400, { error: `Permintaan ini sudah berstatus ${reqItem.status}.` });
      }
      const updatedReq = await updateBankRequestStatus(config, requestId, {
        status: "rejected",
        adminNote: body.adminNote || "Ditolak oleh admin.",
      });
      return sendJson(res, 200, { ok: true, request: updatedReq });
    }

    if (req.method === "DELETE" && bodyAction === "delete_request") {
      const requestId = validateId(urlObj.searchParams.get("id") || body.requestId, "ID permintaan");
      await deleteBankRequest(config, requestId);
      return sendJson(res, 200, { ok: true, id: requestId });
    }

    return sendJson(res, 400, { error: "Aksi tidak dikenali." });
  } catch (error) {
    const status = /tidak ditemukan/i.test(error.message)
      ? 404
      : /tidak valid|harus diisi|minimal|maksimal|kosong|sudah berstatus/i.test(error.message)
        ? 400
        : 500;
    return sendJson(res, status, { error: error.message || "Terjadi kesalahan server." });
  }
}

handler.config = {
  api: {
    bodyParser: {
      sizeLimit: "4mb",
    },
  },
};

module.exports = handler;
