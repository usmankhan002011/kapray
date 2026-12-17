// app/(buyer)/view-profile.tsx
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Alert,
  FlatList,
  Image,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { VideoView, useVideoPlayer } from "expo-video";
import Catalogue from "@/components/shop/Catalogue";
import { ShopIcon } from "@/components/shop/ShopIcon";
import { AppButton } from "@/components/ui/AppButton";
import { AppLoading } from "@/components/ui/AppLoading";
import { AppText } from "@/components/ui/AppText";
import { shop } from "@/constants/shop";
import { ui } from "@/constants/theme";
import ReviewSummaryCard from "@/components/vendor-reviews/ReviewSummaryCard";
import ReviewList from "@/components/vendor-reviews/ReviewList";
import BuyerProfileField from "@/components/buyer/BuyerProfileField";
import { buyerProfileStyles as styles } from "@/components/buyer/buyerProfileStyles";
import { BUYER_PROFILE_SCREEN_WIDTH as width } from "@/constants/buyer";
import {
  getBuyerVendorProfile,
  getBuyerVendorReviews,
  getBuyerVendorReviewSummary,
  getVendorMediaUrl,
  getVendorMediaUrls,
  type BuyerVendorProfile,
  type BuyerVendorReview,
  type BuyerVendorReviewSummary,
} from "@/services/buyer/vendorProfile";
import {
  decodeNumberParam,
  displayText,
  errorMessage,
  joinOrDash,
} from "@/utils/buyer";

