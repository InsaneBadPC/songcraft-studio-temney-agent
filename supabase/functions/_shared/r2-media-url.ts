import { createR2Client, mediaKey } from "./r2.ts";

const SIGN_ERROR = "Video soubor se nepodařilo podepsat.";
const MISSING_URL_ERROR = "Storage nevrátil podepsaný video odkaz.";

export function ownedMediaValue(userId: string, value: unknown): string | null {
  if (typeof value !== "string" || !value || value.length > 1024) return null;
  const key = mediaKey(value);
  if (!key || (key !== userId && !key.startsWith(`${userId}/`))) return null;
  return value;
}

export function mediaObjectKey(value: unknown): string | null {
  return mediaKey(value);
}

export async function presignedMediaUrl(value: unknown, expires = 3600): Promise<string> {
  const key = mediaObjectKey(value);
  if (!key) throw new Error(MISSING_URL_ERROR);
  try {
    return await createR2Client().presign("GET", key, expires);
  } catch {
    throw new Error(SIGN_ERROR);
  }
}
