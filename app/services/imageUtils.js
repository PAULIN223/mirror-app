export const IMAGE_BLURHASH = 'LKO2?U%2Tw=w]~RBVZRi};RPxuwH';

export function optimizeGoogleDriveUrl(url, size = 400) {
  if (!url || typeof url !== 'string') return url;

  const trimmedUrl = url.trim();
  const idMatch =
    trimmedUrl.match(/[?&]id=([^&]+)/) ||
    trimmedUrl.match(/\/file\/d\/([^/]+)/) ||
    trimmedUrl.match(/\/d\/([^/]+)/);

  if (!idMatch?.[1]) return trimmedUrl;

  return `https://drive.google.com/thumbnail?id=${idMatch[1]}&sz=w${size}`;
}

export function isOutOfStock(product) {
  if (!product) return false;
  return (
    product.stock === 0 ||
    product.stock === '0' ||
    product.rupture === true ||
    String(product.availability || '').toLowerCase() === 'out of stock'
  );
}
