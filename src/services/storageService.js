import { supabase } from './supabaseClient.js';
import { uid } from '../utils/format.js';

const BUCKET = 'meal-photos';

export function dataUrlToBlob(dataUrl) {
  const [meta, base64] = dataUrl.split(',');
  const mime = meta.match(/data:(.*);base64/)?.[1] || 'image/jpeg';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

/** Uploads a compressed photo (data URL) to the private meal-photos bucket, scoped under the user's own folder. */
export async function uploadMealPhoto(userId, photoDataUrl) {
  const blob = dataUrlToBlob(photoDataUrl);
  const path = `${userId}/${uid()}.jpg`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, {
    contentType: 'image/jpeg',
    upsert: false,
  });
  if (error) throw error;
  return path;
}

/** Bucket is private — every display of a photo needs a fresh signed URL. */
export async function getSignedPhotoUrl(path, expiresInSeconds = 3600) {
  if (!path) return null;
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, expiresInSeconds);
  if (error) throw error;
  return data.signedUrl;
}

export async function deleteMealPhoto(path) {
  if (!path) return;
  await supabase.storage.from(BUCKET).remove([path]);
}
