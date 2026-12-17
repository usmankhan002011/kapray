import type { Tables } from "@/supabase/supabase";
import { appSupabase } from "@/services/supabase";

export type ShopVendor = Pick<Tables<"vendor">, "id" | "shop_name" | "profile_image_path">;

export async function getShopVendors(): Promise<ShopVendor[]> {
  const { data, error } = await appSupabase
    .from("vendor")
    .select("id, shop_name, profile_image_path")
    .order("shop_name", { ascending: true });

  if (error) throw error;
  return data;
}
