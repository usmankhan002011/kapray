import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { getCertificateUrls } from "@/services/media/media";

export function useCertificateUrls(paths: string[] | null | undefined) {
  const [urls, setUrls] = useState<string[]>([]);

  useFocusEffect(useCallback(() => {
    setUrls([]);
    if (!paths?.length) return;
    let active = true;
    const refresh = async () => {
      const signed = await getCertificateUrls(paths).catch(() => []);
      if (active) setUrls(signed);
    };
    void refresh();
    const timer = setInterval(refresh, 9 * 60 * 1000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [paths]));

  return urls;
}
