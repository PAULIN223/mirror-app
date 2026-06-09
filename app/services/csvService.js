import AsyncStorage from '@react-native-async-storage/async-storage';
import { optimizeGoogleDriveUrl } from './imageUtils';

// URL du Google Sheet en CSV — déclarée ICI UNIQUEMENT
const SHEET_URL =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vR8sUpX9SKEoYOPllQE9JPva3KjJj0F82KDl83KRiIXPDorcTpnWorpN3zEFKk69VSAOS_Zkuv6773K/pub?output=csv';

const CACHE_DURATION = 30 * 60 * 1000; // 30 minutes
const FETCH_TIMEOUT  = 30000;           // 30 secondes
const STORAGE_KEY_PRODUCTS = 'cached_products';
const STORAGE_KEY_TIME     = 'cache_time';

// Cache mémoire (perdu si l'app est fermée)
let cachedProducts = null;
let lastFetchTime  = null;
let lastFetchError = null;

// ─── Callbacks d'abonnement (pour notifier les écrans après un fetch BG) ───
const listeners = new Set();
export function subscribeToProducts(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
function notifyListeners(products, meta = {}) {
  listeners.forEach(cb => cb(products, meta));
}

// ─── Persistance AsyncStorage ──────────────────────────────────────────────

async function saveToStorage(products) {
  try {
    await AsyncStorage.setItem(STORAGE_KEY_PRODUCTS, JSON.stringify(products));
    await AsyncStorage.setItem(STORAGE_KEY_TIME, Date.now().toString());
  } catch (e) {
    console.warn('csvService: impossible de sauvegarder dans AsyncStorage', e);
  }
}

async function loadFromStorage() {
  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEY_PRODUCTS);
    const time  = await AsyncStorage.getItem(STORAGE_KEY_TIME);
    if (saved) {
      cachedProducts = JSON.parse(saved);
      lastFetchTime  = time ? parseInt(time) : null;
      console.log(`csvService: ${cachedProducts.length} produits chargés depuis AsyncStorage`);
    }
  } catch (e) {
    console.warn('csvService: impossible de lire AsyncStorage', e);
  }
}

// Chargement du cache persistant au démarrage du module
let storageLoaded = false;
let storageLoadPromise = null;

function ensureStorageLoaded() {
  if (storageLoaded) return Promise.resolve();
  if (!storageLoadPromise) {
    storageLoadPromise = loadFromStorage().then(() => {
      storageLoaded = true;
    });
  }
  return storageLoadPromise;
}

// ─── Parsing CSV ───────────────────────────────────────────────────────────

