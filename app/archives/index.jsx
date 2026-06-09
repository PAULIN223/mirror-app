import { useRouter } from 'expo-router';
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';

const getStatusColor = (status) => {
  switch (status) {
    case 'confirme':
      return '#10B981';
    case 'en_attente':
      return '#F59E0B';
    case 'livre':
      return '#3B82F6';
    case 'annule':
      return '#EF4444';
    default:
      return '#6B7280';
  }
};

const getStatusText = (status, ordersT) => {
  switch (status) {
    case 'confirme':
      return ordersT.statusConfirme;
    case 'en_attente':
      return ordersT.statusEnAttente;
    case 'livre':
      return ordersT.statusLivre;
    case 'annule':
      return ordersT.statusAnnule;
    default:
      return status;
  }
};

const getOrdersCountText = (count, language) => {
  if (language === 'English') {
    return `${count} ${count === 1 ? 'order' : 'orders'}`;
  } else if (language === 'Español') {
    return `${count} ${count === 1 ? 'pedido' : 'pedidos'}`;
  } else {
    return `${count} ${count === 1 ? 'commande' : 'commandes'}`;
  }
};

export default function ArchivesScreen() {
  const { orders } = useCart();
  const { user } = useAuth();
  const router = useRouter();
  const { theme, isDarkMode } = useTheme();
  const { language, t } = useLanguage();
  const ordersT = t.orders;

  const formatDate = (dateValue) => {
    const date = dateValue?.toDate ? dateValue.toDate() : new Date(dateValue);
    if (isNaN(date)) return '—';
    
    const locale = language === 'English' ? 'en-US' : language === 'Español' ? 'es-ES' : 'fr-FR';
    return date.toLocaleDateString(locale, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const dynamicCardStyle = [
    styles.orderCard,
    {
      backgroundColor: theme.card,
      borderColor: theme.border,
      borderWidth: isDarkMode ? 1 : 0,
    },
    !isDarkMode ? {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 3,
    } : {
      elevation: 0
    }
  ];

  if (!user) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{ordersT.myOrders}</Text>
        </View>
        <View style={styles.loginRequired}>
          <Text style={styles.loginIcon}>📦</Text>
          <Text style={[styles.loginText, { color: theme.muted }]}>{ordersT.loginToSeeOrders}</Text>
          <TouchableOpacity 
            style={styles.loginButton}
            onPress={() => router.push('/profil')}
          >
            <Text style={styles.loginButtonText}>{ordersT.connect}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{ordersT.myOrders}</Text>
        <Text style={styles.headerSubtitle}>
          {getOrdersCountText(orders.length, language)}
        </Text>
      </View>

      {orders.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>📦</Text>
          <Text style={[styles.emptyText, { color: theme.muted }]}>{ordersT.emptyOrders}</Text>
          <TouchableOpacity 
            style={styles.shopButton}
            onPress={() => router.push('/produits')}
          >
            <Text style={styles.shopButtonText}>{ordersT.discoverProducts}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={dynamicCardStyle}>
              <View style={styles.orderHeader}>
                <View>
                  <Text style={[styles.orderId, { color: theme.text }]}>
                    {ordersT.orderNumber} #{item.id.slice(0, 8).toUpperCase()}
                  </Text>
                  <Text style={[styles.orderDate, { color: theme.muted }]}>{formatDate(item.createdAt)}</Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
                  <Text style={styles.statusText}>{getStatusText(item.status, ordersT)}</Text>
                </View>
              </View>

              <View style={[styles.orderItems, { borderTopColor: theme.border }]}>
                {item.items?.slice(0, 3).map((product, index) => (
                  <Text key={index} style={[styles.itemText, { color: theme.text }]} numberOfLines={1}>
                    • {product.title} (x{product.quantity})
                  </Text>
                ))}
                {item.items?.length > 3 && (
                  <Text style={[styles.moreText, { color: theme.muted }]}>
                    +{item.items.length - 3} {ordersT.otherItems}
                  </Text>
                )}
              </View>

              <View style={[styles.orderFooter, { borderTopColor: theme.border }]}>
                <Text style={[styles.totalLabel, { color: theme.muted }]}>{ordersT.total}</Text>
                <Text style={[styles.totalPrice, { color: theme.accent }]}>
                  {Math.round(item.finalTotal ?? item.baseTotal ?? item.total ?? 0).toLocaleString()} FCFA
                </Text>
              </View>
            </View>
          )}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  header: {
    backgroundColor: '#DC2626',
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 4,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 18,
    color: '#6B7280',
    marginBottom: 24,
  },
  shopButton: {
    backgroundColor: '#DC2626',
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 12,
  },
  shopButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  loginRequired: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loginIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  loginText: {
    fontSize: 18,
    color: '#6B7280',
    marginBottom: 24,
    textAlign: 'center',
  },
  loginButton: {
    backgroundColor: '#DC2626',
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 12,
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  list: {
    padding: 16,
  },
  orderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  orderId: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111827',
  },
  orderDate: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  orderItems: {
    borderTopWidth: 1,
    borderTopColor: '#E5E9F0',
    paddingTop: 12,
    marginBottom: 12,
  },
  itemText: {
    fontSize: 14,
    color: '#111827',
    marginBottom: 4,
  },
  moreText: {
    fontSize: 12,
    color: '#6B7280',
    fontStyle: 'italic',
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#E5E9F0',
    paddingTop: 12,
  },
  totalLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  totalPrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#DC2626',
  },
});
