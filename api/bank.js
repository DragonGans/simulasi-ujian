const crypto = require("crypto");

const REDIS_HASH_KEY = "simulasi_ujian:bank_sets";

function getProviderConfig() {
  const supabaseUrl = (process.env.SUPABASE_URL || "").trim().replace(/\/+$/, "");
  const supabaseKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.SUPABASE_KEY ||
    ""
  ).trim();

  if (supabaseUrl && supabaseKey) {
    return { provider: "supabase", url: supabaseUrl, key: supabaseKey };
  }

  const upstashUrl = (
    process.env.UPSTASH_REDIS_REST_URL ||
    process.env.KV_REST_API_URL ||
    ""
  )
    .trim()
    .replace(/\/+$/, "");
  const upstashToken = (
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN ||
    ""
  ).trim();

  if (upstashUrl && upstashToken) {
    return { provider: "upstash", url: upstashUrl, token: upstashToken };
  }

  return null;
}

function isPinValid(req) {
  const expected = (process.env.BANK_PIN || "").trim();
  if (!expected) return true;
  const provided = String(req.headers["x-bank-pin"] || "").trim();
  if (!provided) return false;
  const a = crypto.createHash("sha256").update(expected).digest();
  const b = crypto.createHash("sha256").update(provided).digest();
  return crypto.timingSafeEqual(a, b);
}

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.end(JSON.stringify(payload));
}

function parseBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string" && req.body.trim()) {
    return JSON.parse(req.body);
  }
  return {};
}

function validateQuestionSetPayload(body, { requireQuestions = true } = {}) {
  const id = String(body.id || "").trim();
  const name = String(body.name || "").trim();
  if (!/^[a-zA-Z0-9_-]{3,100}$/.test(id)) {
    throw new Error("ID paket soal tidak valid.");
  }
  if (!name || name.length > 200) {
    throw new Error("Nama paket soal harus diisi (maksimal 200 karakter).");
  }

  const now = new Date().toISOString();
  const item = {
    id,
    name,
    createdAt: body.createdAt || now,
    updatedAt: body.updatedAt || now,
  };

  if (requireQuestions || Array.isArray(body.questions)) {
    if (!Array.isArray(body.questions) || body.questions.length === 0) {
      throw new Error("Paket soal harus berisi minimal satu soal.");
    }
    if (body.questions.length > 500) {
      throw new Error("Maksimal 500 soal per paket.");
    }
    item.questions = body.questions;
  }

  return item;
}

/* ==================== UPSTASH REDIS REST ADAPTER ==================== */

async function upstashCommand(config, command) {
  const response = await fetch(config.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
  });
  const data = await response.json();
  if (!response.ok || data.error) {
    throw new Error(data.error || `Upstash error (${response.status})`);
  }
  return data.result;
}

async function upstashList(config) {
  const raw = await upstashCommand(config, ["HGETALL", REDIS_HASH_KEY]);
  const items = [];
  if (Array.isArray(raw)) {
    for (let i = 0; i < raw.length; i += 2) {
      try {
        const parsed = JSON.parse(raw[i + 1]);
        if (parsed && parsed.id && parsed.name && Array.isArray(parsed.questions)) {
          items.push(parsed);
        }
      } catch (_) {}
    }
  } else if (raw && typeof raw === "object") {
    for (const val of Object.values(raw)) {
      try {
        const parsed = typeof val === "string" ? JSON.parse(val) : val;
        if (parsed && parsed.id && parsed.name && Array.isArray(parsed.questions)) {
          items.push(parsed);
        }
      } catch (_) {}
    }
  }
  items.sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
  return items;
}

async function upstashUpsert(config, item) {
  if (!item.questions) {
    const existingRaw = await upstashCommand(config, ["HGET", REDIS_HASH_KEY, item.id]);
    if (!existingRaw) throw new Error("Paket soal tidak ditemukan di cloud.");
    const existing = JSON.parse(existingRaw);
    item = { ...existing, name: item.name, updatedAt: item.updatedAt };
  }
  await upstashCommand(config, ["HSET", REDIS_HASH_KEY, item.id, JSON.stringify(item)]);
  return item;
}

async function upstashDelete(config, id) {
  await upstashCommand(config, ["HDEL", REDIS_HASH_KEY, id]);
}

/* ==================== SUPABASE REST ADAPTER ==================== */

function supabaseHeaders(config, extra = {}) {
  const headers = {
    apikey: config.key,
    "Content-Type": "application/json",
    ...extra,
  };
  // Legacy JWT keys (service_role / anon) use Bearer auth; newer sb_secret_ keys authenticate via apikey header.
  if (config.key.split(".").length === 3) {
    headers.Authorization = `Bearer ${config.key}`;
  }
  return headers;
}

