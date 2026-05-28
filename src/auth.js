import { config } from "./config.js";

export function requireBearerSecret(req, res, next) {
  const startedAt = Number(process.hrtime.bigint() / 1000000n);
  const header = req.get("authorization") || "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || token !== config.apiSecret) {
    const processingTimeMs = Number(process.hrtime.bigint() / 1000000n) - startedAt;
    console.log(
      `[co-bg] auth ${req.method} ${req.path}`,
      `status=401`,
      `processing_time_ms=${processingTimeMs}`,
      `error="Unauthorized"`
    );

    res.set("X-CO-Processing-Time-MS", String(processingTimeMs));
    return res.status(401).json({
      success: false,
      error: "Unauthorized"
    });
  }

  return next();
}
