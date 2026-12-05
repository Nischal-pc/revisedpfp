/**
 * Shrink a photo in the browser before it is sent to the chat.
 *
 * A phone camera produces 3-8 MB per shot. Sent as-is that is a slow upload on site data, a large
 * bill against the model's free tier, and more pixels than the model needs to tell a sprinkler head
 * from an extinguisher tag. Resizing to a long edge of 1280px typically lands at 150-300 KB with no
 * loss of the detail that matters (gauges, tags, labels).
 *
 * Returns the original file if it is already small, or if the browser cannot decode it (some iPhone
 * HEIC files) so the caller can decide whether it still fits.
 */
export const MAX_IMAGE_BYTES = 900_000;

export async function shrinkImage(file: File, maxEdge = 1280, quality = 0.8): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  if (file.size <= 180_000) return file;

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return file; // undecodable here (e.g. HEIC); the size check upstream still applies
  }

  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    return file;
  }
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
  if (!blob || blob.size >= file.size) return file; // no gain, keep the original
  return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
}
