import { Redirect, Tabs, usePathname } from 'expo-router';
import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { db } from '../../firebaseConfig';
import { useAuth } from '../context/AuthContext';
import { useMessages } from '../context/MessageContext';
import { useTheme } from '../context/ThemeContext';

function TabBarIcon({ icon, badge }) {
  return (
    <View style={styles.iconContainer}>
      <Text style={styles.icon}>{icon}</Text>
      {badge > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge > 99 ? '99+' : badge}</Text>
        </View>
      )}
    </View>
  );
}

export default function AdminLayout() {
  const { isAdmin, user } = useAuth();
  const { adminTotalUnread, markAllAdminMessagesAsRead } = useMessages();
  const { theme } = useTheme();
  const pathname = usePathname();

  const [ordersBadge, setOrdersBadge] = useState(0);
  const [usersBadge, setUsersBadge] = useState(0);
  const [messagesBadge, setMessagesBadge] = useState(0);

  const initialOrdersCount = useRef(-1);
  const initialUsersCount = useRef(-1);
  const initialMessagesCount = useRef(-1);

  useEffect(() => {
    if (!isAdmin || !user) return;

    // Listen to orders
    const qOrders = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
    const unsubOrders = onSnapshot(qOrders, (snap) => {
      const count = snap.docs.length;
      if (initialOrdersCount.current === -1) {
        initialOrdersCount.current = count;
      } else if (count > initialOrdersCount.current) {
        setOrdersBadge(prev => prev + (count - initialOrdersCount.current));
        initialOrdersCount.current = count;
      } else {
        initialOrdersCount.current = count;
      }
    });

    // Listen to users
    const qUsers = query(collection(db, 'users'), orderBy('createdAt', 'desc'));
    const unsubUsers = onSnapshot(qUsers, (snap) => {
      const count = snap.docs.length;
      if (initialUsersCount.current === -1) {
        initialUsersCount.current = count;
      } else if (count > initialUsersCount.current) {
        setUsersBadge(prev => prev + (count - initialUsersCount.current));
        initialUsersCount.current = count;
      } else {
        initialUsersCount.current = count;
      }
    });

    // Listen to unread admin messages and keep a +1-style badge update
    const qMessages = query(
      collection(db, 'messages'),
      where('senderId', '!=', 'admin'),
      where('read', '==', false)
    );
    const unsubMessages = onSnapshot(qMessages, (snap) => {
      const count = snap.docs.length;
      if (initialMessagesCount.current === -1) {
        initialMessagesCount.current = count;
      } else if (count > initialMessagesCount.current) {
        setMessagesBadge(prev => prev + (count - initialMessagesCount.current));
        initialMessagesCount.current = count;
      } else {
        initialMessagesCount.current = count;
      }
    });

    return () => {
      unsubOrders();
      unsubUsers();
      unsubMessages();
    };
  }, [isAdmin, user]);

  useEffect(() => {
    if (pathname.endsWith('/commandes')) setOrdersBadge(0);
    if (pathname.endsWith('/messages')) {
      markAllAdminMessagesAsRead();
      setMessagesBadge(0);
    }
    if (pathname.endsWith('/utilisateurs') || pathname.endsWith('/parrain')) setUsersBadge(0);
  }, [pathname, markAllAdminMessagesAsRead]);

  // Si pas admin ou pas connecté, rediriger vers les onglets normaux
  if (!isAdmin || !user) {
    return <Redirect href="/(tabs)" />;
  }

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: theme.muted,
        tabBarStyle: {
          backgroundColor: theme.card,
          borderTopWidth: 1,
          borderTopColor: theme.border,
          paddingTop: 8,
          paddingBottom: 8,
          height: 60,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
        headerShown: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color }) => <TabBarIcon icon="🏠" />,
        }}
      />
      <Tabs.Screen
        name="commandes"
        options={{
          title: 'Commandes',
          tabBarIcon: ({ color }) => <TabBarIcon icon="📦" badge={ordersBadge} />,
        }}
      />
      <Tabs.Screen
        name="messages"
        options={{
          title: 'Messages',
          tabBarIcon: ({ color }) => <TabBarIcon icon="💬" badge={messagesBadge || adminTotalUnread} />,
        }}
      />
      <Tabs.Screen
        name="utilisateurs"
        options={{
          title: 'Users',
          tabBarIcon: ({ color }) => <TabBarIcon icon="👥" badge={usersBadge} />,
        }}
      />
      <Tabs.Screen
        name="parrain"
        options={{
          title: 'Parrainage',
          tabBarIcon: ({ color }) => <TabBarIcon icon="🎁" />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconContainer: {
    position: 'relative',
  },
  icon: {
    fontSize: 22,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -8,
    backgroundColor: '#DC2626',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
});
