import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  query,
  updateDoc,
  where,
  writeBatch
} from 'firebase/firestore';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { db } from '../../firebaseConfig';
import { useAuth } from './AuthContext';

const MessageContext = createContext({});

export const useMessages = () => useContext(MessageContext);

export const MessageProvider = ({ children }) => {
  const { user, isAdmin } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [adminUnreadCount, setAdminUnreadCount] = useState(0);
  const [adminTotalUnread, setAdminTotalUnread] = useState(0);
  const [adminUnreadByChat, setAdminUnreadByChat] = useState({});

  // Compteur pour le client : messages de l'admin non lus
  useEffect(() => {
    if (!user?.uid || isAdmin) {
      setUnreadCount(0);
      return;
    }

    // Ecoute les messages non lus envoyes par l'admin (où senderId est 'admin')
    const q = query(
      collection(db, 'messages'),
      where('receiverId', '==', user.uid),
      where('senderId', '==', 'admin'),
      where('read', '==', false)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setUnreadCount(snapshot.docs.length);
    });

    return unsubscribe;
  }, [user, isAdmin]);

  // Pour l'admin : compteur total de messages non lus (de tous les clients)
  useEffect(() => {
    if (!isAdmin) {
      setAdminTotalUnread(0);
      return;
    }

    const q = query(
      collection(db, 'messages'),
      where('senderId', '!=', 'admin'),
      where('read', '==', false)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setAdminTotalUnread(snapshot.docs.length);
    });

    return unsubscribe;
  }, [isAdmin]);

  // Pour l'admin : compteur par conversation
  useEffect(() => {
    if (!isAdmin) {
      setAdminUnreadByChat({});
      return;
    }

    const q = query(
      collection(db, 'messages'),
      where('senderId', '!=', 'admin'),
      where('read', '==', false)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      // Compter par chatId
      const counts = {};
      snapshot.docs.forEach(doc => {
        const data = doc.data();
        const chatId = data.chatId;
        counts[chatId] = (counts[chatId] || 0) + 1;
      });
      setAdminUnreadByChat(counts);
    });

    return unsubscribe;
  }, [isAdmin]);

  // Marquer comme lu
  const markAsRead = useCallback(async (chatId) => {
    try {
      const q = query(
        collection(db, 'messages'),
        where('chatId', '==', chatId),
        where('read', '==', false),
        where('senderId', isAdmin ? '!=' : '==', 'admin')
      );

      const snapshot = await getDocs(q);

      if (!snapshot.empty) {
        const batch = writeBatch(db);
        snapshot.docs.forEach((messageDoc) => {
          const docRef = doc(db, 'messages', messageDoc.id);
          batch.update(docRef, { read: true });
        });
        await batch.commit();
      }

      if (isAdmin && chatId) {
        setAdminUnreadByChat((current) => {
          const next = { ...current };
          delete next[chatId];
          return next;
        });
        setAdminTotalUnread((current) => Math.max(0, current - snapshot.docs.length));
      } else {
        setUnreadCount(0);
      }
    } catch (error) {
      console.error('Erreur lors du marquage comme lu:', error);
    }
  }, [isAdmin]);

  // Marquer un message spécifique comme lu
  const markMessageAsRead = async (messageId) => {
    try {
      const docRef = doc(db, 'messages', messageId);
      await updateDoc(docRef, { read: true });
    } catch (error) {
      console.error('Erreur lors du marquage du message comme lu:', error);
    }
  };

  const markMessagesAsRead = async () => {
    if (!user?.uid) return;
    try {
      const q = query(
        collection(db, 'messages'),
        where('receiverId', '==', user.uid),
        where('senderId', '==', 'admin'),
        where('read', '==', false)
      );

      const snap = await getDocs(q);
      const updates = snap.docs.map(d =>
        updateDoc(doc(db, 'messages', d.id), { read: true })
      );
      await Promise.all(updates);
      setUnreadCount(0);
    } catch (error) {
      console.error('Erreur markAsRead:', error);
    }
  };

  const markAllAdminMessagesAsRead = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const q = query(
        collection(db, 'messages'),
        where('senderId', '!=', 'admin'),
        where('read', '==', false)
      );

      const snap = await getDocs(q);
      if (!snap.empty) {
        const batch = writeBatch(db);
        snap.docs.forEach((messageDoc) => {
          batch.update(doc(db, 'messages', messageDoc.id), { read: true });
        });
        await batch.commit();
      }
      setAdminUnreadByChat({});
      setAdminTotalUnread(0);
    } catch (error) {
      console.error('Erreur markAllAdminMessagesAsRead:', error);
    }
  }, [isAdmin]);

  return (
    <MessageContext.Provider value={{
      unreadCount,
      adminUnreadCount,
      adminTotalUnread,
      adminUnreadByChat,
      markAsRead,
      markMessageAsRead,
      markMessagesAsRead,
      markAllAdminMessagesAsRead
    }}>
      {children}
    </MessageContext.Provider>
  );
};
