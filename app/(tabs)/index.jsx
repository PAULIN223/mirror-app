import { useFocusEffect, useRouter } from 'expo-router';
import { Bell, CreditCard, FileText, MessageCircle } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import ProductCard from '../components/ProductCard';
import { useLanguage } from '../context/LanguageContext';
import { useMessages } from '../context/MessageContext';
import { useTheme } from '../context/ThemeContext';
import { getProducts, refetchIfNeeded } from '../services/csvService';

export default function HomeScreen() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [debug, setDebug] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Tout');

  const categories = useMemo(() => {
    const cats = new Set(products.map(p => p.category));
    return ['Tout', ...Array.from(cats)].filter(c => c !== 'Autre' && c !== '');
  }, [products]);

  const router = useRouter();
  const { unreadCount } = useMessages();
  const { theme } = useTheme();
  const { language } = useLanguage();

  const welcomeTitle = language === 'English' ? 'Welcome' : language === 'Español' ? 'Bienvenido' : 'Bienvenue';
  const heroSubtitle = language === 'English' ? 'Our top picks for you' : language === 'Español' ? 'Nuestras mejores ofertas para ti' : 'Nos meilleures offres pour vous';
  const supportLabel = language === 'English' ? 'Support' : language === 'Español' ? 'Soporte' : 'Support';

  const loadProducts = async (forceRefresh = false) => {
    if (!forceRefresh) setLoading(true);
    if (!forceRefresh) setDebug('');
    try {
      const data = await getProducts(forceRefresh);
      setProducts(data);
    } catch (error) {
      console.error('Erreur:', error);
      if (!forceRefresh) setDebug(error.message);
      if (!forceRefresh) setProducts([]);
    } finally {
      if (!forceRefresh) setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadProducts(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      refetchIfNeeded().then((fresh) => {
        if (fresh && fresh.length > 0) setProducts(fresh);
      });
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    const fresh = await getProducts(true);
    setProducts(fresh);
    setRefreshing(false);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#DC2626" />
        <Text style={styles.loadingText}>Découverte de la collection...</Text>
      </View>
    );
  }

  const filteredProducts = selectedCategory === 'Tout' 
    ? products 
    : products.filter(p => p.category === selectedCategory);

  const renderHeader = () => (
    <Animated.View entering={FadeInDown.duration(400)}>
      <View style={[styles.header, { backgroundColor: theme.background }]}> 
        <View>
          <Text style={[styles.headerTitle, { color: theme.text }]}>{welcomeTitle}</Text>
          <Text style={[styles.headerSubtitle, { color: theme.muted }]}>{heroSubtitle}</Text>
        </View>
        <TouchableOpacity style={styles.bellButton} onPress={() => router.push('/messages')}>
          <Bell color="#111827" size={22} strokeWidth={2.5} />
          {unreadCount > 0 && (
            <View style={styles.bellBadge}>
              <Text style={styles.bellBadgeText}>
                {unreadCount > 99 ? '99+' : unreadCount}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Hero Banners */}
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false} 
        style={styles.bannerContainer} 
        contentContainerStyle={{ paddingHorizontal: 20 }}
        snapToInterval={300}
        decelerationRate="fast"
      >
        <View style={[styles.banner, { backgroundColor: '#DC2626' }]}>
          <View style={styles.bannerTextContainer}>
            <Text style={styles.bannerTitle}>Collection Été</Text>
            <Text style={styles.bannerSubtitle}>Jusqu&apos;à -50%</Text>
          </View>
        </View>
        <View style={[styles.banner, { backgroundColor: '#111827' }]}>
          <View style={styles.bannerTextContainer}>
            <Text style={styles.bannerTitle}>Nouveautés</Text>
            <Text style={styles.bannerSubtitle}>Découvrez la gamme pro</Text>
          </View>
        </View>
        <View style={[styles.banner, { backgroundColor: '#F59E0B' }]}>
          <View style={styles.bannerTextContainer}>
            <Text style={styles.bannerTitle}>Ventes Flash</Text>
            <Text style={styles.bannerSubtitle}>Seulement aujourd&apos;hui</Text>
          </View>
        </View>
      </ScrollView>

      {/* Quick Links repositionnés (AfriCart, Messages, Commandes) */}
      <View style={styles.quickLinks}>
        <TouchableOpacity style={styles.quickLink} onPress={() => router.push('/africart')}>
          <View style={[styles.quickLinkIconBg, { backgroundColor: '#FEE2E2' }]}>
            <CreditCard color="#DC2626" size={24} strokeWidth={2.5} />
          </View>
          <Text style={[styles.quickLinkText, { color: theme.text }]}>Fidélité</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.quickLink} onPress={() => router.push('/messages')}>
          <View style={styles.quickLinkIconWrapper}>
            <View style={[styles.quickLinkIconBg, { backgroundColor: '#F3F4F6' }]}>
              <MessageCircle color="#374151" size={24} strokeWidth={2.5} />
            </View>
            {unreadCount > 0 && (
              <View style={styles.msgBadge}>
                <Text style={styles.msgBadgeText}>
                  +1
                </Text>
              </View>
            )}
          </View>
          <Text style={[styles.quickLinkText, { color: theme.text }]}>{supportLabel}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.quickLink} onPress={() => router.push('/archives')}>
          <View style={[styles.quickLinkIconBg, { backgroundColor: '#FEF3C7' }]}>
            <FileText color="#D97706" size={24} strokeWidth={2.5} />
          </View>
          <Text style={[styles.quickLinkText, { color: theme.text }]}>Commandes</Text>
        </TouchableOpacity>
      </View>

      {/* Catégories Scrollables */}
      {categories.length > 1 && (
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false} 
          style={styles.categoriesContainer} 
          contentContainerStyle={{ paddingHorizontal: 20 }}
        >
          {categories.map((cat, idx) => (
            <TouchableOpacity 
              key={idx} 
              style={[styles.categoryPill, selectedCategory === cat && styles.categoryPillActive]}
              onPress={() => setSelectedCategory(cat)}
            >
              <Text style={[styles.categoryPillText, selectedCategory === cat && styles.categoryPillTextActive]}>{cat}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Populaire</Text>
        <TouchableOpacity onPress={() => router.push('/produits')}>
          <Text style={styles.seeAll}>Voir tout</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyIcon}>📦</Text>
      <Text style={styles.emptyText}>Aucun produit dans cette catégorie</Text>
      {debug ? <Text style={styles.debugText}>Erreur: {debug}</Text> : null}
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}> 
      <FlatList
        ListHeaderComponent={renderHeader}
        data={filteredProducts.slice(0, 10)}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ProductCard product={item} />}
        numColumns={2}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#E63232']} tintColor="#E63232" />
        }
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={renderEmpty}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFFFFF' },
  loadingText: { marginTop: 16, fontSize: 16, color: '#6B7280', fontWeight: '500' },
  header: { paddingTop: 60, paddingBottom: 20, paddingHorizontal: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerTitle: { fontSize: 32, fontWeight: '900', color: '#111827', letterSpacing: -0.5 },
  headerSubtitle: { fontSize: 16, color: '#6B7280', marginTop: 4, fontWeight: '500' },
  bellButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bellBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#DC2626',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  bellBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
  },
  
  bannerContainer: { marginTop: 4, marginBottom: 24, flexGrow: 0 },
  banner: { width: 280, height: 140, borderRadius: 20, marginRight: 16, padding: 24, justifyContent: 'flex-end', overflow: 'hidden' },
  bannerTextContainer: { zIndex: 10 },
  bannerTitle: { fontSize: 24, fontWeight: '900', color: '#FFFFFF', marginBottom: 4 },
  bannerSubtitle: { fontSize: 15, color: 'rgba(255, 255, 255, 0.9)', fontWeight: '600' },
  
  quickLinks: { flexDirection: 'row', paddingHorizontal: 20, justifyContent: 'space-between', marginBottom: 28 },
  quickLink: { alignItems: 'center', flex: 1 },
  quickLinkIconWrapper: { position: 'relative', marginBottom: 8 },
  quickLinkIconBg: { width: 64, height: 64, borderRadius: 32, justifyContent: 'center', alignItems: 'center' },
  quickLinkText: { color: '#374151', fontSize: 13, fontWeight: '700' },
  msgBadge: {
    position: 'absolute',
    top: -4,
    right: -6,
    backgroundColor: '#DC2626',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  msgBadgeText: { color: '#FFFFFF', fontSize: 9, fontWeight: '900' },
  
  categoriesContainer: { marginBottom: 12, flexGrow: 0 },
  categoryPill: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 24, backgroundColor: '#F3F4F6', marginRight: 10, borderWidth: 1, borderColor: '#E5E7EB' },
  categoryPillActive: { backgroundColor: '#111827', borderColor: '#111827' },
  categoryPillText: { fontSize: 14, fontWeight: '700', color: '#6B7280' },
  categoryPillTextActive: { color: '#FFFFFF' },
  
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', paddingHorizontal: 24, paddingVertical: 16, marginTop: 8 },
  sectionTitle: { fontSize: 22, fontWeight: '900', color: '#111827' },
  seeAll: { fontSize: 14, color: '#DC2626', fontWeight: '700', paddingBottom: 2 },
  
  list: { paddingBottom: 100 },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40, marginTop: 40 },
  emptyIcon: { fontSize: 50, marginBottom: 16 },
  emptyText: { fontSize: 16, fontWeight: '600', color: '#6B7280', textAlign: 'center' },
  debugText: { fontSize: 12, color: '#DC2626', marginTop: 10 },
});
