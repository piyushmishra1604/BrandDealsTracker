export const MAX_SIGNATURE_LENGTH = 300_000;

export function isSignatureImage(value: unknown): value is string {
  return typeof value === "string"
    && value.length <= MAX_SIGNATURE_LENGTH
    && /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(value);
}

// Downscales an uploaded signature to a small PNG data URL so it stays well under the size limit.
export async function readSignature(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 400 / bitmap.width, 150 / bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/png");
}
