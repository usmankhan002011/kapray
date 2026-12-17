import { appSupabase } from "@/services/supabase";
import { isHttpUrl, toStringArray } from "@/utils/buyer";

const VENDOR_MEDIA_BUCKET = "vendor_images";
const CERTIFICATE_BUCKET = "vendor_certificates";
const CERTIFICATE_PATH = /^vendors\/\d+\/certificates\/[^/]+$/;
const FABRIC_TYPE_MEDIA_BUCKET = "fabric-types";

type MediaUpload = {
  path: string;
  fileBody: ArrayBuffer;
  contentType: string;
};

function getPublicUrl(bucket: string, path: string): string {
  return appSupabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

function upload(media: MediaUpload, upsert: boolean) {
  const certificate = CERTIFICATE_PATH.test(media.path);
  const bucket = certificate ? CERTIFICATE_BUCKET : VENDOR_MEDIA_BUCKET;
  return appSupabase.storage.from(bucket).upload(media.path, media.fileBody, {
    contentType: media.contentType,
    upsert: !certificate && upsert,
  });
}

export async function getCertificateUrls(paths: string[]): Promise<string[]> {
  const keys = paths.filter((path) => CERTIFICATE_PATH.test(path));
  if (!keys.length) return [];
  const { data, error } = await appSupabase.storage
    .from(CERTIFICATE_BUCKET)
    .createSignedUrls(keys, 600);
  if (error) throw error;
  return data.flatMap((file) => file.signedUrl ? [file.signedUrl] : []);
}

export function getVendorMediaPublicUrl(path: string): string {
  if (CERTIFICATE_PATH.test(path)) return "";
  return getPublicUrl(VENDOR_MEDIA_BUCKET, path);
}

export function getVendorMediaUrl(
  path: string | null | undefined,
): string | null {
  if (!path) return null;
  return isHttpUrl(path) ? path : getVendorMediaPublicUrl(path);
}

export function getVendorMediaUrls(paths: unknown): string[] {
  return toStringArray(paths)
    .map(getVendorMediaUrl)
    .filter((url): url is string => Boolean(url));
}

export function getVendorMediaPathFromPublicUrl(url: string): string {
  const marker = `/storage/v1/object/public/${VENDOR_MEDIA_BUCKET}/`;
  const clean = url.trim();
  const index = clean.indexOf(marker);
  return index >= 0
    ? decodeURIComponent(clean.slice(index + marker.length))
    : "";
}

export function getFabricTypeMediaUrl(path: string): string {
  return getPublicUrl(FABRIC_TYPE_MEDIA_BUCKET, path);
}

export function uploadVendorMedia(media: MediaUpload) {
  return upload(media, false);
}

export function uploadVendorMediaWithOverwrite(media: MediaUpload) {
  return upload(media, true);
}
