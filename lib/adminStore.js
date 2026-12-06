import fs from "fs";
import os from "os";
import path from "path";

const DATA_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), "comichwa-data")
  : path.join(process.cwd(), ".data");
const STORE_PATH = path.join(DATA_DIR, "admin-store.json");

const DEFAULT_STORE = {
  users: [],
  deletedEmails: [],
  reports: [],
};

function ensureStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    fs.writeFileSync(STORE_PATH, JSON.stringify(DEFAULT_STORE, null, 2), "utf8");
  }
}

export function readStore() {
  try {
    ensureStore();
    const raw = fs.readFileSync(STORE_PATH, "utf8");
    const parsed = JSON.parse(raw);
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      deletedEmails: Array.isArray(parsed.deletedEmails) ? parsed.deletedEmails : [],
      reports: Array.isArray(parsed.reports) ? parsed.reports : [],
    };
  } catch {
    return { ...DEFAULT_STORE };
  }
}

export function writeStore(store) {
  try {
    ensureStore();
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), "utf8");
  } catch {
    // Ignore read-only filesystem errors in serverless environments
  }
}

export function recordUser({ id, email, source = "supabase" }) {
  if (!email) return;
  const normalized = email.trim().toLowerCase();
  const store = readStore();
  const now = new Date().toISOString();

  // Remove from deletedEmails if re-registered
  store.deletedEmails = store.deletedEmails.filter((e) => e !== normalized);

  const idx = store.users.findIndex(
    (u) => u.id === id || u.email?.toLowerCase() === normalized
  );

  if (idx >= 0) {
    store.users[idx] = {
      ...store.users[idx],
      id: id || store.users[idx].id,
      email: normalized,
      source,
      lastLoginAt: now,
    };
  } else {
    store.users.unshift({
      id: id || `local_${normalized}`,
      email: normalized,
      source,
      createdAt: now,
      lastLoginAt: now,
    });
  }

  writeStore(store);
}

export function isEmailDeleted(email) {
  if (!email) return false;
  const store = readStore();
  return store.deletedEmails.includes(email.trim().toLowerCase());
}

export function deleteUserFromStore(userId) {
  const store = readStore();
  const target = store.users.find((u) => u.id === userId);
  if (target?.email && !store.deletedEmails.includes(target.email.toLowerCase())) {
    store.deletedEmails.push(target.email.toLowerCase());
  }
  store.users = store.users.filter((u) => u.id !== userId);
  writeStore(store);
  return target || null;
}

export function addReport({ userId = null, userEmail = "Guest", categories = [], message, pageUrl = "" }) {
  const store = readStore();
  const report = {
    id: `rep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    userId,
    userEmail: userEmail || "Guest",
    categories: Array.isArray(categories) ? categories : [],
    message: String(message || "").trim(),
    pageUrl: String(pageUrl || "").trim(),
    status: "open", // open | in_progress | fixed
    adminNote: "",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  store.reports.unshift(report);
  writeStore(store);
  return report;
}

export function updateReport(reportId, { status, adminNote }) {
  const store = readStore();
  const idx = store.reports.findIndex((r) => r.id === reportId);
  if (idx < 0) return null;

  store.reports[idx] = {
    ...store.reports[idx],
    ...(status ? { status } : {}),
    ...(adminNote !== undefined ? { adminNote } : {}),
    updatedAt: new Date().toISOString(),
  };
  writeStore(store);
  return store.reports[idx];
}

export function deleteReport(reportId) {
  const store = readStore();
  store.reports = store.reports.filter((r) => r.id !== reportId);
  writeStore(store);
}
