import sharp from "sharp";
import { removeBackground } from "@imgly/background-removal-node";

const MIME_TYPES = {
  webp: "image/webp",
  avif: "image/avif",
  png: "image/png"
};

async function blobToBuffer(blob) {
  const arrayBuffer = await blob.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

export async function removeImageBackground(inputBuffer) {
  try {
    const inputBlob = new Blob([inputBuffer], {
      type: "application/octet-stream"
    });
    const result = await removeBackground(inputBlob);

    if (Buffer.isBuffer(result)) {
      return result;
    }

    if (result instanceof Blob) {
      return blobToBuffer(result);
    }

    if (result?.arrayBuffer) {
      return blobToBuffer(result);
    }

    throw new Error("Unsupported remover output");
  } catch (error) {
    error.publicMessage = "Background removal failed";
    throw error;
  }
}

export async function normalizeTransparentImage(inputBuffer, outputFormat) {
  const image = sharp(inputBuffer, { animated: false }).resize({
    width: 1600,
    height: 1600,
    fit: "inside",
    withoutEnlargement: true
  });

  if (outputFormat === "webp") {
    return image
      .webp({
        quality: 86,
        alphaQuality: 90
      })
      .toBuffer();
  }

  if (outputFormat === "avif") {
    return image
      .avif({
        quality: 72,
        effort: 6
      })
      .toBuffer();
  }

  return image
    .png({
      compressionLevel: 9
    })
    .toBuffer();
}

export function contentTypeForFormat(outputFormat) {
  return MIME_TYPES[outputFormat];
}
