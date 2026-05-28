import dotenv from "dotenv";

dotenv.config();

const SUPPORTED_FORMATS = new Set(["webp", "avif", "png"]);

function numberFromEnv(name, fallback) {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function normalizeFormat(format, fallback = "webp") {
  const normalized = String(format || fallback).trim().toLowerCase();
  return SUPPORTED_FORMATS.has(normalized) ? normalized : null;
}

export const config = {
  port: numberFromEnv("PORT", 5055),
  host: process.env.HOST || "127.0.0.1",
  apiSecret: process.env.API_SECRET || "change-this-local-secret",
  maxImageMb: numberFromEnv("MAX_IMAGE_MB", 15),
  outputFormat: normalizeFormat(process.env.OUTPUT_FORMAT, "webp") || "webp",
  outputQuality: numberFromEnv("OUTPUT_QUALITY", 86)
};

export { SUPPORTED_FORMATS, normalizeFormat };
