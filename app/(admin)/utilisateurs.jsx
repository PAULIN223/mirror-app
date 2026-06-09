import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import {
    collection,
    deleteDoc,
    doc,
    getDocs,
    onSnapshot,
    orderBy,
    query
} from 'firebase/firestore';
import { CheckCircle, ChevronRight, Lock, Search, Trash2, Users, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Modal,
    Platform,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { db } from '../../firebaseConfig';
import { useAuth } from '../context/AuthContext';

export default function AdminUsersScreen() {
  const router = useRouter();
  const { user, isAdmin } = useAuth();
  const config = Constants.expoConfig?.extra || {};
  const adminEmail = config.adminEmail || 'afrisale@admin.com';
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [searchText, setSearchText] = useState('');

  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedItems, setSelectedItems] = useState(new Set());

  const toggleSelectionMode = () => {
    if (isSelectionMode) {
      setSelectedItems(new Set());
    }
    setIsSelectionMode(!isSelectionMode);
  };

  const toggleItemSelection = (userId, email) => {
    if (email === adminEmail) {
      Alert.alert('Action interdite', 'Le compte administrateur ne peut pas être sélectionné ou supprimé.');
      return;
    }
    const newSelected = new Set(selectedItems);
    if (newSelected.has(userId)) {
      newSelected.delete(userId);
    } else {
      newSelected.add(userId);
    }
    setSelectedItems(newSelected);
  };

  const handleDeleteSelected = () => {
    if (selectedItems.size === 0) {
      Alert.alert('Information', 'Aucun utilisateur sélectionné.');
      return;
    }

    Alert.alert(
      'Supprimer la sélection',
      `Voulez-vous supprimer les ${selectedItems.size} utilisateurs sélectionnés ? Cette action est définitive.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              const promises = Array.from(selectedItems).map(id => deleteDoc(doc(db, 'users', id)));
              await Promise.all(promises);
              Alert.alert('Succès', 'Les utilisateurs sélectionnés ont été supprimés.');
              setSelectedItems(new Set());
              setIsSelectionMode(false);
              fetchUsers();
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
    const deletableUsers = users.filter(u => u.email !== adminEmail);
    if (deletableUsers.length === 0) {
      Alert.alert('Information', 'Aucun autre utilisateur à supprimer.');
      return;
    }

    Alert.alert(
      'Tout supprimer',
      `⚠️ Attention ! Voulez-vous vraiment supprimer TOUS les utilisateurs (${deletableUsers.length}) de la base de données (sauf le compte administrateur) ? Cette action est irréversible.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Tout supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              const promises = deletableUsers.map(u => deleteDoc(doc(db, 'users', u.id)));
              await Promise.all(promises);
              Alert.alert('Succès', 'Tous les utilisateurs ont été supprimés.');
              setSelectedItems(new Set());
              setIsSelectionMode(false);
              fetchUsers();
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

  const fetchUsers = async () => {
    if (!isAdmin) return;

    try {
      const q = query(
        collection(db, 'users'),
        orderBy('createdAt', 'desc')
      );
      const snapshot = await getDocs(q);
      const usersData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data()?.createdAt?.toDate() || new Date()
      }));
      setUsers(usersData);
    } catch (error) {
      console.error('Erreur:', error);
      Alert.alert('Erreur', 'Impossible de charger les utilisateurs');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (!user || !isAdmin) return;

    fetchUsers();

    const q = query(
      collection(db, 'users'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const usersData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data()?.createdAt?.toDate() || new Date()
      }));
      setUsers(usersData);
    });

    return unsubscribe;
  }, [user, isAdmin]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchUsers();
  };

  const formatDate = (date) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const showUserDetails = (userItem) => {
    setSelectedUser(userItem);
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
    setSelectedUser(null);
  };

  const deleteUserAccount = () => {
    if (!selectedUser) return;

    if (selectedUser.email === adminEmail) {
      Alert.alert('Erreur', 'Vous ne pouvez pas supprimer le compte administrateur');
      return;
    }

    Alert.alert(
      'Supprimer l\'utilisateur',
      `Êtes-vous sûr de vouloir supprimer le compte de ${selectedUser.displayName || selectedUser.email} ? Cette action est irréversible.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteDoc(doc(db, 'users', selectedUser.id));
              Alert.alert('Succès', 'L\'utilisateur a été supprimé');
              closeModal();
            } catch (error) {
              console.error('Erreur:', error);
              Alert.alert('Erreur', 'Impossible de supprimer l\'utilisateur');
            }
          }
        }
      ]
    );
  };

  // Filter users based on search text
  const filteredUsers = users.filter(u => {
    const searchLower = searchText.toLowerCase();
    return (
      (u.displayName && u.displayName.toLowerCase().includes(searchLower)) ||
      (u.email && u.email.toLowerCase().includes(searchLower))
    );
  });

  if (!user || !isAdmin) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Utilisateurs</Text>
        </View>
        <View style={styles.accessDenied}>
          <Lock size={64} color="#D1D5DB" strokeWidth={1} style={{ marginBottom: 16 }} />
          <Text style={styles.accessDeniedText}>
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

  const renderUserItem = ({ item }) => {
    const isSelected = selectedItems.has(item.id);
    return (
      <TouchableOpacity 
        style={styles.userItem}
        onPress={() => isSelectionMode ? toggleItemSelection(item.id, item.email) : showUserDetails(item)}
      >
        {isSelectionMode && item.email !== adminEmail && (
          <View style={{ marginRight: 12 }}>
            <CheckCircle size={24} color={isSelected ? '#DC2626' : '#D1D5DB'} />
          </View>
        )}
        {isSelectionMode && item.email === adminEmail && (
          <View style={{ marginRight: 12, opacity: 0.3 }}>
            <CheckCircle size={24} color="#D1D5DB" />
          </View>
        )}
        <View style={styles.userAvatar}>
          <Text style={styles.userAvatarText}>
            {item.displayName?.charAt(0).toUpperCase() || item.email?.charAt(0).toUpperCase() || '?'}
          </Text>
        </View>
        <View style={styles.userInfo}>
          <Text style={styles.userName}>
            {item.displayName || item.email.split('@')[0]}
          </Text>
          <Text style={styles.userEmail} numberOfLines={1}>
            {item.email}
          </Text>
          <Text style={styles.userDate}>
            Inscrit le {formatDate(item.createdAt)}
          </Text>
        </View>
        <View style={styles.userActions}>
          <ChevronRight size={20} color="#D1D5DB" />
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <Text style={styles.headerTitle}>Utilisateurs</Text>
            <Text style={styles.headerSubtitle}>
              {searchText ? `${filteredUsers.length} résultat(s)` : `${users.length} utilisateur(s)`}
            </Text>
          </View>
          {users.length > 0 && (
            <TouchableOpacity style={styles.selectHeaderBtn} onPress={toggleSelectionMode}>
              <Text style={styles.selectHeaderBtnText}>
                {isSelectionMode ? 'Annuler' : 'Sélectionner'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Search size={18} color="#9CA3AF" style={{ marginRight: 10 }} />
          <TextInput
            style={styles.searchInput}
            placeholder="Rechercher par nom ou email..."
            placeholderTextColor="#9CA3AF"
            value={searchText}
            onChangeText={setSearchText}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {searchText.length > 0 && (
            <TouchableOpacity onPress={() => setSearchText('')} style={{ padding: 6 }}>
              <X size={18} color="#9CA3AF" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#DC2626" />
          <Text style={styles.loadingText}>Chargement...</Text>
        </View>
      ) : filteredUsers.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Users size={64} color="#D1D5DB" strokeWidth={1} style={{ marginBottom: 16 }} />
          <Text style={styles.emptyText}>
            {searchText ? 'Aucun résultat' : 'Aucun utilisateur'}
          </Text>
          <Text style={styles.emptySubtext}>
            {searchText 
              ? "Essayez avec d'autres mots-clés" 
              : 'Les utilisateurs inscrits apparaîtront ici'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredUsers}
          keyExtractor={(item) => item.id}
          renderItem={renderUserItem}
          contentContainerStyle={[styles.listContent, isSelectionMode && { paddingBottom: 100 }]}
          refreshControl={
            <RefreshControl 
              refreshing={refreshing} 
              onRefresh={onRefresh} 
              colors={['#DC2626']} 
            />
          }
        />
      )}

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
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Informations utilisateur</Text>
              <TouchableOpacity onPress={closeModal} style={styles.modalClose}>
                <X size={18} color="#6B7280" />
              </TouchableOpacity>
            </View>

            {selectedUser && (
              <ScrollView style={styles.modalBody}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Nom</Text>
                  <Text style={styles.detailValue}>
                    {selectedUser.displayName || 'Non défini'}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Email</Text>
                  <Text style={styles.detailValue}>
                    {selectedUser.email}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Rôle</Text>
                  <View style={[
                    styles.roleBadge,
                    selectedUser.role === 'admin' && styles.roleBadgeAdmin
                  ]}>
                    <Text style={[
                      styles.roleBadgeText,
                      selectedUser.role === 'admin' && styles.roleBadgeTextAdmin
                    ]}>
                      {selectedUser.role === 'admin' ? 'Administrateur' : 'Utilisateur'}
                    </Text>
                  </View>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{"Date d'inscription"}</Text>
                  <Text style={styles.detailValue}>
                    {formatDate(selectedUser.createdAt)}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Code de parrainage</Text>
                  <View style={styles.referralCodeContainer}>
                    <Text style={styles.referralCode}>
                      {selectedUser.referralCode || 'N/A'}
                    </Text>
                  </View>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Nombre de filleuls</Text>
                  <Text style={styles.detailValue}>
                    {selectedUser.referralCount || 0}
                  </Text>
                </View>

                {selectedUser.referredBy && (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Parrainé par</Text>
                    <Text style={styles.detailValue}>
                      {selectedUser.referredBy}
                    </Text>
                  </View>
                )}

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>UID</Text>
                  <Text style={[styles.detailValue, styles.uidText]}>
                    {selectedUser.uid}
                  </Text>
                </View>
              </ScrollView>
            )}

            {selectedUser && selectedUser.email !== adminEmail && (
              <TouchableOpacity 
                style={styles.deleteButton}
                onPress={deleteUserAccount}
              >
                <Trash2 size={16} color="#DC2626" style={{ marginRight: 8 }} />
                <Text style={styles.deleteButtonText}>Supprimer le compte</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity 
              style={styles.closeModalButton}
              onPress={closeModal}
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
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF'
  },
  header: {
    backgroundColor: '#FFFFFF',
    paddingTop: 60,
    paddingBottom: 16,
    paddingHorizontal: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6'
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: '#111827'
  },
  headerSubtitle: {
    fontSize: 15,
    color: '#6B7280',
    marginTop: 4
  },
  searchContainer: {
    paddingHorizontal: 24,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6'
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 20,
    paddingHorizontal: 16,
    height: 50,
    borderWidth: 1,
    borderColor: '#F3F4F6'
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#111827',
    height: '100%'
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6B7280'
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24
  },
  emptyText: {
    fontSize: 20,
    color: '#111827',
    fontWeight: '800',
    marginBottom: 8
  },
  emptySubtext: {
    fontSize: 15,
    color: '#6B7280',
    textAlign: 'center'
  },
  listContent: {
    padding: 20
  },
  userItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2
  },
  userAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#F9FAFB',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB'
  },
  userAvatarText: {
    fontSize: 24,
    fontWeight: '800',
    color: '#DC2626'
  },
  userInfo: {
    flex: 1
  },
  userName: {
    fontSize: 17,
    fontWeight: '800',
    color: '#111827'
  },
  userEmail: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4
  },
  userDate: {
    fontSize: 13,
    color: '#9CA3AF',
    marginTop: 4
  },
  userActions: {
    paddingLeft: 12
  },
  accessDenied: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24
  },
  accessDeniedIcon: {
    fontSize: 64,
    marginBottom: 16
  },
  accessDeniedText: {
    fontSize: 18,
    color: '#6B7280',
    marginBottom: 32,
    textAlign: 'center',
    fontWeight: '500'
  },
  backButton: {
    backgroundColor: '#DC2626',
    paddingVertical: 16,
    paddingHorizontal: 40,
    borderRadius: 24,
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4
  },
  backButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700'
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'flex-end'
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 24,
    maxHeight: '85%'
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6'
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#111827'
  },
  modalClose: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F9FAFB',
    justifyContent: 'center',
    alignItems: 'center'
  },
  modalBody: {
    padding: 24
  },
  detailRow: {
    marginBottom: 20
  },
  detailLabel: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 1,
    fontWeight: '600'
  },
  detailValue: {
    fontSize: 17,
    color: '#111827',
    fontWeight: '700'
  },
  uidText: {
    fontSize: 14,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    backgroundColor: '#F9FAFB',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#F3F4F6'
  },
  roleBadge: {
    backgroundColor: '#DC2626',
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 16,
    alignSelf: 'flex-start'
  },
  roleBadgeAdmin: {
    backgroundColor: '#111827'
  },
  roleBadgeText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5
  },
  roleBadgeTextAdmin: {
    color: '#FFFFFF'
  },
  referralCodeContainer: {
    backgroundColor: '#F9FAFB',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginTop: 4,
    borderWidth: 1,
    borderColor: '#E5E7EB'
  },
  referralCode: {
    color: '#DC2626',
    fontSize: 20,
    fontWeight: '900',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    letterSpacing: 2
  },
  deleteButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    backgroundColor: '#FEE2E2',
    marginHorizontal: 24,
    marginBottom: 12,
    paddingVertical: 16,
    borderRadius: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FECACA'
  },
  deleteButtonText: {
    color: '#DC2626',
    fontSize: 16,
    fontWeight: '700'
  },
  closeModalButton: {
    backgroundColor: '#DC2626',
    margin: 24,
    marginTop: 0,
    paddingVertical: 18,
    borderRadius: 24,
    alignItems: 'center',
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4
  },
  closeModalButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700'
  },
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
