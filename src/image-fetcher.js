import { config } from "./config.js";

const BYTES_PER_MB = 1024 * 1024;

export class ImageFetchError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = "ImageFetchError";
    this.status = status;
  }
}

export function maxImageBytes() {
  return config.maxImageMb * BYTES_PER_MB;
}

export function assertImageSize(byteLength) {
  if (byteLength > maxImageBytes()) {
    throw new ImageFetchError(`Image exceeds ${config.maxImageMb}MB limit`, 413);
  }
}

export async function fetchImageBuffer(imageUrl) {
  let url;

  try {
    url = new URL(imageUrl);
  } catch {
    throw new ImageFetchError("Invalid image_url");
  }

  if (!["http:", "https:"].includes(url.protocol)) {
    throw new ImageFetchError("Invalid image_url");
  }

  const response = await fetch(url, {
    redirect: "follow",
    headers: {
      Accept: "image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8,*/*;q=0.5"
    }
  });

  if (!response.ok) {
    throw new ImageFetchError("Image download failed", 502);
  }

  const contentLength = Number(response.headers.get("content-length"));
  if (Number.isFinite(contentLength)) {
    assertImageSize(contentLength);
  }

  const arrayBuffer = await response.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  assertImageSize(buffer.length);

  return buffer;
}
