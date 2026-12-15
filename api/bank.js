const {
  getSupabaseConfig,
  sendJson,
  listQuestionSets,
} = require("./_lib/store");

async function handler(req, res) {
  if (req.method !== "GET") {
    return sendJson(res, 405, {
      error: "Perubahan Bank Soal hanya dapat diajukan melalui permintaan persetujuan.",
    });
  }

  const config = getSupabaseConfig();
  if (!config) {
    return sendJson(res, 503, {
      configured: false,
      provider: null,
      error: "Database cloud belum dikonfigurasi.",
    });
  }

  try {
    const items = await listQuestionSets(config);
    return sendJson(res, 200, {
      configured: true,
      provider: "supabase",
      items,
    });
  } catch (error) {
    return sendJson(res, 500, { error: error.message || "Gagal memuat Bank Soal." });
  }
}

module.exports = handler;
