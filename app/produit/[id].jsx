import { Image } from 'expo-image';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronLeft, Heart, MessageCircle, Minus, Plus, ShoppingCart } from 'lucide-react-native';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Dimensions,
  FlatList,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useCart } from '../context/CartContext';
import { useFavorites } from '../context/FavoritesContext';
import { refetchIfNeeded } from '../services/csvService';
import { IMAGE_BLURHASH, isOutOfStock, optimizeGoogleDriveUrl } from '../services/imageUtils';

// Fonction pour obtenir la couleur hexadécimale
export default function ProduitDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { addToCart } = useCart();
  const { toggleFavorite, isFavorite } = useFavorites();

  const [quantity, setQuantity] = useState(1);
  const [selectedColor, setSelectedColor] = useState(null);
  const [selectedSize, setSelectedSize] = useState(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [updatedParams, setUpdatedParams] = useState({});
  const carouselRef = useRef(null);

  // Refresh au focus : met à jour les données du produit depuis le Google Sheet
  useFocusEffect(
    useCallback(() => {
      const refresh = async () => {
        const fresh = await refetchIfNeeded();
        if (fresh && fresh.length > 0) {
          const updated = fresh.find(p => p.id === params.id);
          if (updated) {
            setUpdatedParams({
              title: updated.title,
              price: String(updated.price),
              originalPrice: updated.originalPrice != null ? String(updated.originalPrice) : undefined,
              description: updated.description,
              stock: String(updated.stock),
              availability: updated.availability,
              colors: updated.colors,
              size: updated.size,
              brand: updated.brand,
              model: updated.model,
              moq: updated.moq,
              rupture: updated.rupture ? 'true' : '',
              images: JSON.stringify(updated.images),
            });
          }
        }
      };
      refresh();
    }, [params.id])
  );

  // Extraire les paramètres (updatedParams prend le dessus sur params quand disponible)
  const {
    id,
    title,
    price,
    originalPrice,
    image,
    category,
    subCategory,
    description,
    brand,
    model,
    moq,
    stock,
    rupture,
    availability
  } = { ...params, ...updatedParams };

  // Parser les images depuis le paramètre JSON string
  const product = { ...params, ...updatedParams };
  const parsedImages = useMemo(() => {
    if (Array.isArray(product.images)) return product.images;
    if (typeof product.images === 'string' && product.images.trim()) {
      try {
        const parsed = JSON.parse(product.images);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return [];
  }, [product.images]);

  const imagesList = (parsedImages.length > 0
    ? parsedImages
    : [product.image].filter(Boolean)
  ).map(item => optimizeGoogleDriveUrl(item));

  // Parser les couleurs depuis Google Sheets
  const availableColors = useMemo(() => {
    if (!product.colors) return [];
    return product.colors.split(',').map(c => c.trim()).filter(Boolean);
  }, [product.colors]);

  // Parser les tailles depuis le paramètre
  const availableSizes = useMemo(() => {
    if (!product.size) return [];
    return product.size.split(',').map(s => s.trim()).filter(Boolean);
  }, [product.size]);

  // Parser le stock
  const stockCount = useMemo(() => {
    return parseInt(stock) || 0;
  }, [stock]);

  const handleAddToCart = () => {
    // Vérifier si une couleur est requise
    if (availableColors.length > 0 && !selectedColor) {
      Alert.alert('Couleur requise', 'Veuillez choisir une couleur');
      return;
    }

    // Vérifier si une taille est requise
    if (availableSizes.length > 0 && !selectedSize) {
      Alert.alert('Taille requise', 'Veuillez choisir une taille');
      return;
    }

    // Vérifier le stock
    const unavailable = isOutOfStock({ stock: stockCount, rupture: rupture === true || rupture === 'true', availability });
    if (unavailable) {
      Alert.alert('Rupture de stock', 'Ce produit est malheureusement en rupture de stock.');
      return;
    }

    if (stockCount > 0 && quantity > stockCount) {
      Alert.alert('Stock insuffisant', `Il ne reste que ${stockCount} exemplaire(s) en stock.`);
      return;
    }

    const product = {
      id: id,
      title: title,
      price: parseFloat(price),
      image: optimizeGoogleDriveUrl(image),
      category: category,
      selectedColor: selectedColor,
      selectedSize: selectedSize,
      cartItemId: `${id}_${selectedColor || 'no-color'}_${selectedSize || 'no-size'}`,
      quantity: quantity
    };
    addToCart(product);

    Alert.alert('✅ Ajouté', 'Produit ajouté au panier !');
  };

  const decreaseQuantity = () => {
    if (quantity > 1) setQuantity(quantity - 1);
  };

  const increaseQuantity = () => {
    if (stockCount > 0 && quantity >= stockCount) {
      Alert.alert('Stock limite', `Vous ne pouvez pas dépasser ${stockCount} exemplaire(s).`);
      return;
    }
    setQuantity(quantity + 1);
  };

  const carouselSources = imagesList.length > 0 ? imagesList : [product.image].filter(Boolean).map(item => optimizeGoogleDriveUrl(item));
  const carouselImages = carouselSources.length > 0 ? carouselSources : ['https://via.placeholder.com/300'];

  const renderImageGallery = () => {
    return (
      <View style={styles.carouselContainer}>
        <FlatList
          ref={carouselRef}
          data={carouselImages}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          keyExtractor={(_, index) => `img-${index}`}
          onMomentumScrollEnd={(e) => {
            const index = Math.round(
              e.nativeEvent.contentOffset.x /
              e.nativeEvent.layoutMeasurement.width
            );
            setActiveIndex(index);
          }}
          renderItem={({ item }) => (
            <Image
              source={{ uri: optimizeGoogleDriveUrl(item) }}
              style={styles.carouselImage}
              placeholder={{ blurhash: IMAGE_BLURHASH }}
              cachePolicy="memory-disk"
              contentFit="cover"
              transition={200}
            />
          )}
        />

        {carouselImages.length > 1 && (
          <View style={styles.dotsContainer}>
            {carouselImages.map((_, index) => (
              <View
                key={index}
                style={[
                  styles.dot,
                  activeIndex === index
                    ? styles.dotActive
                    : styles.dotInactive
                ]}
              />
            ))}
          </View>
        )}

        {carouselImages.length > 1 && (
          <View style={styles.imageCounter}>
            <Text style={styles.imageCounterText}>
              {activeIndex + 1}/{carouselImages.length}
            </Text>
          </View>
        )}
      </View>
    );
  };

  const handleMessageProduct = () => {
    router.push({
      pathname: '/(tabs)/messages',
      params: {
        productId: id,
        productTitle: title || 'Produit',
        productPrice: price || '0',
        productImage: carouselImages[0] || image || '',
      },
    });
  };

  const isFav = isFavorite(id);
  const isProductOutOfStock = isOutOfStock({ stock: stockCount, rupture: rupture === true || rupture === 'true', availability });

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {renderImageGallery()}

        {/* Floating Header Actions over image */}
        <View style={styles.floatingHeader}>
        <TouchableOpacity style={styles.actionButton} onPress={() => router.back()}>
            <ChevronLeft color="#111827" size={28} />
          </TouchableOpacity>
          <View style={styles.floatingActionsRight}>
            <TouchableOpacity style={styles.actionButton} onPress={handleMessageProduct}>
              <MessageCircle color="#111827" size={23} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionButton} onPress={() => toggleFavorite({ id, title, price, image, category })}>
              <Heart 
                color={isFav ? "#DC2626" : "#111827"} 
                fill={isFav ? "#DC2626" : "transparent"} 
                size={24} 
              />
            </TouchableOpacity>
          </View>
        </View>

        <Animated.View entering={FadeInDown.duration(400)} style={styles.content}>
          <View style={styles.headerIndicator} />
          
          <View style={styles.titleSection}>
            <View style={{ flex: 1, paddingRight: 16 }}>
              <View style={styles.categoryBadge}>
                <Text style={styles.categoryText}>
                  {category || 'Autre'} {subCategory ? `> ${subCategory}` : ''}
                </Text>
              </View>
              <Text style={styles.title}>{title || 'Produit'}</Text>
            </View>
            
            <View style={styles.priceContainer}>
              <Text style={styles.price}>{Math.round(parseFloat(price || 0)).toLocaleString()} FCFA</Text>
              {originalPrice && parseFloat(originalPrice) > parseFloat(price) && (
                <Text style={styles.originalPrice}>
                  {Math.round(parseFloat(originalPrice)).toLocaleString()} FCFA
                </Text>
              )}
            </View>
          </View>

          {/* Informations supplémentaires */}
          <View style={styles.infoGrid}>
            {brand && (
              <View style={styles.infoCard}>
                <Text style={styles.infoLabel}>Marque</Text>
                <Text style={styles.infoValue}>{brand}</Text>
              </View>
            )}
            {model && (
              <View style={styles.infoCard}>
                <Text style={styles.infoLabel}>Modèle</Text>
                <Text style={styles.infoValue}>{model}</Text>
              </View>
            )}
            {moq && (
              <View style={styles.infoCard}>
                <Text style={styles.infoLabel}>MOQ</Text>
                <Text style={styles.infoValue}>{moq}</Text>
              </View>
            )}
            {stockCount > 0 && (
              <View style={[styles.infoCard, stockCount < 10 && styles.infoCardWarning]}>
                <Text style={styles.infoLabel}>Stock</Text>
                <Text style={[styles.infoValue, stockCount < 10 && styles.lowStock]}>
                  {stockCount} dispo
                </Text>
              </View>
            )}
          </View>

          {/* Section Couleurs */}
          {availableColors.length > 0 && (
            <View style={styles.optionSection}>
              <Text style={styles.optionTitle}>
                Couleur :
                <Text style={styles.optionSelected}>
                  {selectedColor || ' Choisir'}
                </Text>
              </Text>
              <View style={styles.optionRow}>
                {availableColors.map((color) => (
                  <TouchableOpacity
                    key={color}
                    style={[
                      styles.optionChip,
                      selectedColor === color && styles.optionChipActive
                    ]}
                    onPress={() => {
                      setSelectedColor(color);
                      const index = availableColors.indexOf(color);
                      if (carouselImages.length > index && index >= 0) {
                        setActiveIndex(index);
                        carouselRef.current?.scrollToIndex({ index, animated: true });
                      }
                    }}
                  >
                    <Text style={[
                      styles.optionChipText,
                      selectedColor === color && styles.optionChipTextActive
                    ]}>
                      {color}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* Section Tailles */}
          {availableSizes.length > 0 && (
            <View style={styles.optionSection}>
              <Text style={styles.optionTitle}>
                Taille :
                <Text style={styles.optionSelected}>
                  {selectedSize || ' Choisir'}
                </Text>
              </Text>
              <View style={styles.optionRow}>
                {availableSizes.map((size) => (
                  <TouchableOpacity
                    key={size}
                    style={[
                      styles.optionChip,
                      selectedSize === size && styles.optionChipActive
                    ]}
                    onPress={() => setSelectedSize(size)}
                  >
                    <Text style={[
                      styles.optionChipText,
                      selectedSize === size && styles.optionChipTextActive
                    ]}>
                      {size}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {description && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Description</Text>
              <Text style={styles.description}>{description}</Text>
            </View>
          )}
        </Animated.View>
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.quantityContainer}>
          <TouchableOpacity style={styles.quantityButton} onPress={decreaseQuantity}>
            <Minus color="#111827" size={18} />
          </TouchableOpacity>
          <TextInput
            style={styles.quantityInput}
            value={String(quantity)}
            editable={false}
          />
          <TouchableOpacity style={styles.quantityButton} onPress={increaseQuantity}>
            <Plus color="#111827" size={18} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.addButton, isProductOutOfStock && styles.addButtonDisabled]}
          onPress={handleAddToCart}
          disabled={isProductOutOfStock}
        >
          <ShoppingCart color="#FFFFFF" size={20} />
          <Text style={styles.addButtonText}>
            {isProductOutOfStock ? 'Indisponible' : 'Ajouter'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  scrollContent: { paddingBottom: 100 },
  floatingHeader: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 40,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    zIndex: 100,
  },
  actionButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  floatingActionsRight: {
    flexDirection: 'row',
    gap: 10,
  },
  carouselContainer: {
    position: 'relative',
    width: '100%',
    height: 350,
    backgroundColor: '#F3F4F6'
  },
  carouselImage: {
    width: Dimensions.get('window').width,
    height: 350,
  },
  dotsContainer: {
    position: 'absolute',
    bottom: 16,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dotActive: {
    backgroundColor: '#E63232',
    width: 20,
    borderRadius: 4,
  },
  dotInactive: {
    backgroundColor: '#D1D5DB',
  },
  imageCounter: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  imageCounterText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  content: {
    padding: 24,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    marginTop: -32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 10,
  },
  headerIndicator: {
    width: 40,
    height: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 24,
  },
  titleSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 24,
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginBottom: 12,
  },
  categoryText: { color: '#DC2626', fontSize: 12, fontWeight: '700', textTransform: 'uppercase' },
  title: { fontSize: 26, fontWeight: '900', color: '#111827', lineHeight: 32 },
  priceContainer: {
    alignItems: 'flex-end',
  },
  price: { fontSize: 26, fontWeight: '900', color: '#DC2626' },
  originalPrice: {
    fontSize: 16,
    color: '#9CA3AF',
    textDecorationLine: 'line-through',
    marginTop: 4,
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  infoCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#F9FAFB',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  infoCardWarning: {
    backgroundColor: '#FEF3C7',
    borderColor: '#FDE68A',
  },
  infoLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
  },
  lowStock: {
    color: '#D97706',
  },
  section: { marginBottom: 28 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: '#111827', marginBottom: 16 },
  required: { color: '#DC2626' },
  optionSection: {
    marginBottom: 20,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  optionSelected: {
    color: '#E63232',
    fontWeight: '700',
  },
  optionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  optionChipActive: {
    borderColor: '#E63232',
    backgroundColor: '#FFF5F5',
  },
  optionChipText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '600',
  },
  optionChipTextActive: {
    color: '#E63232',
    fontWeight: '700',
  },
  colorsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  colorButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#F3F4F6',
  },
  colorButtonSelected: {
    borderColor: '#DC2626',
    transform: [{ scale: 1.1 }]
  },
  colorCheck: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  sizesContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  sizeButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    minWidth: 50,
    alignItems: 'center',
  },
  sizeButtonSelected: {
    borderColor: '#111827',
    backgroundColor: '#111827',
  },
  sizeButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#374151',
  },
  sizeButtonTextSelected: {
    color: '#FFFFFF',
  },
  description: { fontSize: 15, color: '#4B5563', lineHeight: 24 },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 10,
  },
  quantityContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F3F4F6', borderRadius: 20, padding: 4 },
  quantityButton: {
    width: 40,
    height: 40,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  quantityInput: {
    width: 40,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
  },
  addButton: {
    flex: 1,
    flexDirection: 'row',
    marginLeft: 16,
    backgroundColor: '#DC2626',
    paddingVertical: 16,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  addButtonDisabled: {
    backgroundColor: '#E5E7EB',
    shadowOpacity: 0,
  },
  addButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
});
