import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Heart } from 'lucide-react-native';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useCart } from '../context/CartContext';
import { useFavorites } from '../context/FavoritesContext';
import { IMAGE_BLURHASH, isOutOfStock, optimizeGoogleDriveUrl } from '../services/imageUtils';

const ProductCard = ({ product }) => {
  const { addToCart } = useCart();
  const { toggleFavorite, isFavorite } = useFavorites();
  const router = useRouter();
  const productImage = optimizeGoogleDriveUrl(product.image) || 'https://via.placeholder.com/150';
  const outOfStock = isOutOfStock(product);

  const handlePress = () => {
    router.push({
      pathname: '/produit/[id]',
      params: {
        id: product.id,
        title: product.title,
        price: product.price,
        originalPrice: product.originalPrice || '',
        image: productImage,
        category: product.category || 'Autre',
        subCategory: product.subCategory || '',
        description: product.description || 'Aucune description disponible.',
        colors: product.colors || '',
        brand: product.brand || '',
        size: product.size || '',
        model: product.model || '',
        moq: product.moq || '',
        stock: product.stock || 0,
        rupture: product.rupture ? 'true' : '',
        availability: product.availability || '',
        images: product.images ? JSON.stringify(product.images) : ''
      }
    });
  };

  return (
    <TouchableOpacity style={styles.card} onPress={handlePress} activeOpacity={0.8}>
      <View style={styles.imageContainer}>
        <Image
          source={productImage}
          style={styles.image}
          placeholder={{ blurhash: IMAGE_BLURHASH }}
          cachePolicy="memory-disk"
          contentFit="cover"
          transition={200}
        />
        {outOfStock && (
          <View style={styles.outOfStockOverlay}>
            <View style={styles.outOfStockBadge}>
              <Text style={styles.outOfStockText}>Rupture de stock</Text>
            </View>
          </View>
        )}
        {product.originalPrice && product.originalPrice > product.price && (
          <View style={styles.discountBadge}>
            <Text style={styles.discountText}>
              -{Math.round((1 - product.price / product.originalPrice) * 100)}%
            </Text>
          </View>
        )}
        <TouchableOpacity 
          style={styles.favoriteButton} 
          onPress={() => toggleFavorite(product)}
        >
          <Heart 
            size={20} 
            color={isFavorite(product.id) ? '#DC2626' : '#9CA3AF'} 
            fill={isFavorite(product.id) ? '#DC2626' : 'transparent'}
          />
        </TouchableOpacity>
      </View>
      <View style={styles.content}>
        <Text style={styles.title} numberOfLines={2}>{product.title}</Text>
        <Text style={styles.category}>{product.category || 'Autre'}</Text>
        <View style={styles.priceContainer}>
          <Text style={styles.price}>{Math.round(product.price).toLocaleString()} FCFA</Text>
          {product.originalPrice && product.originalPrice > product.price && (
            <Text style={styles.originalPrice}>{Math.round(product.originalPrice).toLocaleString()} FCFA</Text>
          )}
        </View>
        {product.colors && (
          <Text style={styles.colors} numberOfLines={1}>Couleurs: {product.colors}</Text>
        )}
        {product.brand && (
          <Text style={styles.brand}>Marque: {product.brand}</Text>
        )}
        <TouchableOpacity
          style={[styles.button, outOfStock && styles.buttonDisabled]}
          onPress={() => addToCart(product)}
          disabled={outOfStock}
        >
          <Text style={styles.buttonText}>
            {outOfStock ? 'Rupture de stock' : 'Ajouter au panier'}
          </Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    margin: 8,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    overflow: 'hidden',
    width: '47%',
  },
  imageContainer: {
    position: 'relative',
  },
  image: { width: '100%', height: 160, backgroundColor: '#F9FAFB' },
  outOfStockOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  discountBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: '#DC2626',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  discountText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
  },
  outOfStockBadge: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  outOfStockText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  favoriteButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#FFFFFF',
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  content: { padding: 14 },
  title: { fontSize: 13, fontWeight: '700', color: '#111827', marginBottom: 6, minHeight: 36, lineHeight: 18 },
  category: { fontSize: 11, color: '#6B7280', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  price: { fontSize: 17, fontWeight: '900', color: '#DC2626', marginBottom: 6 },
  originalPrice: {
    fontSize: 13,
    color: '#9CA3AF',
    textDecorationLine: 'line-through',
    marginBottom: 6,
  },
  colors: { fontSize: 11, color: '#6B7280', marginBottom: 4 },
  brand: { fontSize: 11, color: '#6B7280', marginBottom: 12 },
  button: {
    backgroundColor: '#DC2626',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 20,
    alignItems: 'center',
    marginTop: 'auto',
  },
  buttonDisabled: {
    backgroundColor: '#E5E7EB',
  },
  buttonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
});

export default ProductCard;
