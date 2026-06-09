import { useRouter } from 'expo-router';
import {
    collection,
    getDocs,
    onSnapshot,
    orderBy,
    query,
    where
} from 'firebase/firestore';
import { ChevronRight, Lock, LogOut, MessageSquare, Package, Users } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { db } from '../../firebaseConfig';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function AdminDashboard() {
  const router = useRouter();
  const { user, isAdmin, logout } = useAuth();
  const { getAllOrders } = useCart();

  const [ordersCount, setOrdersCount] = useState(0);
  const [messagesCount, setMessagesCount] = useState(0);
  const [usersCount, setUsersCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchStats = async () => {
    if (!isAdmin) return;

    try {
      // Nombre de commandes
      const orders = await getAllOrders();
      setOrdersCount(orders.length);

      // Nombre de messages non lus
      const messagesQuery = query(
        collection(db, 'messages'),
        where('senderId', '!=', 'admin')
      );
      const messagesSnap = await getDocs(messagesQuery);
      const unreadCount = messagesSnap.docs.filter(d => !d.data().read).length;
      setMessagesCount(unreadCount);

    } catch (error) {
      console.error('Erreur:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (user && isAdmin) {
      fetchStats();

      // Écouter les nouvelles commandes
      const ordersQuery = query(
        collection(db, 'orders'),
        orderBy('createdAt', 'desc')
      );
      const unsubOrders = onSnapshot(ordersQuery, (snap) => {
        setOrdersCount(snap.docs.length);
      });

      // Écouter les nouveaux messages non lus
      const messagesQuery = query(
        collection(db, 'messages'),
        where('senderId', '!=', 'admin')
      );
      const unsubMessages = onSnapshot(messagesQuery, (snap) => {
        const unreadCount = snap.docs.filter(d => !d.data().read).length;
        setMessagesCount(unreadCount);
      });

      // Écouter les utilisateurs
      const usersQuery = query(collection(db, 'users'));
      const unsubUsers = onSnapshot(usersQuery, (snap) => {
        setUsersCount(snap.docs.length);
      });

      return () => {
        unsubOrders();
        unsubMessages();
        unsubUsers();
      };
    }
  }, [user, isAdmin]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchStats();
  };

  const handleLogout = async () => {
    Alert.alert(
      'Déconnexion',
      'Voulez-vous vraiment vous déconnecter ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Déconnexion',
          style: 'destructive',
          onPress: async () => {
            await logout();
          }
        }
      ]
    );
  };

  if (!user || !isAdmin) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Admin</Text>
        </View>
        <View style={styles.accessDenied}>
          <Lock size={64} color="#D1D5DB" strokeWidth={1} style={{ marginBottom: 16 }} />
          <Text style={styles.accessDeniedText}>
            Accès réservé à l&apos;administrateur
          </Text>
        </View>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Dashboard</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#DC2626" />
          <Text style={styles.loadingText}>Chargement...</Text>
        </View>
      </View>
    );
  }

  const stats = [
    {
      id: 1,
      title: 'Commandes',
      count: ordersCount,
      icon: <Package size={32} color="#3B82F6" />,
      color: '#3B82F6',
      onPress: () => router.push('/(admin)/commandes')
    },
    {
      id: 2,
      title: 'Messages',
      count: messagesCount,
      icon: <MessageSquare size={32} color="#8B5CF6" />,
      color: '#8B5CF6',
      onPress: () => router.push('/(admin)/messages')
    },
    {
      id: 3,
      title: 'Utilisateurs',
      count: usersCount,
      icon: <Users size={32} color="#10B981" />,
      color: '#10B981',
      onPress: () => router.push('/(admin)/utilisateurs')
    }
  ];

  const quickActions = [
    {
      id: 1,
      title: 'Gérer les commandes',
      icon: <Package size={24} color="#111827" style={{ marginRight: 16 }} />,
      onPress: () => router.push('/(admin)/commandes')
    },
    {
      id: 2,
      title: 'Répondre aux messages',
      icon: <MessageSquare size={24} color="#111827" style={{ marginRight: 16 }} />,
      onPress: () => router.push('/(admin)/messages')
    },
    {
      id: 3,
      title: 'Voir les utilisateurs',
      icon: <Users size={24} color="#111827" style={{ marginRight: 16 }} />,
      onPress: () => router.push('/(admin)/utilisateurs')
    }
  ];

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#DC2626']} />
      }
    >
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.headerTitle}>Dashboard</Text>
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <LogOut size={16} color="#DC2626" style={{ marginRight: 6 }} />
            <Text style={styles.logoutButtonText}>Déconnexion</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.headerSubtitle}>Bienvenue, Admin</Text>
      </View>

      <View style={styles.content}>
        {/* Stats Cards */}
        <Text style={styles.sectionTitle}>Statistiques</Text>
        <View style={styles.statsGrid}>
          {stats.map((stat) => (
            <TouchableOpacity
              key={stat.id}
              style={[styles.statCard, { borderLeftColor: stat.color }]}
              onPress={stat.onPress}
            >
              <View style={styles.statIconContainer}>{stat.icon}</View>
              <Text style={styles.statCount}>{stat.count}</Text>
              <Text style={styles.statTitle}>{stat.title}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>Actions rapides</Text>
        <View style={styles.actionsList}>
          {quickActions.map((action) => (
            <TouchableOpacity
              key={action.id}
              style={styles.actionItem}
              onPress={action.onPress}
            >
              {action.icon}
              <Text style={styles.actionText}>{action.title}</Text>
              <ChevronRight size={20} color="#D1D5DB" />
            </TouchableOpacity>
          ))}
        </View>

        {/* Welcome Card */}
        <View style={styles.welcomeCard}>
          <Text style={styles.welcomeTitle}>Gestion de la boutique</Text>
          <Text style={styles.welcomeText}>
            Depuis ce panel, vous pouvez gérer toutes les commandes, répondre aux clients et suivre l&apos;activité de votre boutique.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  header: { backgroundColor: '#FFFFFF', paddingTop: 60, paddingBottom: 16, paddingHorizontal: 24, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { fontSize: 32, fontWeight: '900', color: '#111827' },
  headerSubtitle: { fontSize: 15, color: '#6B7280', marginTop: 4 },
  // Stats Grid
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginBottom: 32 },
  statCard: {
    width: '47%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    borderLeftWidth: 4,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    borderLeftColor: '#E5E7EB', // Surcharge dynamique
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
  },
  statIconContainer: { marginBottom: 12 },
  statCount: { fontSize: 36, fontWeight: '900', color: '#111827' },
  statTitle: { fontSize: 14, color: '#6B7280', marginTop: 4, fontWeight: '500' },

  // Actions
  actionsList: { backgroundColor: '#FFFFFF', borderRadius: 20, marginBottom: 32, borderWidth: 1, borderColor: '#F3F4F6' },
  actionItem: { flexDirection: 'row', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: '#F9FAFB' },
  actionText: { flex: 1, fontSize: 16, color: '#111827', fontWeight: '600' },

  // Welcome
  welcomeCard: { backgroundColor: '#DC2626', borderRadius: 24, padding: 24, marginBottom: 20, shadowColor: '#DC2626', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 4 },
  welcomeTitle: { fontSize: 20, fontWeight: '800', color: '#FFFFFF', marginBottom: 8 },
  welcomeText: { fontSize: 15, color: '#FFFFFF', lineHeight: 22, opacity: 0.9 },
});
