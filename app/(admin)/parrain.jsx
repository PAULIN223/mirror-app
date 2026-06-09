import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import {
    collection,
    deleteDoc,
    doc,
    getDocs,
    onSnapshot,
    orderBy,
    query,
    where
} from 'firebase/firestore';
import { CheckCircle } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Modal,
    RefreshControl,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { db } from '../../firebaseConfig';
import { useAuth } from '../context/AuthContext';

export default function AdminParrainageScreen() {
  const router = useRouter();
  const { user, isAdmin } = useAuth();
  const config = Constants.expoConfig?.extra || {};
  const adminEmail = config.adminEmail || 'afrisale@admin.com';
  const [parrains, setParrains] = useState([]);
  const [filleuls, setFilleuls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showFilleuls, setShowFilleuls] = useState(false);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [detailTarget, setDetailTarget] = useState(null);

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
              fetchData();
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
    const activeList = showFilleuls ? filleuls : parrains;
    const deletableUsers = activeList.filter(u => u.email !== adminEmail);
    
    if (deletableUsers.length === 0) {
      Alert.alert('Information', 'Aucun utilisateur à supprimer.');
      return;
    }

    Alert.alert(
      'Tout supprimer',
      `⚠️ Attention ! Voulez-vous vraiment supprimer TOUS les utilisateurs (${deletableUsers.length}) de cette liste (sauf le compte administrateur) ? Cette action est irréversible.`,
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
              Alert.alert('Succès', 'Tous les utilisateurs de cette liste ont été supprimés.');
              setSelectedItems(new Set());
              setIsSelectionMode(false);
              fetchData();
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

  const fetchData = async () => {
    if (!isAdmin) return;

    try {
      // Récupérer les utilisateurs qui ont au moins 1 filleul (parrains)
      const parrainsQuery = query(
        collection(db, 'users'),
        where('referralCount', '>=', 1),
        orderBy('referralCount', 'desc')
      );
      const parrainsSnapshot = await getDocs(parrainsQuery);
      const parrainsData = parrainsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data()?.createdAt?.toDate() || new Date()
      }));
      setParrains(parrainsData);

      // Récupérer les utilisateurs qui ont été parrainés (filleuls)
      const filleulsQuery = query(
        collection(db, 'users'),
        where('referredBy', '!=', null)
      );
      const filleulsSnapshot = await getDocs(filleulsQuery);
      
      // Pour chaque filleul, récupérer les infos du parrain
      const filleulsData = await Promise.all(
        filleulsSnapshot.docs.map(async (doc) => {
          const data = doc.data();
          let parrainInfo = null;
          
          if (data.referredBy) {
            // Chercher le parrain par son code de parrainage
            const parrainQuery = query(
              collection(db, 'users'),
              where('referralCode', '==', data.referredBy)
            );
            const parrainSnapshot = await getDocs(parrainQuery);
            if (!parrainSnapshot.empty) {
              const parrainDoc = parrainSnapshot.docs[0];
              parrainInfo = {
                id: parrainDoc.id,
                email: parrainDoc.data().email,
                displayName: parrainDoc.data().displayName
              };
            }
          }
          
          return {
            id: doc.id,
            ...data,
            createdAt: data.createdAt?.toDate() || new Date(),
            parrainInfo
          };
        })
      );
      
      setFilleuls(filleulsData);
    } catch (error) {
      console.error('Erreur:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (!user || !isAdmin) return;

    fetchData();

    // Écouter les changements en temps réel
    const parrainsQuery = query(
      collection(db, 'users'),
      where('referralCount', '>=', 1),
      orderBy('referralCount', 'desc')
    );

    const unsubscribe = onSnapshot(parrainsQuery, () => {
      fetchData();
    });

    return unsubscribe;
  }, [user, isAdmin]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const formatDate = (date) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  if (!user || !isAdmin) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Parrainage</Text>
        </View>
        <View style={styles.accessDenied}>
          <Text style={styles.accessDeniedIcon}>🔒</Text>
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

  const openDetails = (type, item) => {
    setDetailTarget({ type, item });
    setDetailModalVisible(true);
  };

  const getFilleulsForParrain = (parrain) => {
    if (!parrain?.referralCode) return [];
    return filleuls.filter(f => f.referredBy === parrain.referralCode);
  };

  const renderParrainItem = ({ item }) => {
    const isSelected = selectedItems.has(item.id);
    return (
      <TouchableOpacity 
        activeOpacity={isSelectionMode ? 0.8 : 1}
        onPress={() => isSelectionMode ? toggleItemSelection(item.id, item.email) : openDetails('parrain', item)}
        style={[styles.filleulItem, { flexDirection: 'row', alignItems: 'center' }]}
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
        <View style={styles.filleulAvatar}>
          <Text style={styles.filleulAvatarText}>
            {item.displayName?.charAt(0).toUpperCase() || item.email?.charAt(0).toUpperCase() || '?'}
          </Text>
        </View>
        <View style={[styles.filleulInfo, { flex: 1 }]}>
          <Text style={styles.filleulName}>
            {item.displayName || item.email.split('@')[0]}
          </Text>
          <Text style={styles.filleulEmail} numberOfLines={1}>
            {item.email}
          </Text>
          <Text style={styles.filleulDate}>
            Code: {item.referralCode}
          </Text>
        </View>
        <View style={styles.parrainStats}>
          <Text style={styles.parrainCount}>{item.referralCount}</Text>
          <Text style={styles.parrainLabel}>
            {item.referralCount === 1 ? 'filleul' : 'filleuls'}
          </Text>
        </View>
        {!isSelectionMode && (
          <TouchableOpacity
            style={styles.detailButton}
            onPress={() => openDetails('parrain', item)}
          >
            <Text style={styles.detailButtonText}>Voir details</Text>
          </TouchableOpacity>
        )}
      </TouchableOpacity>
    );
  };

  const renderFilleulItem = ({ item }) => {
    const isSelected = selectedItems.has(item.id);
    return (
      <TouchableOpacity 
        activeOpacity={isSelectionMode ? 0.8 : 1}
        onPress={() => isSelectionMode ? toggleItemSelection(item.id, item.email) : openDetails('filleul', item)}
        style={[styles.filleulItem, { flexDirection: 'row', alignItems: 'center' }]}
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
        <View style={styles.filleulAvatar}>
          <Text style={styles.filleulAvatarText}>
            {item.displayName?.charAt(0).toUpperCase() || item.email?.charAt(0).toUpperCase() || '?'}
          </Text>
        </View>
        <View style={[styles.filleulInfo, { flex: 1 }]}>
          <Text style={styles.filleulName}>
            {item.displayName || item.email.split('@')[0]}
          </Text>
          <Text style={styles.filleulEmail} numberOfLines={1}>
            {item.email}
          </Text>
          <Text style={styles.filleulDate}>
            Inscrit le {formatDate(item.createdAt)}
          </Text>
          {item.parrainInfo && (
            <View style={styles.parrainBadge}>
              <Text style={styles.parrainBadgeLabel}>Parrain:</Text>
              <Text style={styles.parrainBadgeText}>
                {item.parrainInfo.displayName || item.parrainInfo.email}
              </Text>
            </View>
          )}
        </View>
        {!isSelectionMode && (
          <TouchableOpacity
            style={styles.detailButton}
            onPress={() => openDetails('filleul', item)}
          >
            <Text style={styles.detailButtonText}>Voir details</Text>
          </TouchableOpacity>
        )}
      </TouchableOpacity>
    );
  };

  // Calculer le total de filleuls
  const totalFilleuls = parrains.reduce((sum, p) => sum + (p.referralCount || 0), 0);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <Text style={styles.headerTitle}>Parrainage</Text>
            <Text style={styles.headerSubtitle}>
              {parrains.length} parrain(s) • {filleuls.length} filleul(s)
            </Text>
          </View>
          {(showFilleuls ? filleuls.length > 0 : parrains.length > 0) && (
            <TouchableOpacity style={styles.selectHeaderBtn} onPress={toggleSelectionMode}>
              <Text style={styles.selectHeaderBtnText}>
                {isSelectionMode ? 'Annuler' : 'Sélectionner'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Toggle Buttons */}
      <View style={styles.toggleContainer}>
        <TouchableOpacity 
          style={[styles.toggleButton, !showFilleuls && styles.toggleButtonActive]}
          onPress={() => { setShowFilleuls(false); setSelectedItems(new Set()); }}
        >
          <Text style={[styles.toggleText, !showFilleuls && styles.toggleTextActive]}>
            Parrains ({parrains.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.toggleButton, showFilleuls && styles.toggleButtonActive]}
          onPress={() => { setShowFilleuls(true); setSelectedItems(new Set()); }}
        >
          <Text style={[styles.toggleText, showFilleuls && styles.toggleTextActive]}>
            Filleuls ({filleuls.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Stats Banner */}
      <View style={styles.statsBanner}>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{totalFilleuls}</Text>
          <Text style={styles.statLabel}>Total filleuls</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{parrains.length}</Text>
          <Text style={styles.statLabel}>Parrains actifs</Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#DC2626" />
          <Text style={styles.loadingText}>Chargement...</Text>
        </View>
      ) : showFilleuls ? (
        filleuls.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>👥</Text>
            <Text style={styles.emptyText}>Aucun filleul</Text>
            <Text style={styles.emptySubtext}>
              Les utilisateurs inscrits avec un code de parrainage apparaîtront ici
            </Text>
          </View>
        ) : (
          <FlatList
            data={filleuls}
            keyExtractor={(item) => item.id}
            renderItem={renderFilleulItem}
            contentContainerStyle={[styles.listContent, isSelectionMode && { paddingBottom: 100 }]}
            refreshControl={
              <RefreshControl 
                refreshing={refreshing} 
                onRefresh={onRefresh} 
                colors={['#DC2626']} 
              />
            }
          />
        )
      ) : parrains.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>🎁</Text>
          <Text style={styles.emptyText}>Aucun parrainage</Text>
          <Text style={styles.emptySubtext}>
            Les utilisateurs qui parrainent apparaîtront ici
          </Text>
        </View>
      ) : (
        <FlatList
          data={parrains}
          keyExtractor={(item) => item.id}
          renderItem={renderParrainItem}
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
        visible={detailModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setDetailModalVisible(false)}
      >
        <View style={styles.detailOverlay}>
          <View style={styles.detailModal}>
            <Text style={styles.detailTitle}>Details parrainage</Text>

            {detailTarget?.type === 'parrain' && (
              <View style={styles.detailSection}>
                <Text style={styles.detailLabel}>Parrain</Text>
                <Text style={styles.detailValue}>
                  {detailTarget.item.displayName || detailTarget.item.email}
                </Text>
                <Text style={styles.detailSub}>
                  Code: {detailTarget.item.referralCode || 'N/A'}
                </Text>

                <Text style={styles.detailLabel}>Filleuls ayant utilise le code</Text>
                {getFilleulsForParrain(detailTarget.item).length === 0 ? (
                  <Text style={styles.detailSub}>Aucun filleul</Text>
                ) : (
                  getFilleulsForParrain(detailTarget.item).map((f) => (
                    <Text key={f.id} style={styles.detailSub}>
                      - {f.displayName || f.email}
                    </Text>
                  ))
                )}
              </View>
            )}

            {detailTarget?.type === 'filleul' && (
              <View style={styles.detailSection}>
                <Text style={styles.detailLabel}>Filleul</Text>
                <Text style={styles.detailValue}>
                  {detailTarget.item.displayName || detailTarget.item.email}
                </Text>
                <Text style={styles.detailSub}>
                  Inscrit le {formatDate(detailTarget.item.createdAt)}
                </Text>

                <Text style={styles.detailLabel}>Parrain utilise</Text>
                <Text style={styles.detailSub}>
                  {detailTarget.item.parrainInfo
                    ? `${detailTarget.item.parrainInfo.displayName || detailTarget.item.parrainInfo.email}`
                    : 'Aucun'}
                </Text>
              </View>
            )}

            <TouchableOpacity
              style={styles.detailCloseButton}
              onPress={() => setDetailModalVisible(false)}
            >
              <Text style={styles.detailCloseText}>Fermer</Text>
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
  toggleContainer: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    paddingVertical: 16,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6'
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB'
  },
  toggleButtonActive: {
    backgroundColor: '#DC2626',
    borderColor: '#DC2626'
  },
  toggleText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#6B7280'
  },
  toggleTextActive: {
    color: '#FFFFFF'
  },
  statsBanner: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 24,
    marginTop: 24,
    marginBottom: 8,
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2
  },
  statItem: {
    flex: 1,
    alignItems: 'center'
  },
  statNumber: {
    fontSize: 36,
    fontWeight: '900',
    color: '#111827'
  },
  statLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 6,
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 0.5
  },
  statDivider: {
    width: 1,
    backgroundColor: '#F3F4F6',
    marginHorizontal: 20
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
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16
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
    padding: 24
  },
  parrainItem: {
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
  rankBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FEF3C7',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    borderWidth: 1,
    borderColor: '#FDE68A'
  },
  rankText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#D97706'
  },
  parrainAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#F9FAFB',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB'
  },
  parrainAvatarText: {
    fontSize: 20,
    fontWeight: '800',
    color: '#DC2626'
  },
  parrainInfo: {
    flex: 1,
    paddingRight: 12
  },
  parrainName: {
    fontSize: 17,
    fontWeight: '800',
    color: '#111827'
  },
  parrainEmail: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4
  },
  parrainDate: {
    fontSize: 13,
    color: '#111827',
    marginTop: 4,
    fontWeight: '600'
  },
  parrainStats: {
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FECACA'
  },
  parrainCount: {
    fontSize: 24,
    fontWeight: '900',
    color: '#DC2626'
  },
  parrainLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#DC2626',
    textTransform: 'uppercase',
    letterSpacing: 0.5
  },
  detailButton: {
    marginLeft: 12,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
    alignSelf: 'center'
  },
  detailButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#111827'
  },
  filleulItem: {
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
  filleulAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#F9FAFB',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB'
  },
  filleulAvatarText: {
    fontSize: 20,
    fontWeight: '800',
    color: '#10B981'
  },
  filleulInfo: {
    flex: 1
  },
  filleulName: {
    fontSize: 17,
    fontWeight: '800',
    color: '#111827'
  },
  filleulEmail: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4
  },
  filleulDate: {
    fontSize: 13,
    color: '#9CA3AF',
    marginTop: 4
  },
  parrainBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: '#F3F4F6'
  },
  parrainBadgeLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginRight: 6,
    fontWeight: '600'
  },
  parrainBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#111827'
  },
  detailOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end'
  },
  detailModal: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24
  },
  detailTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#111827',
    marginBottom: 16
  },
  detailSection: {
    marginBottom: 16
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6B7280',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5
  },
  detailValue: {
    fontSize: 16,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 6
  },
  detailSub: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 4
  },
  detailCloseButton: {
    marginTop: 8,
    backgroundColor: '#DC2626',
    borderRadius: 18,
    paddingVertical: 12,
    alignItems: 'center'
  },
  detailCloseText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700'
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
    paddingHorizontal: 32,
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
  selectHeaderBtn: {
    backgroundColor: '#F3F4F6',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB'
  },
  selectHeaderBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827'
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
    shadowRadius: 10
  },
  selectionFooterBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center'
  },
  deleteSelBtn: {
    backgroundColor: '#111827'
  },
  deleteSelBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14
  },
  deleteAllBtn: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FCA5A5'
  },
  deleteAllBtnText: {
    color: '#DC2626',
    fontWeight: '800',
    fontSize: 14
  }
});