export default function BuyerViewProfileScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [about, setAbout] = useState(false);

  const vendorId = useMemo(
    () => decodeNumberParam((params as any)?.vendorId ?? (params as any)?.id),
    [params],
  );

  const [loading, setLoading] = useState(true);
  const [vendor, setVendor] = useState<BuyerVendorProfile | null>(null);

  const [reviewSummary, setReviewSummary] =
    useState<BuyerVendorReviewSummary | null>(null);
  const [reviews, setReviews] = useState<BuyerVendorReview[]>([]);

  const [requestedVideoUrl, setSelectedVideoUrl] = useState<string>("");

  const [viewerVisible, setViewerVisible] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [gallery, setGallery] = useState<string[]>([]);
  const flatListRef = useRef<FlatList<string>>(null);

  const bannerUrl = useMemo(
    () => getVendorMediaUrl(vendor?.banner_path),
    [vendor?.banner_path],
  );

  const profileUrl = useMemo(
    () => getVendorMediaUrl(vendor?.profile_image_path),
    [vendor?.profile_image_path],
  );

  const shopImageUrls = useMemo(
    () => getVendorMediaUrls(vendor?.shop_image_paths),
    [vendor?.shop_image_paths],
  );

  const shopVideoUrls = useMemo(
    () => getVendorMediaUrls(vendor?.shop_video_paths),
    [vendor?.shop_video_paths],
  );

  const selectedVideoUrl = shopVideoUrls.includes(requestedVideoUrl)
    ? requestedVideoUrl
    : shopVideoUrls[0] ?? "";

  const player = useVideoPlayer(selectedVideoUrl || null);

  useEffect(() => {
    [
      ...shopImageUrls,
      ...(bannerUrl ? [bannerUrl] : []),
      ...(profileUrl ? [profileUrl] : []),
    ].forEach((u) => {
      if (u) {
        try {
          Image.prefetch(u);
        } catch {
          // ignore
        }
      }
    });
  }, [shopImageUrls, bannerUrl, profileUrl]);

  const openViewerAt = useCallback((imgs: string[], idx: number) => {
    const list = Array.isArray(imgs) ? imgs.filter(Boolean) : [];
    if (!list.length) return;

    const safeIdx = Math.max(0, Math.min(idx, list.length - 1));
    setGallery(list);
    setCurrentIndex(safeIdx);
    setViewerVisible(true);
  }, []);

  useEffect(() => {
    if (!viewerVisible) return;
    if (!gallery.length) return;

    const t = setTimeout(() => {
      try {
        flatListRef.current?.scrollToIndex({
          index: currentIndex,
          animated: false,
        });
      } catch {
        // ignore
      }
    }, 0);

    return () => clearTimeout(t);
  }, [viewerVisible, currentIndex, gallery.length]);

  async function openExternal(url: string) {
    const u = String(url || "").trim();
    if (!u) return;

    const ok = await Linking.canOpenURL(u);
    if (!ok) {
      Alert.alert("Cannot open", u);
      return;
    }
    Linking.openURL(u);
  }

  const fetchVendor = useCallback(async () => {
    if (vendorId == null) {
      setLoading(false);
      setVendor(null);
      return;
    }

    try {
      setLoading(true);
      const row = await getBuyerVendorProfile(vendorId);
      setVendor(row);
    } catch (error) {
      Alert.alert("Load error", errorMessage(error, "Could not load vendor."));
      setVendor(null);
    } finally {
      setLoading(false);
    }
  }, [vendorId]);

  const fetchReviewData = useCallback(async () => {
    if (vendorId == null) {
      setReviewSummary(null);
      setReviews([]);
      return;
    }

    const [summaryResult, reviewsResult] = await Promise.allSettled([
      getBuyerVendorReviewSummary(vendorId),
      getBuyerVendorReviews(vendorId),
    ]);

    if (summaryResult.status === "fulfilled") {
      setReviewSummary(summaryResult.value);
    } else {
      console.warn("Review summary load error:", summaryResult.reason);
    }

    if (reviewsResult.status === "fulfilled") {
      setReviews(reviewsResult.value);
    } else {
      console.warn("Reviews load error:", reviewsResult.reason);
    }
  }, [vendorId]);

  useFocusEffect(
    useCallback(() => {
      fetchVendor();
      fetchReviewData();
    }, [fetchVendor, fetchReviewData]),
  );

  const header = (
    <View style={{ gap: 14 }}>
      <View style={shop.between}>
        <ShopIcon name="arrow-left" label="Back" onPress={() => router.canGoBack() ? router.back() : router.replace("/(tabs)/shops")} />
        <AppText variant="caption" style={shop.eyebrow}>Meet the maker</AppText>
        <View style={{ width: 44 }} />
      </View>
      {!!bannerUrl && <Pressable accessibilityRole="button" accessibilityLabel="View shop banner"
        onPress={() => openViewerAt([bannerUrl], 0)}>
        <Image source={{ uri: bannerUrl }} style={{ width: "100%", height: 155, borderRadius: 18 }} />
      </Pressable>}
      {!!vendor && <>
        <View style={shop.row}>
          <View style={styles.avatarWrap}>
          {profileUrl ? (
            <Pressable style={styles.avatarPress} accessibilityRole="button" accessibilityLabel="View shop photo" onPress={() => openViewerAt([profileUrl], 0)}>
              <Image source={{ uri: profileUrl }} style={styles.avatarImg} />
            </Pressable>
          ) : <View style={styles.avatarFallback}>
            <AppText variant="subheading" style={{ color: "white" }}>{vendor.shop_name?.trim()[0]?.toUpperCase() || "K"}</AppText>
          </View>}
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="heading" accessibilityRole="header" style={shop.headline}>{displayText(vendor.shop_name)}</AppText>
            <AppText variant="caption" style={ui.muted}>
              {reviewSummary?.review_count ? `★ ${Number(reviewSummary.average_rating).toFixed(1)} · ${reviewSummary.review_count} reviews` : "No reviews yet"}
            </AppText>
          </View>
        </View>
        <View style={shop.row}>
          {["Collection", "About & reviews"].map((label, i) => (
            <Pressable key={label} accessibilityRole="tab" accessibilityState={{ selected: about === !!i }}
              onPress={() => setAbout(!!i)} style={[shop.pill, about === !!i && shop.selected]}>
              <AppText variant="label">{label}</AppText>
            </Pressable>
          ))}
        </View>
      </>}
    </View>
  );

  return (
    <View style={ui.screen}>
      {!vendor ? (
        <View style={shop.page}>
          {header}
          {loading ? <AppLoading label="Opening shop…" /> : vendorId ?
            <AppButton label="Retry loading shop" onPress={fetchVendor} /> : <AppText>Shop unavailable.</AppText>}
        </View>
      ) : !about ? <Catalogue vendorId={vendor.id} intro={header} /> : (
        <ScrollView contentContainerStyle={shop.page}>
          {header}
        <ReviewSummaryCard
          title="Ratings & Reviews"
          averageRating={reviewSummary?.average_rating ?? null}
          reviewCount={reviewSummary?.review_count ?? 0}
        />

        <Text style={styles.section}>Recent Comments</Text>
        <ReviewList
          reviews={reviews}
          emptyText="No reviews yet."
          showVendorReply
        />

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Services</Text>

          <BuyerProfileField
            label="Dyeing"
            value={vendor?.offers_dyeing ? "Available" : "Not available"}
          />
          <BuyerProfileField
            label="Tailoring"
            value={vendor?.offers_tailoring ? "Available" : "Not available"}
          />
          <BuyerProfileField
            label="Exports"
            value={vendor?.exports_enabled ? "Yes" : "No"}
          />
          {vendor?.exports_enabled ? (
            <BuyerProfileField
              label="Export Regions"
              value={joinOrDash(vendor?.export_regions)}
            />
          ) : null}
        </View>

        {!!shopImageUrls.length && <View style={styles.card}>
          <Text style={styles.sectionTitle}>Shop Images</Text>
              <Text style={styles.meta}>
                Tap any image to view full screen.
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.thumbRow}>
                  {shopImageUrls.map((u, idx) => (
                    <Pressable
                      key={`${u}-${idx}`}
                      onPress={() => openViewerAt(shopImageUrls, idx)}
                      style={({ pressed }) => [
                        styles.thumbWrap,
                        pressed ? styles.pressed : null,
                      ]}
                    >
                      <Image source={{ uri: u }} style={styles.thumb} />
                    </Pressable>
                  ))}
                </View>
              </ScrollView>
        </View>}

        {!!shopVideoUrls.length && <View style={styles.card}>
          <Text style={styles.sectionTitle}>Shop Videos</Text>

              {!!selectedVideoUrl ? (
                <View style={styles.videoBox}>
                  <VideoView
                    player={player}
                    style={styles.video}
                    fullscreenOptions={{ enable: true }}
                    allowsPictureInPicture
                  />
                </View>
              ) : null}

              <Text style={styles.meta}>
                Tap a thumbnail to play. Long-press to open externally.
              </Text>

              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.thumbRow}>
                  {shopVideoUrls.map((v, idx) => (
                    <Pressable
                      key={`${v}-${idx}`}
                      onPress={() => setSelectedVideoUrl(v)}
                      onLongPress={() => openExternal(v)}
                      style={({ pressed }) => [
                        styles.videoThumb,
                        selectedVideoUrl === v ? styles.videoThumbOn : null,
                        pressed ? styles.pressed : null,
                      ]}
                    >
                      <Text style={styles.videoThumbText}>Video {idx + 1}</Text>
                    </Pressable>
                  ))}
                </View>
              </ScrollView>
        </View>}
        </ScrollView>
      )}

      <Modal
        visible={viewerVisible}
        transparent
        onRequestClose={() => setViewerVisible(false)}
      >
        <View style={styles.viewerContainer}>
          <FlatList
            ref={flatListRef}
            data={gallery}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            keyExtractor={(_, i) => i.toString()}
            getItemLayout={(_, i) => ({
              length: width,
              offset: width * i,
              index: i,
            })}
            initialScrollIndex={Math.max(
              0,
              Math.min(currentIndex, Math.max(0, gallery.length - 1)),
            )}
            onScrollToIndexFailed={() => {
              // ignore
            }}
            onMomentumScrollEnd={(e) => {
              const next =
                Math.round(e.nativeEvent.contentOffset.x / width) || 0;
              setCurrentIndex(next);
            }}
            renderItem={({ item }) => (
              <View style={styles.viewerSlide}>
                <Image source={{ uri: item }} style={styles.viewerImage} />
              </View>
            )}
          />

          <Pressable
            style={styles.closeButton}
            onPress={() => setViewerVisible(false)}
          >
            <Text style={styles.closeText}>✕</Text>
          </Pressable>

          <View style={styles.indexCaption}>
            <Text style={styles.indexText}>
              {gallery.length ? currentIndex + 1 : 0} / {gallery.length}
            </Text>
          </View>
        </View>
      </Modal>
    </View>
  );
}
