import { useRouter } from 'expo-router';
import {
    addDoc,
    collection,
    deleteDoc,
    doc,
    onSnapshot,
    query,
    serverTimestamp,
    updateDoc,
    where,
} from 'firebase/firestore';
import { ChevronLeft, Edit2, MapPin, Plus, Star, Trash2 } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
    Alert,
    FlatList,
    KeyboardAvoidingView,
    Modal,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { db } from '../../firebaseConfig';
import { useAuth } from '../context/AuthContext';

const EMPTY_FORM = {
  label: '',
  nom: '',
  telephone: '',
  adresse: '',
  ville: '',
  pays: '',
};

export default function AdressesScreen() {
  const { user } = useAuth();
  const router = useRouter();

  const [adresses, setAdresses] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  // Charger les adresses depuis Firestore (tri côté client, pas besoin d'index composite)
  useEffect(() => {
    if (!user) {
      setAdresses([]);
      return;
    }

    const q = query(
      collection(db, 'adresses'),
      where('userId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => {
          const ta = a.createdAt?.seconds ?? 0;
          const tb = b.createdAt?.seconds ?? 0;
          return tb - ta; // plus récent en premier
        });
      setAdresses(data);
    });

    return unsubscribe;
  }, [user]);

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalVisible(true);
  };

  const openEdit = (item) => {
    setEditingId(item.id);
    setForm({
      label: item.label || '',
      nom: item.nom || '',
      telephone: item.telephone || '',
      adresse: item.adresse || '',
      ville: item.ville || '',
      pays: item.pays || '',
    });
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!form.nom.trim() || !form.adresse.trim() || !form.ville.trim()) {
      Alert.alert('Champs requis', 'Veuillez remplir : Nom, Adresse et Ville.');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await updateDoc(doc(db, 'adresses', editingId), {
          label: form.label,
          nom: form.nom,
          telephone: form.telephone,
          adresse: form.adresse,
          ville: form.ville,
          pays: form.pays,
          updatedAt: serverTimestamp(),
        });
      } else {
        await addDoc(collection(db, 'adresses'), {
          ...form,
          userId: user.uid,
          isDefault: adresses.length === 0,
          createdAt: serverTimestamp(),
        });
      }
      setModalVisible(false);
    } catch (e) {
      console.error('Erreur save adresse:', e);
      Alert.alert('Erreur', "Impossible de sauvegarder l'adresse.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (id) => {
    Alert.alert(
      "Supprimer l'adresse",
      'Êtes-vous sûr de vouloir supprimer cette adresse ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteDoc(doc(db, 'adresses', id));
            } catch (e) {
              console.error('Erreur delete adresse:', e);
              Alert.alert('Erreur', "Impossible de supprimer l'adresse.");
            }
          },
        },
      ]
    );
  };

  const handleSetDefault = async (id) => {
    try {
      await Promise.all(
        adresses.map((a) =>
          updateDoc(doc(db, 'adresses', a.id), { isDefault: a.id === id })
        )
      );
    } catch (e) {
      console.error('Erreur setDefault:', e);
      Alert.alert('Erreur', "Impossible de définir l'adresse par défaut.");
    }
  };

  if (!user) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <ChevronLeft color="#FFFFFF" size={26} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Carnet d&apos;adresses</Text>
        </View>
        <View style={styles.centered}>
          <Text style={styles.emptyIcon}>📍</Text>
          <Text style={styles.emptyText}>Connectez-vous pour gérer vos adresses</Text>
          <TouchableOpacity style={styles.primaryBtn} onPress={() => router.push('/profil')}>
            <Text style={styles.primaryBtnText}>Se connecter</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ChevronLeft color="#FFFFFF" size={26} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Carnet d&apos;adresses</Text>
        <TouchableOpacity onPress={openAdd} style={styles.headerAddBtn}>
          <Plus color="#FFFFFF" size={24} />
        </TouchableOpacity>
      </View>

      {/* ── Liste ── */}
      {adresses.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.emptyIcon}>📍</Text>
          <Text style={styles.emptyText}>Aucune adresse enregistrée</Text>
          <TouchableOpacity style={styles.primaryBtn} onPress={openAdd}>
            <Text style={styles.primaryBtnText}>Ajouter une adresse</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={adresses}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <View style={[styles.card, item.isDefault && styles.cardDefault]}>
              {item.isDefault && (
                <View style={styles.defaultBadge}>
                  <Star color="#D97706" size={12} fill="#D97706" />
                  <Text style={styles.defaultBadgeText}>  Par défaut</Text>
                </View>
              )}

              <View style={styles.cardRow}>
                <View style={styles.cardIconBg}>
                  <MapPin color="#DC2626" size={20} />
                </View>
                <View style={styles.cardContent}>
                  {!!item.label && (
                    <Text style={styles.cardLabel}>{item.label}</Text>
                  )}
                  <Text style={styles.cardName}>{item.nom}</Text>
                  <Text style={styles.cardLine}>{item.adresse}</Text>
                  <Text style={styles.cardLine}>
                    {[item.ville, item.pays].filter(Boolean).join(', ')}
                  </Text>
                  {!!item.telephone && (
                    <Text style={styles.cardPhone}>{item.telephone}</Text>
                  )}
                </View>
              </View>

              <View style={styles.cardActions}>
                {!item.isDefault && (
                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => handleSetDefault(item.id)}
                  >
                    <Star color="#D97706" size={15} />
                    <Text style={[styles.actionText, { color: '#D97706' }]}>Par défaut</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity style={styles.actionBtn} onPress={() => openEdit(item)}>
                  <Edit2 color="#3B82F6" size={15} />
                  <Text style={[styles.actionText, { color: '#3B82F6' }]}>Modifier</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionBtn} onPress={() => handleDelete(item.id)}>
                  <Trash2 color="#EF4444" size={15} />
                  <Text style={[styles.actionText, { color: '#EF4444' }]}>Supprimer</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}

      {/* ── Modal Ajouter / Modifier ── */}
      <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={() => setModalVisible(false)}>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>
              {editingId ? "Modifier l&apos;adresse" : 'Nouvelle adresse'}
            </Text>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Text style={styles.inputLabel}>Étiquette (ex : Maison, Bureau)</Text>
              <TextInput
                style={styles.input}
                placeholder="Ex : Maison"
                placeholderTextColor="#9CA3AF"
                value={form.label}
                onChangeText={(v) => setForm((f) => ({ ...f, label: v }))}
              />

              <Text style={styles.inputLabel}>Nom complet *</Text>
              <TextInput
                style={styles.input}
                placeholder="Prénom et Nom"
                placeholderTextColor="#9CA3AF"
                value={form.nom}
                onChangeText={(v) => setForm((f) => ({ ...f, nom: v }))}
              />

              <Text style={styles.inputLabel}>Téléphone</Text>
              <TextInput
                style={styles.input}
                placeholder="+XX XX XX XX XX"
                placeholderTextColor="#9CA3AF"
                keyboardType="phone-pad"
                value={form.telephone}
                onChangeText={(v) => setForm((f) => ({ ...f, telephone: v }))}
              />

              <Text style={styles.inputLabel}>Adresse *</Text>
              <TextInput
                style={styles.input}
                placeholder="Numéro et nom de rue"
                placeholderTextColor="#9CA3AF"
                value={form.adresse}
                onChangeText={(v) => setForm((f) => ({ ...f, adresse: v }))}
              />

              <Text style={styles.inputLabel}>Ville *</Text>
              <TextInput
                style={styles.input}
                placeholder="Ville"
                placeholderTextColor="#9CA3AF"
                value={form.ville}
                onChangeText={(v) => setForm((f) => ({ ...f, ville: v }))}
              />

              <Text style={styles.inputLabel}>Pays</Text>
              <TextInput
                style={styles.input}
                placeholder="Pays"
                placeholderTextColor="#9CA3AF"
                value={form.pays}
                onChangeText={(v) => setForm((f) => ({ ...f, pays: v }))}
              />
            </ScrollView>

            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setModalVisible(false)}
                disabled={saving}
              >
                <Text style={styles.cancelBtnText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.saveBtn, saving && { opacity: 0.6 }]}
                onPress={handleSave}
                disabled={saving}
              >
                <Text style={styles.saveBtnText}>
                  {saving ? 'Enregistrement...' : 'Enregistrer'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F4F6' },

  header: {
    backgroundColor: '#DC2626',
    paddingTop: Platform.OS === 'ios' ? 56 : 44,
    paddingBottom: 20,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backBtn: { marginRight: 12 },
  headerTitle: { flex: 1, fontSize: 22, fontWeight: 'bold', color: '#FFFFFF' },
  headerAddBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  emptyIcon: { fontSize: 56, marginBottom: 16 },
  emptyText: { fontSize: 16, color: '#6B7280', textAlign: 'center', marginBottom: 24, fontWeight: '500' },
  primaryBtn: { backgroundColor: '#DC2626', paddingVertical: 14, paddingHorizontal: 32, borderRadius: 12 },
  primaryBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },

  list: { padding: 16, paddingBottom: 40 },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  cardDefault: { borderColor: '#FDE68A', backgroundColor: '#FFFBEB' },

  defaultBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    marginBottom: 10,
  },
  defaultBadgeText: { fontSize: 11, color: '#D97706', fontWeight: '700' },

  cardRow: { flexDirection: 'row' },
  cardIconBg: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  cardContent: { flex: 1 },
  cardLabel: { fontSize: 12, fontWeight: '700', color: '#DC2626', marginBottom: 2 },
  cardName: { fontSize: 15, fontWeight: '700', color: '#111827', marginBottom: 2 },
  cardLine: { fontSize: 14, color: '#4B5563', lineHeight: 20 },
  cardPhone: { fontSize: 13, color: '#6B7280', marginTop: 4 },

  cardActions: {
    flexDirection: 'row',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    flexWrap: 'wrap',
  },
  actionBtn: { flexDirection: 'row', alignItems: 'center', marginRight: 16, marginBottom: 4 },
  actionText: { fontSize: 13, fontWeight: '600', marginLeft: 4 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '92%',
  },
  modalTitle: { fontSize: 20, fontWeight: '900', color: '#111827', marginBottom: 16 },

  inputLabel: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6, marginTop: 14 },
  input: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: '#111827',
  },

  modalBtns: { flexDirection: 'row', marginTop: 24 },
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    marginRight: 10,
  },
  cancelBtnText: { fontSize: 16, color: '#6B7280', fontWeight: '600' },
  saveBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#DC2626',
    alignItems: 'center',
  },
  saveBtnText: { fontSize: 16, color: '#FFFFFF', fontWeight: '700' },
});
