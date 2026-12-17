import { useSyncExternalStore } from "react";
import { Alert } from "react-native";
import { loadFavouriteProductIds, saveFavouriteProductIds } from "@/utils/favourites";

const listeners = new Set<() => void>();
let ids = new Set<number>();
let writes: Promise<void> | undefined;

function publish(next: Set<number>) {
  ids = next;
  listeners.forEach(notify => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  writes ??= loadFavouriteProductIds().then(publish).catch(() => {
    writes = undefined;
    Alert.alert("Couldn’t load saved pieces", "Please try again.");
  });
  return () => { listeners.delete(notify); };
}

export function useFavourites() {
  return useSyncExternalStore(subscribe, () => ids, () => ids);
}

export function toggleFavourite(id: number) {
  // Serialize taps so screens always agree with the last successful write.
  writes = (writes ?? loadFavouriteProductIds().then(publish)).then(async () => {
    const next = new Set(ids);
    if (!next.delete(id)) next.add(id);
    await saveFavouriteProductIds(next);
    publish(next);
  }).catch(() => Alert.alert("Couldn’t update saved pieces", "Please try again."));
}
