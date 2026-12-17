import type { TablesUpdate } from "@/supabase/supabase";
import { getBuyerVendorReviewSummary } from "@/services/buyer/vendorProfile";
import {
  getVendorMediaUrl,
  getVendorMediaUrls,
  uploadVendorMedia,
} from "@/services/media/media";
import { appSupabase } from "@/services/supabase";

export {
  getVendorMediaUrl,
  getVendorMediaUrls,
  getBuyerVendorReviewSummary as getVendorProfileReviewSummary,
  uploadVendorMedia as uploadVendorProfileAsset,
};

export function getVendorReviewSummary(vendorId: number) {
  return appSupabase
    .from("vendor_review_summary")
    .select("*")
    .eq("vendor_id", vendorId)
    .maybeSingle();
}

export function getVendorReviews(vendorId: number) {
  return appSupabase
    .from("vendor_reviews")
    .select("id, created_at, rating, comment, vendor_reply")
    .eq("vendor_id", vendorId)
    .eq("is_hidden", false)
    .order("created_at", { ascending: false });
}

export async function getVendorProfile(vendorId: number) {
  const { data, error } = await readOwnProfile(vendorId);
  if (error) throw error;
  return data;
}

function readOwnProfile(vendorId: number) {
  return appSupabase.from("my_vendor").select("*").eq("id", vendorId).single();
}

export async function updateVendorProfile(
  vendorId: number,
  payload: TablesUpdate<"vendor">,
) {
  const { error } = await appSupabase
    .from("vendor")
    .update(payload)
    .eq("id", vendorId)
    .select("id")
    .single();
  if (error) return { data: null, error };
  return readOwnProfile(vendorId);
}
