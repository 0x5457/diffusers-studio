import { uid } from "./format";

export interface LoadedPicture {
  id: string;
  name: string;
  blob: Blob;
  previewUrl: string;
  width: number;
  height: number;
  imageData: ImageData;
}

/**
 * Decode a blob through an HTMLImageElement. `createImageBitmap` is faster on paper, but some
 * Chromium/ANGLE + WebGPU configurations hand back transparent pixels for un-resized bitmaps, while
 * <img> decoding is dependable everywhere. The object URL is always revoked.
 */
async function withDecodedImage<T>(blob: Blob, fn: (img: HTMLImageElement) => T | Promise<T>): Promise<T> {
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    if (!img.naturalWidth || !img.naturalHeight) throw new Error("The image has no pixels");
    return await fn(img);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function drawToCanvas(img: HTMLImageElement, width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Could not create a 2D canvas context");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, width, height);
  return canvas;
}

export async function decodeToImageData(blob: Blob): Promise<{ imageData: ImageData; width: number; height: number }> {
  return withDecodedImage(blob, (img) => {
    const width = img.naturalWidth;
    const height = img.naturalHeight;
    const canvas = drawToCanvas(img, width, height);
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("Could not read the 2D canvas context");
    return { imageData: ctx.getImageData(0, 0, width, height), width, height };
  });
}

export async function loadPictureFile(file: File): Promise<LoadedPicture> {
  if (!file.type.startsWith("image/")) throw new Error(`${file.name} is not an image file`);
  if (file.size > 40 * 1024 * 1024) throw new Error("Images larger than 40 MB are not supported");
  const blob = file.slice(0, file.size, file.type || "image/png");
  let decoded: { imageData: ImageData; width: number; height: number };
  try {
    decoded = await decodeToImageData(blob);
  } catch (error) {
    throw new Error(`Could not read ${file.name}: ${error instanceof Error ? error.message : String(error)}`);
  }
  return {
    id: uid("pic"),
    name: file.name || "pasted-image.png",
    blob,
    previewUrl: URL.createObjectURL(blob),
    ...decoded,
  };
}

export async function blobToImageData(blob: Blob): Promise<{ imageData: ImageData; width: number; height: number }> {
  return decodeToImageData(blob);
}

/** Make a bounded WebP thumbnail for gallery cards; falls back to the original blob when needed. */
export async function makeThumbnail(blob: Blob, maxSide = 720, quality = 0.84): Promise<Blob> {
  try {
    return await withDecodedImage(blob, async (img) => {
      const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const canvas = drawToCanvas(img, w, h);
      const out = await new Promise<Blob | null>((resolve) => {
        try {
          canvas.toBlob(resolve, "image/webp", quality);
        } catch {
          resolve(null);
        }
      });
      if (out && out.size > 0) return out;
      const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      return png && png.size > 0 ? png : blob;
    });
  } catch {
    return blob;
  }
}

/** Pixel size after upscaling by an integer factor. */
export function upscaledSize(width: number, height: number, factor: number): { width: number; height: number } {
  return { width: Math.round(width * factor), height: Math.round(height * factor) };
}
