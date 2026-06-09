import { useRouter } from 'expo-router';
import { Eye, Package, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';

export default function ArchivesTab() {
  const { user } = useAuth();
  const { orders } = useCart();
  const { theme, isDarkMode } = useTheme();
  const { language, t } = useLanguage();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const ordersT = t.orders;

  const formatDate = (dateValue) => {
    if (!dateValue) return language === 'English' ? 'Unknown date' : language === 'Español' ? 'Fecha desconocida' : 'Date inconnue';
    const date = dateValue?.toDate ? dateValue.toDate() : new Date(dateValue);
    if (Number.isNaN(date.getTime())) return language === 'English' ? 'Unknown date' : language === 'Español' ? 'Fecha desconocida' : 'Date inconnue';
    const locale = language === 'English' ? 'en-US' : language === 'Español' ? 'es-ES' : 'fr-FR';
    return date.toLocaleDateString(locale, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  useEffect(() => {
    if (user !== null) {
      setLoading(false);
    }
  }, [user]);

  const viewOrderDetails = (order) => {
    setSelectedOrder(order);
    setShowModal(true);
  };

  if (!user) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.header, { backgroundColor: theme.card }]}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>{ordersT.myOrders}</Text>
        </View>
        <View style={styles.loginContainer}>
          <Package size={64} color="#D1D5DB" strokeWidth={1} style={{ marginBottom: 16 }} />
          <Text style={[styles.loginText, { color: theme.muted }]}>{ordersT.loginToSeeOrders}</Text>
          <TouchableOpacity style={styles.loginButton} onPress={() => router.push('/profil')}>
            <Text style={styles.loginButtonText}>{ordersT.connect}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.header, { backgroundColor: theme.card }]}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>{ordersT.myOrders}</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#DC2626" />
        </View>
      </View>
    );
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'en_attente': return '#F59E0B';
      case 'confirme': return '#3B82F6';
      case 'expedie': return '#8B5CF6';
      case 'livre': return '#10B981';
      case 'annule': return '#EF4444';
      default: return '#6B7280';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'en_attente': return ordersT.statusEnAttente;
      case 'confirme': return ordersT.statusConfirme;
      case 'expedie': return language === 'English' ? 'Shipped' : language === 'Español' ? 'Enviado' : 'Expédié';
      case 'livre': return ordersT.statusLivre;
      case 'annule': return ordersT.statusAnnule;
      default: return status;
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
<View style={[styles.header, { backgroundColor: theme.card, borderBottomColor: theme.border }]}> 
        <Text style={[styles.headerTitle, { color: theme.text }]}>{ordersT.myOrders}</Text>
        <Text style={[styles.headerSubtitle, { color: theme.muted }]}>{orders.length} {language === 'English' ? 'order(s)' : language === 'Español' ? 'pedido(s)' : 'commande(s)'}</Text>
      </View>

      {orders.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Package size={64} color="#D1D5DB" strokeWidth={1} style={{ marginBottom: 16 }} />
          <Text style={[styles.emptyText, { color: theme.text }]}>{ordersT.emptyOrders}</Text>
          <Text style={[styles.emptySubtext, { color: theme.muted }]}>Vos commandes apparaîtront ici</Text>
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={[styles.orderCard, { backgroundColor: theme.card, borderColor: theme.border, shadowOpacity: isDarkMode ? 0 : 0.03, elevation: isDarkMode ? 0 : 2 }]}>
              <View style={styles.orderHeader}>
                <Text style={[styles.orderId, { color: theme.text }]}>Commande #{item.id.slice(0, 8)}</Text>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
                  <Text style={styles.statusText}>{getStatusText(item.status)}</Text>
                </View>
              </View>
              <Text style={[styles.orderDate, { color: theme.muted }]}>
                {formatDate(item.createdAt)}
              </Text>
              <View style={styles.orderItems}>
                {item.items?.slice(0, 2).map((prod, idx) => (
                  <Text key={idx} style={[styles.orderItemText, { color: theme.text }]}>
                    • {prod.title} {prod.color ? `(${prod.color})` : ''} {prod.size ? `[${prod.size}]` : ''} x{prod.quantity}
                  </Text>
                ))}
                {item.items?.length > 2 && (
                  <Text style={[styles.moreItems, { color: theme.muted }]}>+{item.items.length - 2} autres articles</Text>
                )}
              </View>
              <View style={[styles.orderFooter, { borderTopColor: theme.border }]}>
                <Text style={[styles.totalLabel, { color: theme.muted }]}>Total</Text>
                <Text style={styles.totalPrice}>{Math.round(item.finalTotal ?? item.baseTotal ?? item.total ?? 0).toLocaleString()} FCFA</Text>
              </View>
              <TouchableOpacity
                style={styles.detailsButton}
                onPress={() => viewOrderDetails(item)}
              >
                <Eye size={16} color="#111827" style={{ marginRight: 8 }} />
                <Text style={styles.detailsButtonText}>{language === 'English' ? 'View details' : language === 'Español' ? 'Ver detalles' : 'Voir détails'}</Text>
              </TouchableOpacity>
            </View>
          )}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Modal Détails Commande */}
      <Modal
        visible={showModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Détails de la commande</Text>
              <TouchableOpacity onPress={() => setShowModal(false)}>
                <X size={24} color="#9CA3AF" />
              </TouchableOpacity>
            </View>

            {selectedOrder && (
              <ScrollView style={styles.modalBody}>
                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>Commande</Text>
                  <Text style={styles.detailValue}>#{selectedOrder.id.slice(0, 8).toUpperCase()}</Text>
                </View>

                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>Date</Text>
                  <Text style={styles.detailValue}>
                    {formatDate(selectedOrder.createdAt)}
                  </Text>
                </View>

                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>Statut</Text>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(selectedOrder.status), alignSelf: 'flex-start' }]}>
                    <Text style={styles.statusText}>{getStatusText(selectedOrder.status)}</Text>
                  </View>
                </View>

                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>Articles commandés</Text>
                  {selectedOrder.items?.map((product, index) => (
                    <View key={index} style={styles.productItem}>
                      <View style={styles.productInfo}>
                        <Text style={styles.productTitle}>{product.title}</Text>
                        {product.color && (
                          <Text style={styles.productColor}>Couleur: {product.color}</Text>
                        )}
                        {product.size && (
                          <Text style={styles.productColor}>Taille: {product.size}</Text>
                        )}
                      </View>
                      <View style={styles.productRight}>
                        <Text style={styles.productQty}>x{product.quantity}</Text>
                        <Text style={styles.productPrice}>{Math.round(product.price * product.quantity).toLocaleString()} FCFA</Text>
                      </View>
                    </View>
                  ))}
                </View>

                <View style={styles.totalSection}>
                  <Text style={styles.totalSectionLabel}>Total</Text>
                  <Text style={styles.totalSectionPrice}>{Math.round(selectedOrder.finalTotal ?? selectedOrder.baseTotal ?? selectedOrder.total ?? 0).toLocaleString()} FCFA</Text>
                </View>
              </ScrollView>
            )}

            <TouchableOpacity
              style={styles.closeModalButton}
              onPress={() => setShowModal(false)}
            >
              <Text style={styles.closeModalButtonText}>Fermer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  header: { backgroundColor: '#FFFFFF', paddingTop: 60, paddingBottom: 16, paddingHorizontal: 20 },
  headerTitle: { fontSize: 32, fontWeight: '900', color: '#111827' },
  headerSubtitle: { fontSize: 15, color: '#6B7280', marginTop: 4 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loginContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  loginText: { fontSize: 16, color: '#6B7280', marginBottom: 24, textAlign: 'center' },
  loginButton: { backgroundColor: '#DC2626', paddingVertical: 16, paddingHorizontal: 40, borderRadius: 24, shadowColor: '#DC2626', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 4 },
  loginButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  emptyText: { fontSize: 20, fontWeight: '800', color: '#111827', marginBottom: 8 },
  emptySubtext: { fontSize: 15, color: '#6B7280' },
  list: { padding: 16 },
  orderCard: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: '#F3F4F6', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.03, shadowRadius: 8, elevation: 2 },
  orderHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  orderId: { fontSize: 16, fontWeight: '800', color: '#111827' },
  statusBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
  statusText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  orderDate: { fontSize: 14, color: '#6B7280', marginBottom: 16 },
  orderItems: { marginBottom: 16 },
  orderItemText: { fontSize: 14, color: '#4B5563', marginBottom: 4 },
  moreItems: { fontSize: 13, color: '#9CA3AF', fontStyle: 'italic', marginTop: 4 },
  orderFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#F3F4F6', paddingTop: 16, marginBottom: 16 },
  totalLabel: { fontSize: 14, color: '#6B7280', fontWeight: '500' },
  totalPrice: { fontSize: 20, fontWeight: '900', color: '#DC2626' },
  detailsButton: { flexDirection: 'row', justifyContent: 'center', backgroundColor: '#F9FAFB', paddingVertical: 12, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: '#F3F4F6' },
  detailsButtonText: { color: '#111827', fontWeight: '700', fontSize: 14 },

  // Modal styles
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '90%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 24, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  modalTitle: { fontSize: 22, fontWeight: '900', color: '#111827' },
  modalClose: { fontSize: 24, color: '#9CA3AF' },
  modalBody: { padding: 24 },
  detailSection: { marginBottom: 24 },
  detailLabel: { fontSize: 12, color: '#6B7280', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 1, fontWeight: '600' },
  detailValue: { fontSize: 18, color: '#111827', fontWeight: '800' },
  productItem: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F9FAFB' },
  productInfo: { flex: 1, paddingRight: 16 },
  productTitle: { fontSize: 15, color: '#111827', fontWeight: '600' },
  productColor: { fontSize: 13, color: '#DC2626', marginTop: 4 },
  productRight: { alignItems: 'flex-end', justifyContent: 'center' },
  productQty: { fontSize: 15, color: '#6B7280', fontWeight: '600', marginBottom: 4 },
  productPrice: { fontSize: 15, fontWeight: '800', color: '#111827' },
  totalSection: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 20, marginTop: 8, borderTopWidth: 1, borderTopColor: '#F3F4F6' },
  totalSectionLabel: { fontSize: 20, fontWeight: '700', color: '#6B7280' },
  totalSectionPrice: { fontSize: 28, fontWeight: '900', color: '#DC2626' },
  closeModalButton: { backgroundColor: '#DC2626', margin: 24, paddingVertical: 18, borderRadius: 24, alignItems: 'center', shadowColor: '#DC2626', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 4 },
  closeModalButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
