import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { addDoc, collection, onSnapshot, orderBy, query, serverTimestamp, where } from 'firebase/firestore';
import { MessageSquare, X } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    KeyboardAvoidingView,
    Platform,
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

export default function MessagesTab() {
  const { user } = useAuth();
  const { markMessageAsRead, markMessagesAsRead } = useMessages();
  const { theme } = useTheme();
  const { language } = useLanguage();
  const router = useRouter();
  const params = useLocalSearchParams();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [pinnedProduct, setPinnedProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const flatListRef = useRef(null);

  // Créer un chatId unique pour chaque utilisateur avec l'admin
  const chatId = user ? `${user.uid}_${ADMIN_ID}` : null;

  useEffect(() => {
    if (!params?.productId) return;
    const product = {
      id: String(params.productId),
      title: String(params.productTitle || 'Produit'),
      price: String(params.productPrice || '0'),
      image: String(params.productImage || ''),
    };
    setPinnedProduct(product);
    setNewMessage((current) => current || `Bonjour, je suis interesse par cet article : ${product.title}`);
  }, [params?.productId, params?.productTitle, params?.productPrice, params?.productImage]);

  useEffect(() => {
    if (!user?.uid || !chatId) {
      setLoading(false);
      return;
    }

    // Écouter les messages de la conversation avec l'admin

    // Écouter les messages de la conversation avec l'admin
    const q = query(
      collection(db, 'messages'),
      where('chatId', '==', chatId),
      orderBy('createdAt', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        time: doc.data()?.createdAt?.toDate?.()
          ? new Date(doc.data().createdAt.seconds * 1000).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
          : ''
      }));
      setMessages(msgs);
      setLoading(false);

      // Marquer automatiquement comme lu si de nouveaux messages de l'admin arrivent
      const unreadAdminMsgs = snapshot.docs.filter(
        d => d.data().isFromAdmin && !d.data().read
      );
      if (unreadAdminMsgs.length > 0) {
        markMessagesAsRead();
      }

      // Scroll vers le bas quand nouveau message
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    });

    return unsubscribe;
  }, [user?.uid, chatId, markMessagesAsRead]);

  useFocusEffect(
    useCallback(() => {
      if (!user?.uid) return;
      markMessagesAsRead();
    }, [user?.uid, markMessagesAsRead])
  );

  const onViewableItemsChanged = useCallback(({ viewableItems }) => {
    viewableItems.forEach((item) => {
      if (item.item.senderId === ADMIN_ID && !item.item.read) {
        markMessageAsRead(item.item.id);
      }
    });
  }, [markMessageAsRead]);

  const viewabilityConfig = {
    itemVisiblePercentThreshold: 50, // Item is considered viewable if 50% is visible
  };

  const handleSend = async () => {
    if (!newMessage.trim() || !user) return;

    setSending(true);
    try {
      await addDoc(collection(db, 'messages'), {
        text: newMessage.trim(),
        senderId: user.uid,
        senderEmail: user.email,
        senderName: user.displayName || user.email?.split('@')[0] || 'Client',
        chatId: chatId,
        isFromUser: true,
        product: pinnedProduct,
        createdAt: serverTimestamp(),
        read: false
      });
      setNewMessage('');
      setPinnedProduct(null);
    } catch (error) {
      console.error('Erreur:', error);
    } finally {
      setSending(false);
    }
  };

  if (!user) {
    const loginText = language === 'English' ? 'Log in to send messages' : language === 'Español' ? 'Inicia sesión para enviar mensajes' : 'Connectez-vous pour envoyer des messages';
    const loginButtonText = language === 'English' ? 'Log in' : language === 'Español' ? 'Iniciar sesión' : 'Se connecter';

    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}> 
        <View style={[styles.header, { backgroundColor: theme.card }]}> 
          <Text style={[styles.headerTitle, { color: theme.text }]}>{language === 'English' ? 'Messages' : language === 'Español' ? 'Mensajes' : 'Messages'}</Text>
        </View>
        <View style={styles.loginContainer}>
          <MessageSquare size={64} color={theme.muted} strokeWidth={1} style={{ marginBottom: 16 }} />
          <Text style={[styles.loginText, { color: theme.muted }]}>{loginText}</Text>
          <TouchableOpacity style={[styles.loginButton, { backgroundColor: theme.accent }]} onPress={() => router.push('/profil')}>
            <Text style={styles.loginButtonText}>{loginButtonText}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}> 
        <View style={[styles.header, { backgroundColor: theme.card }]}> 
          <Text style={[styles.headerTitle, { color: theme.text }]}>{language === 'English' ? 'Messages' : language === 'Español' ? 'Mensajes' : 'Messages'}</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.accent} />
        </View>
      </View>
    );
  }

  const headerTitle = language === 'English' ? 'Messages' : language === 'Español' ? 'Mensajes' : 'Messages';
  const headerSubtitle = language === 'English' ? 'Contact the vendor' : language === 'Español' ? 'Contacta al vendedor' : 'Contactez le vendeur';
  const placeholderText = language === 'English' ? 'Type your message...' : language === 'Español' ? 'Escribe tu mensaje...' : 'Tapez votre message...';
  const startConversationTitle = language === 'English' ? 'Start the chat' : language === 'Español' ? 'Inicia la conversación' : 'Commencez la conversation';
  const startConversationSubtitle = language === 'English' ? 'Send a message to the seller. He will answer you quickly!' : language === 'Español' ? 'Envía un mensaje al vendedor. Te responderá pronto!' : 'Envoyez un message au vendeur. Il vous répondra rapidement !';
  const sendButtonText = language === 'English' ? 'Send' : language === 'Español' ? 'Enviar' : 'Envoyer';
  const pinnedLabel = language === 'English' ? 'Pinned product' : language === 'Español' ? 'Producto fijado' : 'Article epingle';

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <View style={[styles.header, { backgroundColor: theme.card, borderBottomColor: theme.border }]}> 
        <Text style={[styles.headerTitle, { color: theme.text }]}>{headerTitle}</Text>
        <Text style={[styles.headerSubtitle, { color: theme.muted }]}>{headerSubtitle}</Text>
      </View>

      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={[styles.messageContainer, item.isFromUser ? styles.userMessage : styles.adminMessage, { backgroundColor: item.isFromUser ? theme.accent : theme.card }]}> 
            {item.product ? (
              <View style={[styles.productPin, { backgroundColor: theme.soft, borderColor: theme.border }]}> 
                <Text style={[styles.productPinLabel, { color: theme.muted }]}>{language === 'English' ? 'Product' : language === 'Español' ? 'Producto' : 'Article'}</Text>
                <Text style={[styles.productPinTitle, { color: theme.text }]} numberOfLines={2}>{item.product.title}</Text>
                <Text style={[styles.productPinPrice, { color: theme.text }]}> 
                  {Math.round(Number(item.product.price || 0)).toLocaleString()} FCFA
                </Text>
              </View>
            ) : null}
            <Text style={[styles.messageText, item.isFromUser ? styles.userMessageText : styles.adminMessageText, { color: item.isFromUser ? '#FFFFFF' : theme.text }]}>
              {item.text}
            </Text>
            {item.time && (
              <Text style={[styles.messageTime, item.isFromUser ? styles.userMessageTime : styles.adminMessageTime]}>
                {item.time}
              </Text>
            )}
          </View>
        )}
        contentContainerStyle={styles.messageList}
        showsVerticalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <MessageSquare size={64} color={theme.muted} strokeWidth={1} style={{ marginBottom: 16 }} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>{startConversationTitle}</Text>
            <Text style={[styles.emptyText, { color: theme.muted }]}> 
              {startConversationSubtitle}
            </Text>
          </View>
        }
      />

      <View style={[styles.inputContainer, { backgroundColor: theme.card, borderTopColor: theme.border }]}> 
        {pinnedProduct ? (
          <View style={[styles.composerProduct, { backgroundColor: theme.soft, borderColor: theme.border }]}> 
            <View style={styles.composerProductText}>
              <Text style={[styles.productPinLabel, { color: theme.muted }]}>{pinnedLabel}</Text>
              <Text style={[styles.productPinTitle, { color: theme.text }]} numberOfLines={1}>{pinnedProduct.title}</Text>
            </View>
            <TouchableOpacity style={[styles.clearProductButton, { backgroundColor: theme.card }]} onPress={() => setPinnedProduct(null)}>
              <X size={18} color={theme.muted} />
            </TouchableOpacity>
          </View>
        ) : null}
        <TextInput
          style={[styles.input, { backgroundColor: theme.soft, borderColor: theme.border, color: theme.text }]}
          placeholder={placeholderText}
          placeholderTextColor={theme.muted}
          value={newMessage}
          onChangeText={setNewMessage}
          multiline
          maxLength={500}
        />
        <TouchableOpacity
          style={[styles.sendButton, (!newMessage.trim() || sending) && styles.sendButtonDisabled, { backgroundColor: (!newMessage.trim() || sending) ? '#E5E7EB' : theme.accent }]}
          onPress={handleSend}
          disabled={!newMessage.trim() || sending}
        >
          <Text style={[styles.sendButtonText, { color: (!newMessage.trim() || sending) ? '#9CA3AF' : '#FFFFFF' }]}>{sendButtonText}</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  header: { backgroundColor: '#FFFFFF', paddingTop: 60, paddingBottom: 16, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  headerTitle: { fontSize: 32, fontWeight: '900', color: '#111827' },
  headerSubtitle: { fontSize: 15, color: '#6B7280', marginTop: 4 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loginContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  loginText: { fontSize: 16, color: '#6B7280', marginBottom: 20, textAlign: 'center' },
  loginButton: { backgroundColor: '#DC2626', paddingVertical: 14, paddingHorizontal: 32, borderRadius: 20 },
  loginButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  messageList: { padding: 16, flexGrow: 1, backgroundColor: '#FFFFFF' },
  messageContainer: {
    maxWidth: '80%',
    marginBottom: 12,
    padding: 16,
    borderRadius: 20
  },
  userMessage: {
    alignSelf: 'flex-end',
    backgroundColor: '#DC2626',
    borderBottomRightRadius: 4,
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  adminMessage: {
    alignSelf: 'flex-start',
    backgroundColor: '#F9FAFB',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  messageText: { fontSize: 15, lineHeight: 22 },
  userMessageText: { color: '#FFFFFF' },
  adminMessageText: { color: '#111827' },
  messageTime: { fontSize: 11, marginTop: 6 },
  userMessageTime: { color: 'rgba(255,255,255,0.7)', textAlign: 'right' },
  adminMessageTime: { color: '#9CA3AF' },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  emptyTitle: { fontSize: 20, fontWeight: '800', color: '#111827', marginBottom: 8 },
  emptyText: { fontSize: 15, color: '#6B7280', textAlign: 'center' },
  inputContainer: {
    padding: 16,
    paddingBottom: Platform.OS === 'ios' ? 24 : 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    alignItems: 'stretch',
  },
  composerProduct: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    borderRadius: 16,
    padding: 12,
    marginBottom: 10,
  },
  composerProductText: { flex: 1, paddingRight: 12 },
  clearProductButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  productPin: {
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
  },
  productPinLabel: { color: '#DC2626', fontSize: 11, fontWeight: '900', textTransform: 'uppercase', marginBottom: 4 },
  productPinTitle: { color: '#111827', fontSize: 14, fontWeight: '800' },
  productPinPrice: { color: '#16A34A', fontSize: 13, fontWeight: '800', marginTop: 4 },
  input: {
    backgroundColor: '#F9FAFB',
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingVertical: 12,
    fontSize: 16,
    maxHeight: 120,
    color: '#111827',
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  sendButton: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 24,
    marginTop: 10,
    justifyContent: 'center',
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  sendButtonDisabled: { backgroundColor: '#E5E7EB', shadowOpacity: 0, elevation: 0 },
  sendButtonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
});
