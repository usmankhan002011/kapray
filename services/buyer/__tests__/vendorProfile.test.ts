import {
  getBuyerVendorProfile,
  getBuyerVendorReviews,
  getBuyerVendorReviewSummary,
  toSelectedVendor,
} from "../vendorProfile";
import {
  createQueryMock,
  registerTableQuery,
  resetSupabaseMock,
} from "../../__tests__/supabaseClientMock";

beforeEach(resetSupabaseMock);

describe("buyer vendor profile service", () => {
  it("loads a vendor and normalizes export regions", async () => {
    const vendor = {
      id: 7,
      shop_name: "Kapray Studio",
      export_regions: ["GCC", 3, "UK"],
    };
    const query = createQueryMock({
      single: { data: vendor, error: null },
    });
    registerTableQuery("vendor", query);

    await expect(getBuyerVendorProfile(7)).resolves.toMatchObject({
      id: 7,
      export_regions: ["GCC", "3", "UK"],
    });
    expect(query.eq).toHaveBeenCalledWith("id", 7);
    expect(query.select.mock.calls[0][0]).not.toMatch(/email|mobile|address|certificate|auth_user|\bname\b/);
  });

  it("loads the public review summary and latest reviews", async () => {
    const summary = { average_rating: 4.5, review_count: 2 };
    const reviews = [
      {
        id: 10,
        created_at: "2026-08-01T00:00:00Z",
        rating: 5,
        comment: "Great",
        vendor_reply: null,
      },
    ];
    const summaryQuery = createQueryMock({
      maybeSingle: { data: summary, error: null },
    });
    const reviewsQuery = createQueryMock({
      list: { data: reviews, error: null },
    });
    registerTableQuery("vendor_review_summary", summaryQuery);
    registerTableQuery("vendor_reviews", reviewsQuery);

    await expect(getBuyerVendorReviewSummary(7)).resolves.toEqual(summary);
    await expect(getBuyerVendorReviews(7)).resolves.toEqual(reviews);
    expect(reviewsQuery.eq).toHaveBeenCalledWith("is_public", true);
    expect(reviewsQuery.eq).toHaveBeenCalledWith("is_hidden", false);
    expect(reviewsQuery.limit).toHaveBeenCalledWith(5);
  });

  it("maps profile data to the selected vendor state", () => {
    const selected = toSelectedVendor({
      id: 7,
      created_at: "2026-01-01",
      status: "pending",
      profile_image_path: null,
      shop_image_paths: null,
      shop_video_paths: null,
      offers_dyeing: false,
      offers_tailoring: false,
      exports_enabled: false,
      tailoring_options: {},
      shop_name: "Kapray Studio",
      banner_path: "vendors/7/banner.jpg",
      export_regions: ["GCC"],
    });

    expect(selected).toMatchObject({
      id: 7,
      shop_name: "Kapray Studio",
      banner_url: "https://storage.test/vendors/7/banner.jpg",
      export_regions: ["GCC"],
    });
  });

  it("propagates Supabase query errors", async () => {
    const error = new Error("vendor query failed");
    registerTableQuery(
      "vendor",
      createQueryMock({ single: { data: null, error } }),
    );

    await expect(getBuyerVendorProfile(7)).rejects.toBe(error);
  });
});
