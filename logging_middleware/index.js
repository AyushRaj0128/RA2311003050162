const STACKS = new Set(["backend", "frontend"]);
const LEVELS = new Set(["debug", "info", "warn", "error", "fatal"]);
const PACKAGES = new Set([
  "cache",
  "controller",
  "cron_job",
  "db",
  "domain",
  "handler",
  "repository",
  "route",
  "service",
  "api",
  "component",
  "hook",
  "page",
  "state",
  "style",
  "auth",
  "config",
  "middleware",
  "utils"
]);

function readEnv(key) {
  if (typeof import.meta !== "undefined" && import.meta.env && import.meta.env[key]) {
    return import.meta.env[key];
  }

  if (typeof process !== "undefined" && process.env && process.env[key]) {
    return process.env[key];
  }

  return "";
}

function isBrowserRuntime() {
  return typeof window !== "undefined" && typeof window.document !== "undefined";
}

function normalize(value) {
  return String(value ?? "").trim().toLowerCase();
}

function baseUrl() {
  const configured =
    readEnv("VITE_LOG_API_BASE_URL") ||
    readEnv("LOG_API_BASE_URL") ||
    readEnv("VITE_API_BASE_URL") ||
    readEnv("API_BASE_URL");

  const fallback = isBrowserRuntime()
    ? "/evaluation-service"
    : "http://20.207.122.201/evaluation-service";

  return (configured || fallback).replace(/\/$/, "");
}

function authToken() {
  return (
    readEnv("VITE_LOG_AUTH_TOKEN") ||
    readEnv("LOG_AUTH_TOKEN") ||
    readEnv("VITE_AUTH_TOKEN") ||
    readEnv("AUTH_TOKEN")
  );
}

function validatePayload(payload) {
  if (!STACKS.has(payload.stack)) {
    throw new RangeError(`Invalid log stack: ${payload.stack}`);
  }

  if (!LEVELS.has(payload.level)) {
    throw new RangeError(`Invalid log level: ${payload.level}`);
  }

  if (!PACKAGES.has(payload.package)) {
    throw new RangeError(`Invalid log package: ${payload.package}`);
  }
}

export async function Log(stack, level, packageName, message) {
  const payload = {
    stack: normalize(stack),
    level: normalize(level),
    package: normalize(packageName),
    message: String(message ?? "").slice(0, 2048)
  };

  validatePayload(payload);

  const headers = {
    "Content-Type": "application/json"
  };
  const token = authToken();

  if (token) {
    headers.Authorization = token.startsWith("Bearer ") ? token : `Bearer ${token}`;
  }

  const response = await fetch(`${baseUrl()}/logs`, {
    method: "POST",
    headers,
    body: JSON.stringify(payload)
  });

  let body = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  return {
    ok: response.ok,
    status: response.status,
    body
  };
}

export const logConstraints = {
  stacks: [...STACKS],
  levels: [...LEVELS],
  packages: [...PACKAGES]
};

