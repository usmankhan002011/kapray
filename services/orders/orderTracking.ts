import type { Tables } from "@/supabase/supabase";
import { getCurrentUser } from "@/services/auth/auth";
import { appSupabase } from "@/services/supabase";

type Order = Tables<"orders">;
type Vendor = Tables<"vendor">;

export type OrderTrackingVendor = Pick<Vendor, "id" | "shop_name">;
export type TrackedOrderRecord = Pick<
  Order,
  | "id"
  | "created_at"
  | "order_no"
  | "status"
  | "buyer_name"
  | "buyer_mobile"
  | "city"
  | "product_code_snapshot"
  | "title_snapshot"
  | "total_pkr"
  | "currency"
  | "vendor_id"
  | "spec_snapshot"
>;

export async function searchOrderVendors(
  search: string,
): Promise<OrderTrackingVendor[]> {
  const { data, error } = await appSupabase
    .from("vendor")
    .select("id,shop_name")
    .ilike("shop_name", "%" + search + "%")
    .order("id", { ascending: true })
    .limit(30);

  if (error) throw error;
  return data;
}

export async function getTrackedOrders(input: {
  buyerMobile: string;
  buyerName: string;
  vendorId?: number;
}): Promise<TrackedOrderRecord[]> {
  const { data: { user }, error: authError } = await getCurrentUser();
  if (authError) throw authError;
  if (!user) throw new Error("Sign in to track your orders.");

  let query = appSupabase
    .from("orders")
    .select(
      `
      id,
      created_at,
      order_no,
      status,
      buyer_name,
      buyer_mobile,
      city,
      product_code_snapshot,
      title_snapshot,
      total_pkr,
      currency,
      vendor_id,
      spec_snapshot
    `,
    )
    .eq("buyer_auth_user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(200);

  if (input.buyerMobile) query = query.eq("buyer_mobile", input.buyerMobile);
  if (input.buyerName) {
    query = query.ilike("buyer_name", `%${input.buyerName}%`);
  }

  if (input.vendorId) {
    query = query.eq("vendor_id", input.vendorId);
  }

  const { data, error } = await query;

  if (error) throw error;
  return data;
}

export async function getReviewedOrderIds(
  orderIds: number[],
): Promise<number[]> {
  if (!orderIds.length) return [];

  const { data, error } = await appSupabase
    .from("my_reviewed_orders")
    .select("order_id")
    .in("order_id", orderIds);

  if (error) throw error;
  return data.flatMap((row) => row.order_id == null ? [] : [row.order_id]);
}
