import { useFocusEffect } from 'expo-router';
import { Search, X } from 'lucide-react-native';
import { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import ProductCard from '../components/ProductCard';
import ProductSkeletonGrid from '../components/ProductSkeletonGrid';
import { useProductsData } from '../hooks/useProductsData';

export default function ProduitsTab() {
  const { products, loading, refreshing, error, syncError, syncLabel, loadProducts, refreshIfNeeded, onRefresh } = useProductsData();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const categories = useMemo(() => {
    const allCategories = products.map(p => p.category).filter(Boolean);
    const uniqueCategories = [...new Set(allCategories)];
    return ['Tous', ...uniqueCategories];
  }, [products]);

  const filteredProducts = useMemo(() => {
    let filtered = products;

    if (selectedCategory !== 'all' && selectedCategory !== 'Tous') {
      filtered = filtered.filter(p => p.category === selectedCategory);
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(p =>
        p.title?.toLowerCase().includes(query) ||
        p.category?.toLowerCase().includes(query) ||
        p.brand?.toLowerCase().includes(query)
      );
    }

    return filtered;
  }, [products, selectedCategory, searchQuery]);

  useFocusEffect(
    useCallback(() => {
      refreshIfNeeded();
    }, [refreshIfNeeded])
  );

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Nos Produits</Text>
        </View>
        <ProductSkeletonGrid />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Nos Produits</Text>
        </View>
        <View style={styles.errorContainer}>
          <Text style={styles.errorIcon}>⚠️</Text>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadProducts}>
            <Text style={styles.retryButtonText}>Réessayer</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Animated.View entering={FadeInUp.duration(400)}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Explorez</Text>
          <Text style={styles.headerSubtitle}>{filteredProducts.length} article(s) trouvé(s)</Text>
          <View style={styles.syncRow}>
            <View style={styles.syncDot} />
            <Text style={styles.syncText}>{syncError || syncLabel}</Text>
          </View>
        </View>

        <View style={styles.searchContainer}>
          <Search size={20} color="#9CA3AF" style={styles.searchIcon} strokeWidth={2.5} />
          <TextInput
            style={styles.searchInput}
            placeholder="Rechercher un produit, marque..."
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCorrect={false}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearButton}>
              <X size={18} color="#9CA3AF" strokeWidth={3} />
            </TouchableOpacity>
          )}
        </View>

        {categories.length > 1 && (
          <View style={styles.categoriesContainer}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoriesScroll}>
              {categories.map((category, index) => (
                <TouchableOpacity
                  key={index}
                  style={[styles.categoryPill, (selectedCategory === category || (category === 'Tous' && selectedCategory === 'all')) && styles.categoryPillActive]}
                  onPress={() => setSelectedCategory(category === 'Tous' ? 'all' : category)}
                >
                  <Text style={[styles.categoryText, (selectedCategory === category || (category === 'Tous' && selectedCategory === 'all')) && styles.categoryTextActive]}>
                    {category}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}
      </Animated.View>

      {products.length > 0 ? (
        <FlatList
          data={filteredProducts}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <ProductCard product={item} />}
          numColumns={2}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#DC2626']} />}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>🔍</Text>
              <Text style={styles.emptyText}>Aucun produit trouvé</Text>
            </View>
          }
        />
      ) : (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>📦</Text>
          <Text style={styles.emptyText}>Aucun produit disponible</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 12, fontSize: 16, color: '#6B7280' },
  errorContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  errorIcon: { fontSize: 50, marginBottom: 16 },
  errorText: { fontSize: 16, color: '#DC2626', textAlign: 'center', marginBottom: 20 },
  retryButton: { backgroundColor: '#DC2626', paddingVertical: 12, paddingHorizontal: 24, borderRadius: 20 },
  retryButtonText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  header: { backgroundColor: '#FFFFFF', paddingTop: 60, paddingBottom: 16, paddingHorizontal: 24 },
  headerTitle: { fontSize: 32, fontWeight: '900', color: '#111827', letterSpacing: -0.5 },
  headerSubtitle: { fontSize: 15, color: '#6B7280', marginTop: 4, fontWeight: '500' },
  syncRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10, gap: 8 },
  syncDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#16A34A' },
  syncText: { fontSize: 12, color: '#6B7280', fontWeight: '600' },
  searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F9FAFB', marginHorizontal: 24, marginTop: 4, paddingHorizontal: 16, borderRadius: 20, height: 56, borderWidth: 1, borderColor: '#F3F4F6' },
  searchIcon: { marginRight: 12 },
  searchInput: { flex: 1, fontSize: 16, color: '#111827', fontWeight: '500' },
  clearButton: { padding: 4, backgroundColor: '#F3F4F6', borderRadius: 12 },
  categoriesContainer: { marginTop: 20, marginBottom: 12, paddingBottom: 4 },
  categoriesScroll: { paddingHorizontal: 24, gap: 10 },
  categoryPill: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5E7EB' },
  categoryPillActive: { backgroundColor: '#111827', borderColor: '#111827' },
  categoryText: { fontSize: 14, color: '#6B7280', fontWeight: '700' },
  categoryTextActive: { color: '#FFFFFF', fontWeight: '800' },
  list: { padding: 12, paddingBottom: 100 },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  emptyIcon: { fontSize: 50, marginBottom: 16 },
  emptyText: { fontSize: 18, fontWeight: '600', color: '#1F2937' },
});
