import { Image } from 'expo-image';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import {
  getProducts,
  getProductsSyncMeta,
  refreshProductsFromRemote,
  refetchIfNeeded,
  subscribeToProducts
} from '../services/csvService';
import { optimizeGoogleDriveUrl } from '../services/imageUtils';

export const REFRESH_INTERVAL_MINUTES = 5;

const getSyncLabel = (lastSyncAt, now) => {
  if (!lastSyncAt) return 'Synchronisation en attente';
  const minutes = Math.max(0, Math.floor((now - lastSyncAt) / 60000));
  if (minutes < 1) return 'Mis a jour maintenant';
  return `Mis a jour il y a ${minutes} min`;
};

export function useProductsData() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [syncError, setSyncError] = useState(null);
  const [lastSyncAt, setLastSyncAt] = useState(null);
  const [now, setNow] = useState(Date.now());
  const appState = useRef(AppState.currentState);

  const updateProducts = useCallback((nextProducts, meta = {}) => {
    if (nextProducts && nextProducts.length > 0) {
      setProducts(nextProducts);
    }
    const syncMeta = getProductsSyncMeta();
    const nextSyncTime = meta.lastFetchTime || syncMeta.lastFetchTime;
    if (nextSyncTime) setLastSyncAt(nextSyncTime);
    if (meta.lastFetchError || syncMeta.lastFetchError) {
      setSyncError('Mise a jour impossible, donnees locales affichees');
    } else {
      setSyncError(null);
    }
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getProducts(false);
      updateProducts(data);
    } catch (err) {
      console.error('Error:', err);
      setError(err.message);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [updateProducts]);

  const refreshSilently = useCallback(async () => {
    const result = await refreshProductsFromRemote();
    updateProducts(result.products, result);
    if (!result.success) {
      setSyncError('Mise a jour impossible, donnees locales affichees');
    }
    return result;
  }, [updateProducts]);

  const refreshIfNeeded = useCallback(async () => {
    const fresh = await refetchIfNeeded();
    updateProducts(fresh);
  }, [updateProducts]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshSilently();
    } finally {
      setRefreshing(false);
    }
  }, [refreshSilently]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    const unsubscribe = subscribeToProducts((fresh, meta) => {
      updateProducts(fresh, meta);
    });
    return unsubscribe;
  }, [updateProducts]);

  useEffect(() => {
    const intervalId = setInterval(refreshSilently, REFRESH_INTERVAL_MINUTES * 60 * 1000);
    return () => clearInterval(intervalId);
  }, [refreshSilently]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      const wasInactive = appState.current.match(/inactive|background/);
      if (wasInactive && nextAppState === 'active') {
        refreshSilently();
      }
      appState.current = nextAppState;
    });

    return () => subscription.remove();
  }, [refreshSilently]);

  useEffect(() => {
    const tickId = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(tickId);
  }, []);

  useEffect(() => {
    const urls = products
      .flatMap(product => [product.image, ...(product.images || [])])
      .filter(Boolean)
      .map(url => optimizeGoogleDriveUrl(url));

    const uniqueUrls = [...new Set(urls)];
    if (uniqueUrls.length > 0) {
      Image.prefetch(uniqueUrls, 'memory-disk').catch((err) => {
        console.warn('Image prefetch failed:', err);
      });
    }
  }, [products]);

  const syncLabel = useMemo(() => getSyncLabel(lastSyncAt, now), [lastSyncAt, now]);

  return {
    products,
    loading,
    refreshing,
    error,
    syncError,
    syncLabel,
    loadProducts,
    refreshIfNeeded,
    onRefresh,
  };
}