function parseCSV(csvText) {
  const lines = csvText.split('\n').filter(line => line.trim());
  if (lines.length < 2) return [];

  const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/"/g, ''));
  const products = [];

  for (let i = 1; i < lines.length; i++) {
    const values = [];
    let current  = '';
    let inQuotes = false;

    for (const char of lines[i]) {
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        values.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    values.push(current.trim());

    const product = {};
    headers.forEach((header, index) => {
      product[header] = values[index] || '';
    });

    const cleanPrice = (val) => {
      if (!val) return 0;
      return parseFloat(String(val).replace(/\s/g, '').replace(/,/g, '')) || 0;
    };

    const name  = product.name || product.nom || product.title || '';
    const price = cleanPrice(product.price || product.prix || 0);

    if (name && price > 0) {
      const availability = (product.availability || product.disponibilite || '').toLowerCase().trim();
      if (availability === 'hide') continue;

      const discountedPrice = product['discounted price'] || product['discountedprice'] || product['prix réduit'];
      const finalPrice = discountedPrice ? cleanPrice(discountedPrice) : price;
      const originalPrice = discountedPrice ? price : null;
      const imageUrl =
        product['image principale']  ||
        product['image principale '] ||
        product.image                ||
        product.imageprincipale;
      const images = [
        product['image principale'] || product['image principale '] || imageUrl,
        product['image 1'],
        product['image 2'],
        product['image 3'],
        product['image 4'],
        product['image 5'],
        product['image 6'],
        product['image 7'],
        product['image 8'],
        product['image 9'],
        product['image 10'],
        product['image 11'],
        product['image 12'],
        product['image 13'],
        product['image 14'],
        product['image 15'],
        product['image 16'],
        product['image 17'],
        product['image 18'],
        product['image 19'],
        product['image 20'],
      ].filter(img => img && img.trim() !== '').map(img => optimizeGoogleDriveUrl(img));

      products.push({
        id: product.code || `product-${i}`,
        title: name,
        price: finalPrice,
        originalPrice: originalPrice,
        image: optimizeGoogleDriveUrl(imageUrl),
        images,
        category: (
          product.category   ||
          product.categorie  ||
          product.catégorie  ||
          'Autre'
        ).split(',')[0].trim(),
        subCategory:
          product['sub category']     ||
          product.subcategory         ||
          product['sous-catégorie']   ||
          '',
        brand:       product.marque || product.brand,
        stock:       parseInt(product.stock || 0),
        rupture:     String(product.rupture || '').toLowerCase() === 'true',
        description: product.description || product.desc,
        colors:      product.color || product.couleur,
        size:        product.size  || product.taille,
        model:       product.model,
        moq:         product.moq   || product['quantité minimum'] || '',
        availability,
      });
    }
  }

  return products;
}

// ─── Fetch avec timeout ────────────────────────────────────────────────────

async function fetchCSV() {
  const controller = new AbortController();
  const timeoutId  = setTimeout(() => controller.abort(), FETCH_TIMEOUT);

  try {
    const response = await fetch(`${SHEET_URL}&t=${Date.now()}`, {
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.text();
  } catch (e) {
    clearTimeout(timeoutId);
    throw e;
  }
}

// ─── Fetch avec retry (3 tentatives, 2 s d'intervalle) ────────────────────

async function fetchWithRetry(retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      const csvText  = await fetchCSV();
      const products = parseCSV(csvText);

      cachedProducts = products;
      lastFetchTime  = Date.now();
      lastFetchError = null;
      await saveToStorage(products);

      return products;
    } catch (error) {
      lastFetchError = error;
      if (i < retries - 1) {
        console.log(`csvService: retry ${i + 1}/${retries}...`);
        await new Promise(r => setTimeout(r, 2000));
      } else {
        console.error('csvService: toutes les tentatives ont échoué', error);
      }
    }
  }
  return null; // échec final
}

// ─── Fetch silencieux en arrière-plan ─────────────────────────────────────

let backgroundFetchRunning = false;

function fetchInBackground() {
  if (backgroundFetchRunning) return;
  backgroundFetchRunning = true;

  fetchWithRetry(3)
    .then(products => {
      if (products && products.length > 0) {
        console.log(`csvService: mise à jour BG — ${products.length} produits`);
        notifyListeners(products, { lastFetchTime, lastFetchError: null });
      }
    })
    .finally(() => {
      backgroundFetchRunning = false;
    });
}

// ─── API publique ──────────────────────────────────────────────────────────

/**
 * Retourne les produits.
 * - Si le cache mémoire ou AsyncStorage est disponible → retour IMMÉDIAT
 *   + fetch en arrière-plan si le cache est expiré ou forceRefresh = true
 * - Si aucun cache → attend le premier fetch (avec retry)
 *
 * @param {boolean} forceRefresh — force un nouveau fetch même si le cache est valide
 */
export async function getProducts(forceRefresh = false) {
  await ensureStorageLoaded();

  const now          = Date.now();
  const cacheExpired = !lastFetchTime || now - lastFetchTime > CACHE_DURATION;
  const hasCache     = cachedProducts && cachedProducts.length > 0;

  // Cache disponible → retour immédiat + fetch BG si nécessaire
  if (hasCache) {
    if (forceRefresh || cacheExpired) {
      fetchInBackground();
    }
    return cachedProducts;
  }

  // Aucun cache → premier lancement, on attend le fetch
  const products = await fetchWithRetry(3);
  return products || [];
}

export async function refreshProductsFromRemote() {
  await ensureStorageLoaded();
  const products = await fetchWithRetry(3);

  if (products && products.length > 0) {
    notifyListeners(products, { lastFetchTime, lastFetchError: null });
    return { products, success: true, lastFetchTime };
  }

  return {
    products: cachedProducts || [],
    success: false,
    lastFetchTime,
    error: lastFetchError,
  };
}

export function getProductsSyncMeta() {
  return {
    lastFetchTime,
    lastFetchError,
  };
}

/**
 * Refetch si le cache a expiré (> 30 min).
 * Sinon retourne le cache immédiatement.
 * Notifie les listeners après un fetch réussi.
 */
export async function refetchIfNeeded() {
  await ensureStorageLoaded();

  const now          = Date.now();
  const cacheExpired = !lastFetchTime || now - lastFetchTime > CACHE_DURATION;

  if (cacheExpired) {
    const products = await fetchWithRetry(3);
    return products || cachedProducts || [];
  }

  return cachedProducts || [];
}
