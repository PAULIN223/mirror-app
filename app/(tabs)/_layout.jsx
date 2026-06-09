import { Redirect, Tabs } from 'expo-router';
import { Heart, Home, MessageCircle, Search, ShoppingCart, User } from 'lucide-react-native';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useMessages } from '../context/MessageContext';
import { useTheme } from '../context/ThemeContext';

const TabIcon = ({ IconComponent, label, focused, badge }) => {
  return (
    <View style={styles.tabIconContainer}>
      <IconComponent 
        color={focused ? '#DC2626' : '#9CA3AF'} 
        size={24} 
        strokeWidth={focused ? 2.5 : 2} 
        style={focused ? styles.iconFocused : null}
      />
      <Text style={[styles.tabLabel, focused && styles.tabLabelFocused]}>{label}</Text>
      {badge > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge}</Text>
        </View>
      )}
    </View>
  );
};

export default function TabLayout() {
  const { cart } = useCart();
  const { unreadCount } = useMessages();
  const { theme } = useTheme();
  const { isAdmin } = useAuth();
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Si admin, rediriger vers le dashboard admin
  if (isAdmin) {
    return <Redirect href="/(admin)" />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: [{
          backgroundColor: theme.card,
          borderTopColor: theme.border
        }, styles.tabBar],
        tabBarShowLabel: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Accueil',
          tabBarIcon: ({ focused }) => (
            <TabIcon IconComponent={Home} label="Accueil" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="produits"
        options={{
          title: 'Explorer',
          tabBarIcon: ({ focused }) => (
            <TabIcon IconComponent={Search} label="Explorer" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="panier"
        options={{
          title: 'Panier',
          tabBarIcon: ({ focused }) => (
            <TabIcon IconComponent={ShoppingCart} label="Panier" focused={focused} badge={cartCount} />
          ),
        }}
      />
      <Tabs.Screen
        name="favoris"
        options={{
          title: 'Favoris',
          tabBarIcon: ({ focused }) => (
            <TabIcon IconComponent={Heart} label="Favoris" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="messages"
        options={{
          title: 'Support',
          tabBarIcon: ({ focused }) => (
            <TabIcon IconComponent={MessageCircle} label="Support" focused={focused} badge={unreadCount} />
          ),
        }}
      />
      <Tabs.Screen
        name="profil"
        options={{
          title: 'Profil',
          tabBarIcon: ({ focused }) => (
            <TabIcon IconComponent={User} label="Profil" focused={focused} />
          ),
        }}
      />
      
      {/* Hidden Tabs - Accessible from Profile or dynamically but not in bottom bar */}
      <Tabs.Screen name="africart" options={{ href: null }} />
      <Tabs.Screen name="archives" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    height: Platform.OS === 'ios' ? 85 : 70,
    paddingBottom: Platform.OS === 'ios' ? 25 : 8,
    paddingTop: 8,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
  },
  tabIconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 60,
  },
  iconFocused: {
    transform: [{ scale: 1.1 }],
  },
  tabLabel: {
    fontSize: 10,
    color: '#9CA3AF',
    marginTop: 4,
    fontWeight: '500',
  },
  tabLabelFocused: {
    color: '#DC2626',
    fontWeight: '800',
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: 4,
    backgroundColor: '#DC2626',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
  },
});
