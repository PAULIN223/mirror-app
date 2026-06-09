import { HeartOff } from 'lucide-react-native';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import ProductCard from '../components/ProductCard';
import { useFavorites } from '../context/FavoritesContext';

export default function FavorisTab() {
  const { favorites } = useFavorites();

  const renderHeader = () => (
    <Animated.View entering={FadeInUp.duration(400)}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Mes Favoris</Text>
        <Text style={styles.headerSubtitle}>
          {favorites.length} article(s) sauvegardé(s)
        </Text>
      </View>
    </Animated.View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        ListHeaderComponent={renderHeader}
        data={favorites}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ProductCard product={item} />}
        numColumns={2}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <HeartOff size={64} color="#D1D5DB" strokeWidth={1} style={styles.emptyIcon} />
            <Text style={styles.emptyText}>Votre liste est vide</Text>
            <Text style={styles.emptySubtext}>
              Appuyez sur le cœur d&apos;un produit pour l&apos;ajouter à vos favoris.
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  header: { paddingTop: 60, paddingBottom: 20, paddingHorizontal: 24 },
  headerTitle: { fontSize: 32, fontWeight: '900', color: '#111827', letterSpacing: -0.5 },
  headerSubtitle: { fontSize: 16, color: '#6B7280', marginTop: 4, fontWeight: '500' },
  list: { padding: 12, paddingBottom: 100, flexGrow: 1 },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40, marginTop: 40 },
  emptyIcon: { marginBottom: 24 },
  emptyText: { fontSize: 20, fontWeight: '800', color: '#111827', marginBottom: 8 },
  emptySubtext: { fontSize: 15, color: '#6B7280', textAlign: 'center', lineHeight: 22 },
});
