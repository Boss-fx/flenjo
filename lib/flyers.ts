import "server-only";
import { db } from "./db";
import { config } from "./config";
import { randomCode } from "./util";

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const FLYER_MAX = 4 * 1024 * 1024; // under Vercel's 4.5 MB request limit

/** Uploads a host's flyer to the public "flyers" bucket. Returns its URL, null for no file, or an error message. */
export async function uploadFlyer(file: FormDataEntryValue | null, slug: string): Promise<{ url: string | null; error?: string }> {
  if (!(file instanceof File) || file.size === 0) return { url: null };
  if (file.size > FLYER_MAX || !TYPES[file.type]) return { url: null, error: "Flyer must be a JPG, PNG or WebP image under 4 MB." };
  const path = `${slug}/${Date.now()}-${randomCode(4).toLowerCase()}.${TYPES[file.type]}`;
  const { error } = await db().storage.from("flyers").upload(path, file, { contentType: file.type, cacheControl: "31536000" });
  if (error) return { url: null, error: "Flyer upload failed. Try again, or leave it out and use a Flenjo cover." };
  return { url: `${config.supabaseUrl()}/storage/v1/object/public/flyers/${path}` };
}
