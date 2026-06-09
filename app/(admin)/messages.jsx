import Constants from 'expo-constants';
import { useFocusEffect, useRouter } from 'expo-router';
import {
    addDoc,
    collection,
    doc,
    getDoc,
    getDocs,
    onSnapshot,
    orderBy,
    query,
    where,
    writeBatch
} from 'firebase/firestore';
import { CheckCircle } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import {
    Alert,
    FlatList,
    KeyboardAvoidingView,
    Platform,
    RefreshControl,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { db } from '../../firebaseConfig';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useMessages } from '../context/MessageContext';
import { useTheme } from '../context/ThemeContext';

const ADMIN_ID = 'admin';

export default function AdminMessagesScreen() {
  const { user, isAdmin } = useAuth();
  const { adminUnreadByChat, markAsRead, markAllAdminMessagesAsRead } = useMessages();
  const { theme } = useTheme();
  const { language } = useLanguage();
  const router = useRouter();
  const config = Constants.expoConfig?.extra || {};
  const adminEmail = config.adminEmail || 'afrisale@admin.com';
  const [conversations, setConversations] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedItems, setSelectedItems] = useState(new Set());
  const title = language === 'English' ? 'Client Messages' : language === 'Español' ? 'Mensajes Clientes' : 'Messages Clients';
  const emptyTitle = language === 'English' ? 'No messages' : language === 'Español' ? 'No hay mensajes' : 'Aucun message';
  const emptySubtitle = language === 'English' ? 'Client messages will appear here' : language === 'Español' ? 'Los mensajes de los clientes aparecerán aquí' : 'Les messages des clients apparaîtront ici';
  const selectText = language === 'English' ? 'Select' : language === 'Español' ? 'Seleccionar' : 'Sélectionner';
  const cancelText = language === 'English' ? 'Cancel' : language === 'Español' ? 'Cancelar' : 'Annuler';
  const deleteText = language === 'English' ? 'Delete' : language === 'Español' ? 'Eliminar' : 'Supprimer';
  const replyPlaceholder = language === 'English' ? 'Type your response...' : language === 'Español' ? 'Escribe tu respuesta...' : 'Tapez votre réponse...';
  const sendText = language === 'English' ? 'Send' : language === 'Español' ? 'Enviar' : 'Envoyer';
  const backText = language === 'English' ? '← Back' : language === 'Español' ? '← Volver' : '← Retour';

  useFocusEffect(
    useCallback(() => {
      if (user && isAdmin) {
        markAllAdminMessagesAsRead();
      }
    }, [user, isAdmin, markAllAdminMessagesAsRead])
  );

  const toggleSelectionMode = () => {
    if (isSelectionMode) {
      setSelectedItems(new Set());
    }
    setIsSelectionMode(!isSelectionMode);
  };

  const toggleItemSelection = (chatId) => {
    const newSelected = new Set(selectedItems);
    if (newSelected.has(chatId)) {
      newSelected.delete(chatId);
    } else {
      newSelected.add(chatId);
    }
    setSelectedItems(newSelected);
  };

  const handleDeleteSelected = () => {
    if (selectedItems.size === 0) {
      Alert.alert('Information', 'Aucune conversation sélectionnée.');
      return;
    }

    Alert.alert(
      'Supprimer la sélection',
      `Voulez-vous supprimer les ${selectedItems.size} conversations sélectionnées et tous leurs messages ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              const batch = writeBatch(db);
              
              for (const chatId of selectedItems) {
                const q = query(collection(db, 'messages'), where('chatId', '==', chatId));
                const snap = await getDocs(q);
                snap.docs.forEach(docSnap => {
                  batch.delete(doc(db, 'messages', docSnap.id));
                });
              }
              
              await batch.commit();
              Alert.alert('Succès', 'Les conversations sélectionnées ont été supprimées.');
              setSelectedItems(new Set());
              setIsSelectionMode(false);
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
      '⚠️ Attention ! Voulez-vous vraiment supprimer TOUTES les conversations et TOUS les messages de la base de données ? Cette action est irréversible.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Tout supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              const q = query(collection(db, 'messages'));
              const snap = await getDocs(q);
              const batch = writeBatch(db);
              snap.docs.forEach(docSnap => {
                batch.delete(doc(db, 'messages', docSnap.id));
              });
              await batch.commit();
              Alert.alert('Succès', 'Toutes les conversations ont été supprimées.');
              setSelectedItems(new Set());
              setIsSelectionMode(false);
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

  // Charger les conversations
  useEffect(() => {
    if (!user || !isAdmin) return;

    const q = query(
      collection(db, 'messages'),
      where('senderId', '!=', ADMIN_ID),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, async (snapshot) => {
      // Grouper les messages par chatId
      const chatIds = [...new Set(snapshot.docs.map(doc => doc.data().chatId))];

      const convs = await Promise.all(chatIds.map(async (chatId) => {
        const userMessages = snapshot.docs
          .filter(doc => doc.data().chatId === chatId)
          .sort((a, b) => (b.data().createdAt?.seconds || 0) - (a.data().createdAt?.seconds || 0));

        const lastMsg = userMessages[0]?.data();
        const userId = lastMsg?.senderId || chatId.split('_').find(part => part !== ADMIN_ID);
        let displayName = lastMsg?.senderName || lastMsg?.userName || '';

        if (!displayName && userId) {
          try {
            const userDoc = await getDoc(doc(db, 'users', userId));
            if (userDoc.exists()) {
              const data = userDoc.data();
              displayName = data.displayName || [data.prenom, data.nom].filter(Boolean).join(' ') || data.fullName || '';
            }
          } catch (error) {
            console.error('Erreur chargement nom client:', error);
          }
        }

        return {
          chatId,
          userId,
          lastMessage: lastMsg?.text || '',
          lastTime: lastMsg?.createdAt?.toDate() || new Date(),
          email: lastMsg?.senderEmail || 'Client',
          displayName: displayName || lastMsg?.senderEmail?.split('@')[0] || 'Client'
        };
      }));

      setConversations(convs.sort((a, b) => b.lastTime - a.lastTime));
      setLoading(false);
      setRefreshing(false);
    });

    return unsubscribe;
  }, [user, isAdmin]);

  // Charger les messages d'une conversation
  useEffect(() => {
    if (!selectedChat) return;

    // Marquer comme lu immédiatement lors de l'ouverture
    markAsRead(selectedChat.chatId);

    const q = query(
      collection(db, 'messages'),
      where('chatId', '==', selectedChat.chatId),
      orderBy('createdAt', 'asc')
    );

    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        time: doc.data()?.createdAt?.toDate?.()
          ? new Date(doc.data().createdAt.seconds * 1000).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
          : ''
      }));
      setMessages(msgs);

      // Marquer automatiquement comme lu si de nouveaux messages de l'utilisateur arrivent
      const unreadUserMsgs = snapshot.docs.filter(
        d => d.data().senderId !== ADMIN_ID && !d.data().read
      );
      if (unreadUserMsgs.length > 0) {
        markAsRead(selectedChat.chatId);
      }
    });

    return unsubscribe;
  }, [selectedChat, markAsRead]);

  const viewabilityConfig = {
    itemVisiblePercentThreshold: 50,
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedChat) return;

    try {
      await addDoc(collection(db, 'messages'), {
        text: newMessage.trim(),
        senderId: ADMIN_ID,
        senderEmail: adminEmail,
        receiverId: selectedChat.userId,
        chatId: selectedChat.chatId,
        isFromAdmin: true,
        isFromUser: false,
        createdAt: new Date(),
        read: false
      });
      setNewMessage('');
    } catch (error) {
      Alert.alert('Erreur', 'Impossible d\'envoyer le message.');
    }
  };

  const formatTime = (date) => {
    return new Date(date).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const onRefresh = () => {
    setRefreshing(true);
    setLoading(true);
    setTimeout(() => {
      setRefreshing(false);
      setLoading(false);
    }, 2000);
  };

  if (!user || !isAdmin) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}> 
        <View style={[styles.header, { backgroundColor: theme.card, borderBottomColor: theme.border }]}> 
          <Text style={[styles.headerTitle, { color: theme.text }]}>{title}</Text>
        </View>
        <View style={styles.accessDenied}>
          <Text style={styles.accessDeniedIcon}>🔒</Text>
          <Text style={[styles.accessDeniedText, { color: theme.muted }]}> 
            {language === 'English' ? 'Admin access only' : language === 'Español' ? 'Acceso reservado al administrador' : "Accès réservé à l'administrateur"}
          </Text>
          <TouchableOpacity
            style={[styles.backButton, { backgroundColor: theme.card, borderColor: theme.border }]}
            onPress={() => router.push('/profil')}
          >
            <Text style={[styles.backButtonText, { color: theme.accent }]}>{language === 'English' ? 'Back to profile' : language === 'Español' ? 'Volver al perfil' : 'Retour au profil'}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Vue conversation sélectionnée
  if (selectedChat) {
    return (
      <KeyboardAvoidingView
        style={[styles.container, { backgroundColor: theme.background }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={[styles.header, { backgroundColor: theme.card, borderBottomColor: theme.border }]}> 
          <TouchableOpacity onPress={() => setSelectedChat(null)}>
            <Text style={[styles.backText, { color: theme.accent }]}>{backText}</Text>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text }]}>{selectedChat.displayName}</Text>
          <Text style={[styles.headerSubtitle, { color: theme.muted }]}>{selectedChat.email}</Text>
        </View>

        <FlatList
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={[styles.messageContainer, item.senderId === ADMIN_ID ? styles.adminMessage : styles.userMessage, { backgroundColor: item.senderId === ADMIN_ID ? theme.card : theme.accent }]}> 
              {item.product ? (
                <View style={[styles.productPin, { backgroundColor: theme.soft, borderColor: theme.border }]}> 
                  <Text style={[styles.productPinLabel, { color: theme.muted }]}>{language === 'English' ? 'Product' : language === 'Español' ? 'Producto' : 'Article'}</Text>
                  <Text style={[styles.productPinTitle, { color: theme.text }]} numberOfLines={2}>{item.product.title}</Text>
                  <Text style={[styles.productPinPrice, { color: theme.text }]}> 
                    {Math.round(Number(item.product.price || 0)).toLocaleString()} FCFA
                  </Text>
                </View>
              ) : null}
              <Text style={[styles.messageText, item.senderId === ADMIN_ID ? styles.adminMessageText : styles.userMessageText, { color: item.senderId === ADMIN_ID ? theme.text : '#FFFFFF' }]}>
                {item.text}
              </Text>
              {item.time && (
                <Text style={[styles.messageTime, item.senderId === ADMIN_ID ? styles.adminMessageTime : styles.userMessageTime]}> 
                  {item.time}
                </Text>
              )}
            </View>
          )}
          contentContainerStyle={styles.messageList}
          showsVerticalScrollIndicator={false}
        />

        <View style={[styles.inputContainer, { backgroundColor: theme.card, borderTopColor: theme.border }]}> 
          <TextInput
            style={[styles.input, { backgroundColor: theme.soft, color: theme.text, borderColor: theme.border }]}
            placeholder={replyPlaceholder}
            placeholderTextColor={theme.muted}
            value={newMessage}
            onChangeText={setNewMessage}
            multiline
            maxLength={500}
          />
          <TouchableOpacity
            style={[styles.sendButton, !newMessage.trim() && styles.sendButtonDisabled, { backgroundColor: !newMessage.trim() ? '#E5E7EB' : theme.accent }]}
            onPress={sendMessage}
            disabled={!newMessage.trim()}
          >
            <Text style={[styles.sendButtonText, { color: !newMessage.trim() ? '#9CA3AF' : '#FFFFFF' }]}>{sendText}</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    );
  }

  // Vue liste des conversations
  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}> 
      <View style={[styles.header, { backgroundColor: theme.card, borderBottomColor: theme.border }]}> 
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <Text style={[styles.headerTitle, { color: theme.text }]}>{title}</Text>
            <Text style={[styles.headerSubtitle, { color: theme.muted }]}>{conversations.length} {language === 'English' ? 'conversation(s)' : language === 'Español' ? 'conversación(es)' : 'conversation(s)'}</Text>
          </View>
          {conversations.length > 0 && (
            <TouchableOpacity style={[styles.selectHeaderBtn, { borderColor: theme.border }]} onPress={toggleSelectionMode}>
              <Text style={[styles.selectHeaderBtnText, { color: theme.accent }]}> 
                {isSelectionMode ? cancelText : selectText}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {loading ? (
        <View style={styles.loading}>
          <Text style={[styles.emptyText, { color: theme.muted }]}>{language === 'English' ? 'Loading...' : language === 'Español' ? 'Cargando...' : 'Chargement...'}</Text>
        </View>
      ) : conversations.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>💬</Text>
          <Text style={[styles.emptyText, { color: theme.text }]}>{emptyTitle}</Text>
          <Text style={[styles.emptySubtext, { color: theme.muted }]}>{emptySubtitle}</Text>
        </View>
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={(item) => item.chatId}
          contentContainerStyle={isSelectionMode && { paddingBottom: 100 }}
          renderItem={({ item }) => {
            const unread = adminUnreadByChat[item.chatId] || 0;
            const isSelected = selectedItems.has(item.chatId);
            return (
              <TouchableOpacity
                style={styles.conversationItem}
                onPress={() => isSelectionMode ? toggleItemSelection(item.chatId) : setSelectedChat(item)}
              >
                {isSelectionMode && (
                  <View style={{ marginRight: 12 }}>
                    <CheckCircle size={24} color={isSelected ? '#DC2626' : '#D1D5DB'} />
                  </View>
                )}
                <View style={styles.convAvatar}>
                  <Text style={styles.convAvatarText}>
                    {item.displayName?.charAt(0).toUpperCase() || '?'}
                  </Text>
                </View>
                <View style={styles.convContent}>
                  <Text style={[styles.convEmail, { color: theme.text }]}>{item.displayName}</Text>
                  <Text style={[styles.convMeta, { color: theme.muted }]}>{item.email}</Text>
                  <Text style={[styles.convLastMessage, { color: theme.muted }]} numberOfLines={1}>
                    {item.lastMessage}
                  </Text>
                </View>
                <View style={styles.convRight}>
                  <Text style={styles.convTime}>{formatTime(item.lastTime)}</Text>
                  {unread > 0 && (
                    <View style={styles.unreadBadge}>
                      <Text style={styles.unreadBadgeText}>{unread}</Text>
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            );
          }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#DC2626']} />
          }
        />
      )}

      {isSelectionMode && (
        <View style={[styles.selectionFooter, { backgroundColor: theme.card, borderTopColor: theme.border }]}> 
          <TouchableOpacity style={[styles.selectionFooterBtn, styles.deleteSelBtn]} onPress={handleDeleteSelected}>
            <Text style={styles.deleteSelBtnText}>{language === 'English' ? `Delete selected (${selectedItems.size})` : language === 'Español' ? `Eliminar selección (${selectedItems.size})` : `Supprimer la sélection (${selectedItems.size})`}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.selectionFooterBtn, styles.deleteAllBtn]} onPress={handleDeleteAll}>
            <Text style={styles.deleteAllBtnText}>{language === 'English' ? 'Delete all' : language === 'Español' ? 'Eliminar todo' : 'Tout supprimer'}</Text>
          </TouchableOpacity>
        </View>
      )}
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
  backText: { color: '#DC2626', fontSize: 16, marginBottom: 8, fontWeight: '700' },
  headerTitle: { fontSize: 32, fontWeight: '900', color: '#111827' },
  headerSubtitle: { fontSize: 15, color: '#6B7280', marginTop: 4 },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  emptyIcon: { fontSize: 64, marginBottom: 16 },
  emptyText: { fontSize: 20, color: '#111827', fontWeight: '800', marginBottom: 8 },
  emptySubtext: { fontSize: 15, color: '#6B7280' },
  conversationItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', padding: 20, borderBottomWidth: 1, borderBottomColor: '#F9FAFB' },
  convAvatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#F3F4F6', justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  convAvatarText: { fontSize: 24, fontWeight: '800', color: '#111827' },
  convContent: { flex: 1, paddingRight: 12 },
  convEmail: { fontSize: 16, fontWeight: '700', color: '#111827' },
  convMeta: { fontSize: 12, color: '#9CA3AF', marginTop: 2 },
  convLastMessage: { fontSize: 14, color: '#6B7280', marginTop: 4 },
  convRight: { alignItems: 'flex-end', justifyContent: 'center' },
  convTime: { fontSize: 13, color: '#9CA3AF', fontWeight: '500' },
  unreadBadge: { backgroundColor: '#DC2626', borderRadius: 12, minWidth: 24, height: 24, justifyContent: 'center', alignItems: 'center', marginTop: 6, paddingHorizontal: 8 },
  unreadBadgeText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },

  // Message styles
  messageList: { padding: 16, flexGrow: 1, backgroundColor: '#FFFFFF' },
  messageContainer: { maxWidth: '80%', marginBottom: 12, padding: 16, borderRadius: 20 },
  userMessage: {
    alignSelf: 'flex-start',
    backgroundColor: '#F9FAFB',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: '#F3F4F6'
  },
  adminMessage: {
    alignSelf: 'flex-end',
    backgroundColor: '#111827', // Sombre et élégant pour l'admin
    borderBottomRightRadius: 4,
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  messageText: { fontSize: 15, lineHeight: 22 },
  userMessageText: { color: '#111827' },
  adminMessageText: { color: '#FFFFFF' },
  messageTime: { fontSize: 11, marginTop: 6 },
  userMessageTime: { color: '#9CA3AF' },
  adminMessageTime: { color: 'rgba(255,255,255,0.7)', textAlign: 'right' },
  productPin: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  productPinLabel: { color: '#DC2626', fontSize: 11, fontWeight: '900', textTransform: 'uppercase', marginBottom: 4 },
  productPinTitle: { color: '#111827', fontSize: 14, fontWeight: '800' },
  productPinPrice: { color: '#16A34A', fontSize: 13, fontWeight: '800', marginTop: 4 },

  inputContainer: {
    flexDirection: 'row',
    padding: 16,
    paddingBottom: Platform.OS === 'ios' ? 24 : 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    alignItems: 'flex-end'
  },
  input: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingVertical: 12,
    fontSize: 16,
    maxHeight: 120,
    color: '#111827',
    borderWidth: 1,
    borderColor: '#F3F4F6'
  },
  sendButton: {
    backgroundColor: '#111827', // Sombre pour le bouton d'envoi admin
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 24,
    marginLeft: 12,
    justifyContent: 'center',
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  sendButtonDisabled: { backgroundColor: '#E5E7EB', shadowOpacity: 0, elevation: 0 },
  sendButtonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  accessDenied: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  accessDeniedIcon: { fontSize: 64, marginBottom: 16 },
  accessDeniedText: { fontSize: 18, color: '#6B7280', marginBottom: 32, textAlign: 'center', fontWeight: '500' },
  backButton: { backgroundColor: '#DC2626', paddingVertical: 16, paddingHorizontal: 32, borderRadius: 24 },
  backButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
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
