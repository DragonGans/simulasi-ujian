const crypto = require("crypto");

const ADMIN_COOKIE_NAME = "su_adm_sess";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

function getSupabaseConfig() {
  const url = (process.env.SUPABASE_URL || "").trim().replace(/\/+$/, "");
  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_KEY ||
    ""
  ).trim();
  if (!url || !key) return null;
  return { url, key };
}

function getAdminCredentials() {
  const username = (process.env.ADMIN_USERNAME || "admin").trim();
  const password = (process.env.ADMIN_PASSWORD || process.env.BANK_PIN || "").trim();
  const secret = (process.env.ADMIN_SESSION_SECRET || `${password}:${process.env.SUPABASE_SERVICE_ROLE_KEY || "fallback"}`).trim();
  return { username, password, secret };
}

function supabaseHeaders(config, extra = {}) {
  const headers = {
    apikey: config.key,
    "Content-Type": "application/json",
    ...extra,
  };
  if (config.key.split(".").length === 3) {
    headers.Authorization = `Bearer ${config.key}`;
  }
  return headers;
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

function timingSafeMatch(a, b) {
  const ha = crypto.createHash("sha256").update(String(a)).digest();
  const hb = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function parseCookies(req) {
  const raw = String(req.headers.cookie || "");
  const out = {};
  raw.split(";").forEach((part) => {
    const idx = part.indexOf("=");
    if (idx <= 0) return;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  });
  return out;
}

function createAdminToken(username, secret) {
  const payload = Buffer.from(
    JSON.stringify({ u: username, exp: Date.now() + SESSION_TTL_MS }),
    "utf8",
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function verifyAdminRequest(req) {
  const { password, secret } = getAdminCredentials();
  if (!password) return { ok: false, reason: "ADMIN_PASSWORD belum diatur." };

  const cookies = parseCookies(req);
  const token = cookies[ADMIN_COOKIE_NAME];
  if (!token || !token.includes(".")) return { ok: false };

  const [payloadB64, sig] = token.split(".");
  const expectedSig = crypto.createHmac("sha256", secret).update(payloadB64).digest("base64url");
  if (!timingSafeMatch(sig, expectedSig)) return { ok: false };

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8"));
    if (!payload || typeof payload.exp !== "number" || payload.exp < Date.now()) {
      return { ok: false };
    }
    return { ok: true, username: payload.u || "admin" };
  } catch (_) {
    return { ok: false };
  }
}

function setAdminSessionCookie(res, token) {
  const maxAge = Math.floor(SESSION_TTL_MS / 1000);
  const secure = process.env.VERCEL === "1" || process.env.NODE_ENV === "production" ? "; Secure" : "";
  res.setHeader(
    "Set-Cookie",
    `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`,
  );
}

function clearAdminSessionCookie(res) {
  const secure = process.env.VERCEL === "1" || process.env.NODE_ENV === "production" ? "; Secure" : "";
  res.setHeader(
    "Set-Cookie",
    `${ADMIN_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`,
  );
}

function sanitizeQuestionsArray(questions) {
  if (!Array.isArray(questions) || questions.length === 0) {
    throw new Error("Paket soal harus berisi minimal satu soal.");
  }
  if (questions.length > 500) {
    throw new Error("Maksimal 500 soal per paket.");
  }
  const OPTION_KEYS = ["A", "B", "C", "D", "E"];
  return questions.map((item, idx) => {
    if (!item || typeof item !== "object") {
      throw new Error(`Soal #${idx + 1} tidak valid.`);
    }
    const type = String(item.type || "multiple-choice").trim().toLowerCase();
    if (!["multiple-choice", "essay"].includes(type)) {
      throw new Error(`Soal #${idx + 1}: jenis harus multiple-choice atau essay.`);
    }
    const question = String(item.question || "").trim();
    if (!question) throw new Error(`Soal #${idx + 1}: pertanyaan tidak boleh kosong.`);
    const image = String(item.image || "").trim();
    if (image && (!/^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/]+={0,2}$/i.test(image) || image.length > 2800000)) {
      throw new Error(`Soal #${idx + 1}: gambar tidak valid atau melebihi 2 MB.`);
    }
    const explanation = String(item.explanation || item.pembahasan || item.penjelasan || "").trim();
    if (type === "essay") {
      return { type, question, image, options: [], answer: String(item.answer || "").trim(), explanation };
    }
    const options = item.options;
    const answer = String(item.answer || "").trim().toUpperCase();
    if (!Array.isArray(options) || options.length < 3 || options.length > 5 || options.some((v) => typeof v !== "string" || !v.trim())) {
      throw new Error(`Soal #${idx + 1}: pilihan ganda memerlukan 3–5 opsi terisi.`);
    }
    if (!OPTION_KEYS.slice(0, options.length).includes(answer)) {
      throw new Error(`Soal #${idx + 1}: kunci jawaban tidak valid.`);
    }
    return { type, question, image, options: options.map((v) => v.trim()), answer, explanation };
  });
}

function validateId(id, label = "ID") {
  const clean = String(id || "").trim();
  if (!/^[a-zA-Z0-9_-]{3,100}$/.test(clean)) {
    throw new Error(`${label} tidak valid.`);
  }
  return clean;
}

function validateName(name, label = "Nama") {
  const clean = String(name || "").trim();
  if (!clean || clean.length > 200) {
    throw new Error(`${label} harus diisi (maksimal 200 karakter).`);
  }
  return clean;
}

/* ==================== SUPABASE OPERATIONS ==================== */

function mapQuestionSetRow(row) {
  return {
    id: row.id,
    name: row.name,
    questions: Array.isArray(row.questions) ? row.questions : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapRequestRow(row) {
  return {
    id: row.id,
    action: row.action,
    targetSetId: row.target_set_id || null,
    targetSetName: row.target_set_name,
    proposedName: row.proposed_name || null,
    proposedQuestions: Array.isArray(row.proposed_questions) ? row.proposed_questions : null,
    requesterName: row.requester_name || "Anonim",
    note: row.note || "",
    status: row.status || "pending",
    adminNote: row.admin_note || "",
    createdAt: row.created_at,
    reviewedAt: row.reviewed_at || null,
  };
}

async function sbFetch(config, path, { method = "GET", body = null, prefer = null } = {}) {
  const extra = prefer ? { Prefer: prefer } : {};
  const response = await fetch(`${config.url}/rest/v1/${path}`, {
    method,
    headers: supabaseHeaders(config, extra),
    body: body !== null ? JSON.stringify(body) : undefined,
  });
  let data = null;
  const text = await response.text();
  if (text) {
    try { data = JSON.parse(text); } catch (_) { data = { message: text }; }
  }
  if (!response.ok) {
    throw new Error(data?.message || data?.hint || `Supabase error (${response.status})`);
  }
  return data;
}

async function listQuestionSets(config) {
  const rows = await sbFetch(config, "question_sets?select=id,name,questions,created_at,updated_at&order=updated_at.desc");
  return Array.isArray(rows) ? rows.map(mapQuestionSetRow) : [];
}

async function getQuestionSetById(config, id) {
  const rows = await sbFetch(
    config,
    `question_sets?select=id,name,questions,created_at,updated_at&id=eq.${encodeURIComponent(id)}&limit=1`,
  );
  return Array.isArray(rows) && rows[0] ? mapQuestionSetRow(rows[0]) : null;
}

async function upsertQuestionSet(config, item) {
  const rows = await sbFetch(config, "question_sets", {
    method: "POST",
    prefer: "return=representation,resolution=merge-duplicates",
    body: {
      id: item.id,
      name: item.name,
      questions: item.questions,
      created_at: item.createdAt,
      updated_at: item.updatedAt,
    },
  });
  return Array.isArray(rows) && rows[0] ? mapQuestionSetRow(rows[0]) : item;
}

async function updateQuestionSet(config, id, patch) {
  const body = { updated_at: patch.updatedAt || new Date().toISOString() };
  if (patch.name !== undefined) body.name = patch.name;
  if (patch.questions !== undefined) body.questions = patch.questions;
  const rows = await sbFetch(config, `question_sets?id=eq.${encodeURIComponent(id)}`, {
    method: "PATCH",
    prefer: "return=representation",
    body,
  });
  if (!Array.isArray(rows) || !rows.length) {
    throw new Error("Paket soal tidak ditemukan di database.");
  }
  return mapQuestionSetRow(rows[0]);
}

async function deleteQuestionSet(config, id) {
  await sbFetch(config, `question_sets?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" });
}

async function createBankRequest(config, reqItem) {
  const rows = await sbFetch(config, "bank_requests", {
    method: "POST",
    prefer: "return=representation",
    body: {
      id: reqItem.id,
      action: reqItem.action,
      target_set_id: reqItem.targetSetId,
      target_set_name: reqItem.targetSetName,
      proposed_name: reqItem.proposedName,
      proposed_questions: reqItem.proposedQuestions,
      requester_name: reqItem.requesterName,
      note: reqItem.note,
      status: "pending",
      admin_note: "",
      created_at: reqItem.createdAt,
    },
  });
  return Array.isArray(rows) && rows[0] ? mapRequestRow(rows[0]) : reqItem;
}

async function listBankRequests(config, { status = null, ids = null } = {}) {
  const params = [
    "select=id,action,target_set_id,target_set_name,proposed_name,proposed_questions,requester_name,note,status,admin_note,created_at,reviewed_at",
    "order=created_at.desc",
    "limit=200",
  ];
  if (status && ["pending", "approved", "rejected"].includes(status)) {
    params.push(`status=eq.${status}`);
  }
  if (Array.isArray(ids) && ids.length) {
    const safeIds = ids.filter((id) => /^[a-zA-Z0-9_-]{3,100}$/.test(id)).slice(0, 50);
    if (!safeIds.length) return [];
    params.push(`id=in.(${safeIds.join(",")})`);
  }
  const rows = await sbFetch(config, `bank_requests?${params.join("&")}`);
  return Array.isArray(rows) ? rows.map(mapRequestRow) : [];
}

async function getBankRequestById(config, id) {
  const rows = await sbFetch(
    config,
    `bank_requests?select=id,action,target_set_id,target_set_name,proposed_name,proposed_questions,requester_name,note,status,admin_note,created_at,reviewed_at&id=eq.${encodeURIComponent(id)}&limit=1`,
  );
  return Array.isArray(rows) && rows[0] ? mapRequestRow(rows[0]) : null;
}

async function updateBankRequestStatus(config, id, { status, adminNote = "" }) {
  const rows = await sbFetch(config, `bank_requests?id=eq.${encodeURIComponent(id)}`, {
    method: "PATCH",
    prefer: "return=representation",
    body: {
      status,
      admin_note: String(adminNote || "").trim().slice(0, 400),
      reviewed_at: new Date().toISOString(),
    },
  });
  if (!Array.isArray(rows) || !rows.length) {
    throw new Error("Permintaan tidak ditemukan.");
  }
  return mapRequestRow(rows[0]);
}

async function deleteBankRequest(config, id) {
  await sbFetch(config, `bank_requests?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" });
}

module.exports = {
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
  getQuestionSetById,
  upsertQuestionSet,
  updateQuestionSet,
  deleteQuestionSet,
  createBankRequest,
  listBankRequests,
  getBankRequestById,
  updateBankRequestStatus,
  deleteBankRequest,
};
