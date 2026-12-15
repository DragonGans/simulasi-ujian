const {
  getSupabaseConfig,
  sendJson,
  parseBody,
  sanitizeQuestionsArray,
  validateId,
  validateName,
  getQuestionSetById,
  createBankRequest,
  listBankRequests,
} = require("./_lib/store");

function createRequestId() {
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

async function handler(req, res) {
  const config = getSupabaseConfig();
  if (!config) {
    return sendJson(res, 503, {
      configured: false,
      error: "Database cloud belum dikonfigurasi.",
    });
  }

  try {
    if (req.method === "GET") {
      const urlObj = new URL(req.url, "http://localhost");
      const rawIds = String(urlObj.searchParams.get("ids") || "").trim();
      if (!rawIds) {
        return sendJson(res, 200, { configured: true, items: [] });
      }
      const ids = rawIds.split(",").map((v) => v.trim()).filter(Boolean);
      const items = await listBankRequests(config, { ids });
      // Return lightweight tracking info for user's own submitted requests
      const summary = items.map((item) => ({
        id: item.id,
        action: item.action,
        targetSetName: item.targetSetName,
        proposedName: item.proposedName,
        questionCount: Array.isArray(item.proposedQuestions) ? item.proposedQuestions.length : null,
        requesterName: item.requesterName,
        note: item.note,
        status: item.status,
        adminNote: item.adminNote,
        createdAt: item.createdAt,
        reviewedAt: item.reviewedAt,
      }));
      return sendJson(res, 200, { configured: true, items: summary });
    }

    if (req.method === "POST") {
      const body = parseBody(req);
      const action = String(body.action || "").trim().toLowerCase();
      if (!["create", "update", "delete"].includes(action)) {
        return sendJson(res, 400, { error: "Jenis pengajuan harus create, update, atau delete." });
      }

      const requesterName = String(body.requesterName || "Pengguna").trim().slice(0, 80) || "Pengguna";
      const note = String(body.note || "").trim().slice(0, 500);
      const now = new Date().toISOString();

      let targetSetId = null;
      let targetSetName = "";
      let proposedName = null;
      let proposedQuestions = null;

      if (action === "create") {
        proposedName = validateName(body.proposedName, "Nama paket soal");
        targetSetName = proposedName;
        proposedQuestions = sanitizeQuestionsArray(body.proposedQuestions);
      } else if (action === "update") {
        targetSetId = validateId(body.targetSetId, "ID paket soal");
        const existing = await getQuestionSetById(config, targetSetId);
        if (!existing) {
          return sendJson(res, 404, { error: "Paket soal yang ingin diubah tidak ditemukan." });
        }
        targetSetName = existing.name;
        proposedName = validateName(body.proposedName || existing.name, "Nama paket soal");
        proposedQuestions = body.proposedQuestions
          ? sanitizeQuestionsArray(body.proposedQuestions)
          : existing.questions;
      } else if (action === "delete") {
        targetSetId = validateId(body.targetSetId, "ID paket soal");
        const existing = await getQuestionSetById(config, targetSetId);
        if (!existing) {
          return sendJson(res, 404, { error: "Paket soal yang ingin dihapus tidak ditemukan." });
        }
        targetSetName = existing.name;
      }

      const saved = await createBankRequest(config, {
        id: createRequestId(),
        action,
        targetSetId,
        targetSetName,
        proposedName,
        proposedQuestions,
        requesterName,
        note,
        createdAt: now,
      });

      return sendJson(res, 201, {
        ok: true,
        request: {
          id: saved.id,
          action: saved.action,
          targetSetName: saved.targetSetName,
          proposedName: saved.proposedName,
          questionCount: Array.isArray(saved.proposedQuestions) ? saved.proposedQuestions.length : null,
          requesterName: saved.requesterName,
          note: saved.note,
          status: saved.status,
          adminNote: saved.adminNote,
          createdAt: saved.createdAt,
        },
      });
    }

    return sendJson(res, 405, { error: "Method tidak didukung." });
  } catch (error) {
    const status = /tidak valid|harus diisi|minimal|maksimal|kosong/i.test(error.message) ? 400 : 500;
    return sendJson(res, status, { error: error.message || "Gagal memproses pengajuan." });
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
