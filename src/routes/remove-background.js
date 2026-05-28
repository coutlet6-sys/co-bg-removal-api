import { Router } from "express";
import multer from "multer";
import { requireBearerSecret } from "../auth.js";
import { config, normalizeFormat } from "../config.js";
import { assertImageSize, fetchImageBuffer, maxImageBytes } from "../image-fetcher.js";
import {
  contentTypeForFormat,
  normalizeTransparentImage,
  removeImageBackground
} from "../background-remover.js";

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: maxImageBytes(),
    files: 1
  }
});

function resolveOutputFormat(value) {
  return normalizeFormat(value, config.outputFormat);
}

function nowMs() {
  return Number(process.hrtime.bigint() / 1000000n);
}

function createRequestLogger(req, res, details = {}) {
  const startedAt = nowMs();
  const context = {
    method: req.method,
    path: req.path,
    productId: details.productId,
    imageUrl: details.imageUrl,
    requestedFormat: details.requestedFormat || config.outputFormat
  };

  let errorMessage = null;

  console.log(
    `[co-bg] start ${context.method} ${context.path}`,
    `product_id=${context.productId ?? ""}`,
    `output_format=${context.requestedFormat ?? ""}`,
    `image_url=${context.imageUrl ?? ""}`
  );

  res.on("finish", () => {
    const processingTimeMs = nowMs() - startedAt;
    const contentType = res.get("Content-Type") || "";

    console.log(
      `[co-bg] finish ${context.method} ${context.path}`,
      `status=${res.statusCode}`,
      `product_id=${context.productId ?? ""}`,
      `output_format=${context.requestedFormat ?? ""}`,
      `content_type=${contentType}`,
      `processing_time_ms=${processingTimeMs}`,
      errorMessage ? `error="${errorMessage}"` : ""
    );
  });

  return {
    startedAt,
    setError(error) {
      errorMessage = error;
    }
  };
}

function setProcessingTimeHeader(res, startedAt) {
  res.set("X-CO-Processing-Time-MS", String(nowMs() - startedAt));
}

function sendJsonError(res, status, error, startedAt) {
  if (startedAt) {
    setProcessingTimeHeader(res, startedAt);
  }

  return res.status(status).json({
    success: false,
    error
  });
}

async function processAndSendImage({ res, startedAt, productId, imageBuffer, outputFormat }) {
  const cutoutBuffer = await removeImageBackground(imageBuffer);
  const outputBuffer = await normalizeTransparentImage(cutoutBuffer, outputFormat);
  const contentType = contentTypeForFormat(outputFormat);

  res.set({
    "Content-Type": contentType,
    "Content-Length": outputBuffer.length,
    "X-CO-Output-Format": outputFormat,
    "X-CO-Processing-Time-MS": String(nowMs() - startedAt)
  });

  if (productId !== undefined && productId !== null && String(productId).trim() !== "") {
    res.set("X-CO-Product-ID", String(productId));
  }

  return res.send(outputBuffer);
}

router.post("/api/remove-background", requireBearerSecret, async (req, res) => {
  const { product_id: productId, image_url: imageUrl, output_format: requestedFormat } = req.body || {};
  const logger = createRequestLogger(req, res, {
    productId,
    imageUrl,
    requestedFormat
  });

  if (!imageUrl) {
    logger.setError("Missing image_url");
    return sendJsonError(res, 400, "Missing image_url", logger.startedAt);
  }

  const outputFormat = resolveOutputFormat(requestedFormat);
  if (!outputFormat) {
    logger.setError("Unsupported output format");
    return sendJsonError(res, 400, "Unsupported output format", logger.startedAt);
  }

  try {
    const imageBuffer = await fetchImageBuffer(imageUrl);
    return await processAndSendImage({
      res,
      startedAt: logger.startedAt,
      productId,
      imageBuffer,
      outputFormat
    });
  } catch (error) {
    const status = error.status || 500;
    const message = error.publicMessage || error.message || "Background removal failed";
    logger.setError(message);
    return sendJsonError(res, status, message, logger.startedAt);
  }
});

router.post(
  "/api/remove-background/upload",
  requireBearerSecret,
  upload.single("image"),
  async (req, res) => {
    const productId = req.body?.product_id;
    const requestedFormat = req.body?.output_format;
    const logger = createRequestLogger(req, res, {
      productId,
      imageUrl: req.file?.originalname,
      requestedFormat
    });
    const outputFormat = resolveOutputFormat(requestedFormat);

    if (!outputFormat) {
      logger.setError("Unsupported output format");
      return sendJsonError(res, 400, "Unsupported output format", logger.startedAt);
    }

    if (!req.file?.buffer) {
      logger.setError("Missing image");
      return sendJsonError(res, 400, "Missing image", logger.startedAt);
    }

    try {
      assertImageSize(req.file.buffer.length);
      return await processAndSendImage({
        res,
        startedAt: logger.startedAt,
        productId,
        imageBuffer: req.file.buffer,
        outputFormat
      });
    } catch (error) {
      const status = error.status || 500;
      const message = error.publicMessage || error.message || "Background removal failed";
      logger.setError(message);
      return sendJsonError(res, status, message, logger.startedAt);
    }
  }
);

export default router;
