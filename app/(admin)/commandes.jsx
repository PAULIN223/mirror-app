import { useRouter } from 'expo-router';
import {
  addDoc,
  collection,
  deleteDoc,
  doc
} from 'firebase/firestore';
import { Check, CheckCircle, Eye, Lock, MessageCircle, Package, Trash2, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Linking,
  Modal,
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
import { useTheme } from '../context/ThemeContext';

const ADMIN_ID = 'admin';

const getOrderPhone = (order) => (
  order?.shippingInfo?.phone || order?.phone || order?.whatsapp || ''
);

const buildWhatsAppUrl = (phone, orderId) => {
  const cleaned = String(phone || '').replace(/[^\d+]/g, '');
  let international = cleaned.startsWith('+')
    ? cleaned.slice(1)
    : cleaned.startsWith('00')
      ? cleaned.slice(2)
      : cleaned;
  if (/^[62][0-9]{8}$/.test(international)) {
    international = `237${international}`;
  }
  const message = encodeURIComponent(`Bonjour, je vous contacte au sujet de votre commande #${orderId?.slice(0, 8).toUpperCase()}.`);
  return `https://wa.me/${international}?text=${message}`;
};

const getStatusColor = (status) => {
  switch (status) {
    case 'confirme': return '#10B981';
    case 'en_attente': return '#F59E0B';
    case 'livre': return '#3B82F6';
    case 'annule': return '#EF4444';
    default: return '#6B7280';
  }
};

const getStatusText = (status) => {
  switch (status) {
    case 'confirme': return 'Confirmé';
    case 'en_attente': return 'En attente';
    case 'livre': return 'Livré';
    case 'annule': return 'Annulé';
    default: return status;
  }
};

// Fonction pour envoyer un message automatique au client
const sendAutoMessage = async (userId, userEmail, orderId, messageType) => {
  const chatId = [userId, ADMIN_ID].sort().join('_');

  let messageText = '';
  if (messageType === 'confirme') {
    messageText = `✅ Votre commande #${orderId.slice(0, 8).toUpperCase()} a été confirmée ! Votre colis est dans votre ville.`;
  } else if (messageType === 'livre') {
    messageText = `📦 Votre commande #${orderId.slice(0, 8).toUpperCase()} est disponible dans votre ville ! Vous pouvez venir la récupérer.`;
  }

  try {
    await addDoc(collection(db, 'messages'), {
      text: messageText,
      senderId: ADMIN_ID,
      senderEmail: 'admin@support.com',
      senderName: 'Support AfriSale',
      receiverId: userId,
      chatId: chatId,
      isFromAdmin: true,
      isFromUser: false,
      orderId: orderId,
      createdAt: new Date(),
      read: false
    });
    return true;
  } catch (error) {
    console.error('Erreur envoi message:', error);
    return false;
  }
};

export default function AdminCommandesScreen() {
  const { user, isAdmin } = useAuth();
  const { getAllOrders, updateOrderStatus } = useCart();
  const { theme, isDarkMode } = useTheme();
  const router = useRouter();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showModal, setShowModal] = useState(false);

  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedItems, setSelectedItems] = useState(new Set());

  const toggleSelectionMode = () => {
    if (isSelectionMode) {
      setSelectedItems(new Set());
    }
    setIsSelectionMode(!isSelectionMode);
  };

  const toggleItemSelection = (id) => {
    const newSelected = new Set(selectedItems);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedItems(newSelected);
  };

  const handleDeleteSelected = () => {
    if (selectedItems.size === 0) {
      Alert.alert('Information', 'Aucune commande sélectionnée.');
      return;
    }

    Alert.alert(
      'Supprimer la sélection',
      `Voulez-vous supprimer les ${selectedItems.size} commandes sélectionnées ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              const promises = Array.from(selectedItems).map(id => deleteDoc(doc(db, 'orders', id)));
              await Promise.all(promises);
              Alert.alert('Succès', 'Les commandes sélectionnées ont été supprimées.');
              setSelectedItems(new Set());
              setIsSelectionMode(false);
              fetchOrders();
            } catch (error) {
              console.error(error);
              Alert.alert('Erreur', 'Une erreur est survenue lors de la suppression.');
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const handleDeleteAll = () => {
    Alert.alert(
      'Tout supprimer',
      '⚠️ Attention ! Voulez-vous vraiment supprimer TOUTES les commandes de la base de données ? Cette action est irréversible.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Tout supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              const promises = orders.map(order => deleteDoc(doc(db, 'orders', order.id)));
              await Promise.all(promises);
              Alert.alert('Succès', 'Toutes les commandes ont été supprimées.');
              setSelectedItems(new Set());
              setIsSelectionMode(false);
              fetchOrders();
            } catch (error) {
              console.error(error);
              Alert.alert('Erreur', 'Une erreur est survenue lors de la suppression.');
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const fetchOrders = async () => {
    const allOrders = await getAllOrders();
    setOrders(allOrders);
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    if (user && isAdmin) {
      fetchOrders();
    }
  }, [user, isAdmin]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchOrders();
  };

  const viewOrderDetails = (order) => {
    setSelectedOrder(order);
    setShowModal(true);
  };

  const handleConfirmOrder = async (order) => {
    const result = await updateOrderStatus(order.id, 'confirme');
    if (result.success) {
      await sendAutoMessage(order.userId, order.userEmail, order.id, 'confirme');
      Alert.alert('Succès', 'Commande confirmée et client notifié !');
      fetchOrders();
    }
  };

  const handleDeliverOrder = async (order) => {
    const result = await updateOrderStatus(order.id, 'livre');
    if (result.success) {
      await sendAutoMessage(order.userId, order.userEmail, order.id, 'livre');
      Alert.alert('Succès', 'Commande livrée et client notifié !');
      fetchOrders();
    }
  };

  const handleDeleteOrder = async (order) => {
    Alert.alert(
      'Supprimer la commande',
      `Êtes-vous sûr de vouloir supprimer la commande #${order.id.slice(0, 8).toUpperCase()} ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteDoc(doc(db, 'orders', order.id));
              Alert.alert('Succès', 'Commande supprimée !');
              fetchOrders();
            } catch (error) {
              Alert.alert('Erreur', 'Impossible de supprimer la commande.');
            }
          }
        }
      ]
    );
  };

  const handleContactClientWhatsApp = async (order) => {
    const phone = getOrderPhone(order);
    if (!phone) {
      Alert.alert('Numero indisponible', "Aucun numero de telephone n'a ete fourni pour cette commande.");
      return;
    }

    try {
      await Linking.openURL(buildWhatsAppUrl(phone, order.id));
    } catch (error) {
      Alert.alert('WhatsApp', "Impossible d'ouvrir WhatsApp pour ce numero.");
    }
  };

  const formatDate = (dateValue) => {
    if (!dateValue) return 'Date inconnue';
    const date = dateValue?.toDate ? dateValue.toDate() : new Date(dateValue);
    if (Number.isNaN(date.getTime())) return 'Date inconnue';
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (!user || !isAdmin) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.header, { backgroundColor: theme.card, borderBottomColor: theme.border }]}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Administration</Text>
        </View>
        <View style={styles.accessDenied}>
          <Lock size={64} color="#D1D5DB" strokeWidth={1} style={{ marginBottom: 16 }} />
          <Text style={[styles.accessDeniedText, { color: theme.muted }]}>
            {"Accès réservé à l'administrateur"}
          </Text>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.push('/profil')}
          >
            <Text style={styles.backButtonText}>Retour au profil</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.card, borderBottomColor: theme.border }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <Text style={[styles.headerTitle, { color: theme.text }]}>Gestion Commandes</Text>
            <Text style={[styles.headerSubtitle, { color: theme.muted }]}>{orders.length} commandes</Text>
          </View>
          {orders.length > 0 && (
            <TouchableOpacity style={styles.selectHeaderBtn} onPress={toggleSelectionMode}>
              <Text style={styles.selectHeaderBtnText}>
                {isSelectionMode ? 'Annuler' : 'Sélectionner'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <FlatList
        data={orders}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
          const isSelected = selectedItems.has(item.id);
          return (
            <TouchableOpacity 
              activeOpacity={isSelectionMode ? 0.8 : 1}
              onPress={() => isSelectionMode && toggleItemSelection(item.id)}
              style={{ flexDirection: 'row', alignItems: 'center' }}
            >
              {isSelectionMode && (
                <View style={{ paddingLeft: 16, paddingRight: 4 }}>
                  <CheckCircle size={24} color={isSelected ? '#DC2626' : '#D1D5DB'} />
                </View>
              )}
              <View style={[styles.orderCard, { flex: 1, backgroundColor: theme.card, borderColor: theme.border, shadowOpacity: isDarkMode ? 0 : 0.03, elevation: isDarkMode ? 0 : 2 }]}>
                <View style={styles.orderHeader}>
                  <View>
                    <Text style={[styles.orderId, { color: theme.text }]}>Commande #{item.id.slice(0, 8).toUpperCase()}</Text>
                    <Text style={[styles.orderDate, { color: theme.muted }]}>{formatDate(item.createdAt)}</Text>
                    <Text style={[styles.customerEmail, { color: theme.muted }]}>{item.userEmail}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
                    <Text style={styles.statusText}>{getStatusText(item.status)}</Text>
                  </View>
                </View>

                <View style={[styles.orderItems, { borderTopColor: theme.border }]}>
                  {item.items?.slice(0, 2).map((product, index) => (
                    <Text key={index} style={[styles.itemText, { color: theme.text }]} numberOfLines={1}>
                      • {product.title} (x{product.quantity})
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

                {!isSelectionMode && (
                  <View style={styles.buttonRow}>
                    <TouchableOpacity
                      style={styles.detailsButton}
                      onPress={() => viewOrderDetails(item)}
                    >
                      <Eye size={16} color="#111827" style={{ marginRight: 6 }} />
                      <Text style={styles.detailsButtonText}>Détails</Text>
                    </TouchableOpacity>

                    {item.status === 'en_attente' ? (
                      <TouchableOpacity
                        style={styles.confirmButton}
                        onPress={() => handleConfirmOrder(item)}
                      >
                        <Check size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                        <Text style={styles.confirmButtonText}>Confirmer</Text>
                      </TouchableOpacity>
                    ) : item.status === 'confirme' ? (
                      <TouchableOpacity
                        style={styles.deliverButton}
                        onPress={() => handleDeliverOrder(item)}
                      >
                        <Package size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                        <Text style={styles.deliverButtonText}>Livrer</Text>
                      </TouchableOpacity>
                    ) : item.status === 'livre' ? (
                      <TouchableOpacity
                        style={styles.deleteButton}
                        onPress={() => handleDeleteOrder(item)}
                      >
                        <Trash2 size={16} color="#DC2626" style={{ marginRight: 6 }} />
                        <Text style={styles.deleteButtonText}>Supprimer</Text>
                      </TouchableOpacity>
                    ) : (
                      <TouchableOpacity
                        style={styles.deliveredButton}
                        disabled
                      >
                        <CheckCircle size={16} color="#9CA3AF" style={{ marginRight: 6 }} />
                        <Text style={styles.deliveredButtonText}>Terminé</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </View>
            </TouchableOpacity>
          );
        }}
        contentContainerStyle={[styles.list, isSelectionMode && { paddingBottom: 100 }]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#DC2626']} />
        }
        showsVerticalScrollIndicator={false}
      />

      {isSelectionMode && (
        <View style={styles.selectionFooter}>
          <TouchableOpacity style={[styles.selectionFooterBtn, styles.deleteSelBtn]} onPress={handleDeleteSelected}>
            <Text style={styles.deleteSelBtnText}>Supprimer la sélection ({selectedItems.size})</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.selectionFooterBtn, styles.deleteAllBtn]} onPress={handleDeleteAll}>
            <Text style={styles.deleteAllBtnText}>Tout supprimer</Text>
          </TouchableOpacity>
        </View>
      )}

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
                  <Text style={styles.detailValue}>{formatDate(selectedOrder.createdAt)}</Text>
                </View>

                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>Client</Text>
                  <Text style={styles.detailValue}>{selectedOrder.userName}</Text>
                  <Text style={styles.detailEmail}>{selectedOrder.userEmail}</Text>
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

                {selectedOrder.shippingInfo && (
                  <View style={[styles.detailSection, { marginTop: 20, borderTopWidth: 1, borderTopColor: '#E5E7EB', paddingTop: 20 }]}>
                    <Text style={styles.detailLabel}>Informations de livraison</Text>
                    <Text style={styles.detailValue}>Pays: {selectedOrder.shippingInfo.country}</Text>
                    <Text style={styles.detailValue}>Ville: {selectedOrder.shippingInfo.city}</Text>
                    {selectedOrder.shippingInfo.department ? <Text style={styles.detailValue}>Département: {selectedOrder.shippingInfo.department}</Text> : null}
                    <Text style={[styles.detailValue, { marginTop: 8 }]}>Téléphone: {selectedOrder.shippingInfo.phone}</Text>
                  </View>
                )}

                <TouchableOpacity
                  style={styles.whatsAppButton}
                  onPress={() => handleContactClientWhatsApp(selectedOrder)}
                >
                  <MessageCircle size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
                  <Text style={styles.whatsAppButtonText}>Contacter sur WhatsApp</Text>
                </TouchableOpacity>
              </ScrollView>
            )}

            <TouchableOpacity
              style={styles.closeModalButton}
              onPress={() => setShowModal(false)}
            >
              <Text style={styles.closeModalButtonText}>Fermer</Text>
            </TouchableOpacity>

            {selectedOrder && (
              <TouchableOpacity
                style={[styles.closeModalButton, { backgroundColor: '#FEE2E2', marginTop: 0 }]}
                onPress={() => {
                  setShowModal(false);
                  handleDeleteOrder(selectedOrder);
                }}
              >
                <Text style={[styles.closeModalButtonText, { color: '#DC2626' }]}>Supprimer la commande</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
    backgroundColor: '#FFFFFF',
    paddingTop: 60,
    paddingBottom: 16,
    paddingHorizontal: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6'
  },
  headerTitle: { fontSize: 32, fontWeight: '900', color: '#111827' },
  headerSubtitle: { fontSize: 15, color: '#6B7280', marginTop: 4 },
  list: { padding: 16 },
  orderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  orderId: { fontSize: 16, fontWeight: '900', color: '#111827' },
  orderDate: { fontSize: 13, color: '#6B7280', marginTop: 4 },
  customerEmail: { fontSize: 13, color: '#9CA3AF', marginTop: 2 },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  orderItems: {
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 16,
    marginBottom: 16,
  },
  itemText: { fontSize: 15, color: '#4B5563', marginBottom: 4 },
  moreItems: { fontSize: 13, color: '#9CA3AF', fontStyle: 'italic', marginTop: 4 },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 16,
    marginBottom: 16,
  },
  totalLabel: { fontSize: 15, color: '#6B7280', fontWeight: '500' },
  totalPrice: { fontSize: 20, fontWeight: '900', color: '#DC2626' },
  buttonRow: { flexDirection: 'row', gap: 12 },
  detailsButton: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    backgroundColor: '#F9FAFB',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F3F4F6'
  },
  detailsButtonText: { color: '#111827', fontWeight: '700', fontSize: 13 },
  confirmButton: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    backgroundColor: '#10B981',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  confirmButtonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  deliverButton: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    backgroundColor: '#3B82F6',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  deliverButtonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  deleteButton: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    backgroundColor: '#FEE2E2',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FECACA'
  },
  deleteButtonText: { color: '#DC2626', fontWeight: '700', fontSize: 13 },
  deliveredButton: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    backgroundColor: '#F3F4F6',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB'
  },
  deliveredButtonText: { color: '#9CA3AF', fontWeight: '700', fontSize: 13 },
  accessDenied: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  accessDeniedText: { fontSize: 18, color: '#6B7280', marginBottom: 32, textAlign: 'center', fontWeight: '500' },
  backButton: { backgroundColor: '#DC2626', paddingVertical: 16, paddingHorizontal: 32, borderRadius: 24, shadowColor: '#DC2626', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 4 },
  backButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '90%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 24, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  modalTitle: { fontSize: 22, fontWeight: '900', color: '#111827' },
  modalClose: { fontSize: 24, color: '#9CA3AF' },
  modalBody: { padding: 24 },
  detailSection: { marginBottom: 24 },
  detailLabel: { fontSize: 12, color: '#6B7280', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 1, fontWeight: '600' },
  detailValue: { fontSize: 18, color: '#111827', fontWeight: '800' },
  detailEmail: { fontSize: 15, color: '#6B7280', marginTop: 4 },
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
  whatsAppButton: {
    backgroundColor: '#16A34A',
    paddingVertical: 16,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    marginBottom: 12,
  },
  whatsAppButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  selectHeaderBtn: {
    backgroundColor: '#F3F4F6',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  selectHeaderBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  selectionFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
  },
  selectionFooterBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteSelBtn: {
    backgroundColor: '#111827',
  },
  deleteSelBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  deleteAllBtn: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  deleteAllBtnText: {
    color: '#DC2626',
    fontWeight: '800',
    fontSize: 14,
  },
});
