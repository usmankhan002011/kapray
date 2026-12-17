import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { loadCatalogPage, type CatalogScope } from "@/services/catalog/catalog";
import type { Names, ProductRow } from "@/utils/kapray/catalog";

const pageSize = 30;

export function useCatalog(scope: CatalogScope) {
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [names, setNames] = useState<Names>({});
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState(false);
  const request = useRef(0);
  const offset = useRef(0);
  const previous = useRef(scope);
  const loading = useRef(false);

  const load = useCallback(async (refresh = false) => {
    if ((loading.current || previous.current !== scope) && !refresh) return;
    const key = ++request.current;
    const changed = previous.current !== scope;
    previous.current = scope;
    if (changed) {
      setMore(false);
      setProducts([]);
      offset.current = 0;
    }
    setBusy(true);
    loading.current = true;
    setError(false);
    try {
      if (scope.savedIds?.length === 0) {
        setProducts([]);
        setMore(false);
        return;
      }
      const from = refresh ? 0 : offset.current;
      const size = refresh ? Math.max(offset.current, pageSize) : pageSize;
      const page = await loadCatalogPage(from, size, scope);
      if (key !== request.current) return;
      const rows = page.rows as ProductRow[];
      if (!from) setNames(page.names);
      offset.current = from + rows.length;
      setProducts(old => {
        if (!from) return rows;
        const seen = new Set(old.map(p => p.id));
        return [...old, ...rows.filter(p => !seen.has(p.id))];
      });
      setMore(page.more);
    } catch {
      if (key === request.current) setError(true);
    } finally {
      if (key === request.current) {
        loading.current = false;
        setBusy(false);
      }
    }
  }, [scope]);

  useFocusEffect(useCallback(() => {
    void load(true);
    return () => { request.current++; loading.current = false; };
  }, [load]));

  return { products, names, busy, more, error, load };
}