function mapSupabaseRow(row) {
  return {
    id: row.id,
    name: row.name,
    questions: Array.isArray(row.questions) ? row.questions : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function supabaseList(config) {
  const url = `${config.url}/rest/v1/question_sets?select=id,name,questions,created_at,updated_at&order=updated_at.desc`;
  const response = await fetch(url, { headers: supabaseHeaders(config) });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || data.hint || `Supabase error (${response.status})`);
  }
  return Array.isArray(data) ? data.map(mapSupabaseRow) : [];
}

async function supabaseInsert(config, item) {
  const url = `${config.url}/rest/v1/question_sets`;
  const response = await fetch(url, {
    method: "POST",
    headers: supabaseHeaders(config, { Prefer: "return=representation,resolution=merge-duplicates" }),
    body: JSON.stringify({
      id: item.id,
      name: item.name,
      questions: item.questions,
      created_at: item.createdAt,
      updated_at: item.updatedAt,
    }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || data.hint || `Supabase error (${response.status})`);
  }
  return Array.isArray(data) && data[0] ? mapSupabaseRow(data[0]) : item;
}

async function supabaseUpdate(config, item) {
  const url = `${config.url}/rest/v1/question_sets?id=eq.${encodeURIComponent(item.id)}`;
  const patch = { name: item.name, updated_at: item.updatedAt };
  if (item.questions) patch.questions = item.questions;
  const response = await fetch(url, {
    method: "PATCH",
    headers: supabaseHeaders(config, { Prefer: "return=representation" }),
    body: JSON.stringify(patch),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || data.hint || `Supabase error (${response.status})`);
  }
  if (!Array.isArray(data) || !data.length) {
    throw new Error("Paket soal tidak ditemukan di cloud.");
  }
  return mapSupabaseRow(data[0]);
}

async function supabaseDelete(config, id) {
  const url = `${config.url}/rest/v1/question_sets?id=eq.${encodeURIComponent(id)}`;
  const response = await fetch(url, {
    method: "DELETE",
    headers: supabaseHeaders(config),
  });
  if (!response.ok) {
    let msg = `Supabase error (${response.status})`;
    try {
      const data = await response.json();
      msg = data.message || msg;
    } catch (_) {}
    throw new Error(msg);
  }
}

/* ==================== HANDLER ==================== */

async function handler(req, res) {
  const config = getProviderConfig();
  const pinRequired = Boolean((process.env.BANK_PIN || "").trim());

  if (!config) {
    return sendJson(res, 503, {
      configured: false,
      provider: null,
      pinRequired: false,
      error: "Cloud Sync belum dikonfigurasi di Environment Variables Vercel.",
    });
  }

  try {
    if (req.method === "GET") {
      const items = config.provider === "supabase" ? await supabaseList(config) : await upstashList(config);
      return sendJson(res, 200, {
        configured: true,
        provider: config.provider,
        pinRequired,
        pinValid: pinRequired ? isPinValid(req) : true,
        items,
      });
    }

    if (!isPinValid(req)) {
      return sendJson(res, 401, {
        configured: true,
        pinRequired: true,
        error: "PIN Cloud diperlukan atau salah.",
      });
    }

    if (req.method === "POST") {
      const body = parseBody(req);
      const item = validateQuestionSetPayload(body, { requireQuestions: true });
      const saved =
        config.provider === "supabase"
          ? await supabaseInsert(config, item)
          : await upstashUpsert(config, item);
      return sendJson(res, 201, { ok: true, item: saved });
    }

    if (req.method === "PUT") {
      const body = parseBody(req);
      const item = validateQuestionSetPayload(body, { requireQuestions: false });
      const updated =
        config.provider === "supabase"
          ? await supabaseUpdate(config, item)
          : await upstashUpsert(config, item);
      return sendJson(res, 200, { ok: true, item: updated });
    }

    if (req.method === "DELETE") {
      const body = parseBody(req);
      const urlObj = new URL(req.url, "http://localhost");
      const id = String(urlObj.searchParams.get("id") || body.id || "").trim();
      if (!/^[a-zA-Z0-9_-]{3,100}$/.test(id)) {
        return sendJson(res, 400, { error: "ID paket soal tidak valid." });
      }
      if (config.provider === "supabase") await supabaseDelete(config, id);
      else await upstashDelete(config, id);
      return sendJson(res, 200, { ok: true, id });
    }

    return sendJson(res, 405, { error: "Method tidak didukung." });
  } catch (error) {
    const status = /tidak ditemukan/i.test(error.message) ? 404 : /tidak valid|harus diisi|minimal|maksimal/i.test(error.message) ? 400 : 500;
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
