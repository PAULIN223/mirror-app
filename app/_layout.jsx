import { Stack, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, AppState, View } from 'react-native';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { FavoritesProvider } from './context/FavoritesContext';
import { LanguageProvider } from './context/LanguageContext';
import { MessageProvider } from './context/MessageContext';
import { ThemeProvider } from './context/ThemeContext';
import { UserProvider } from './context/UserContext';
import { refetchIfNeeded } from './services/csvService';
import { registerForPushNotificationsAsync } from './services/pushNotificationService';

import Constants from 'expo-constants';

function RootLayoutNav() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const config = Constants.expoConfig?.extra || {};
  const adminEmail = config.adminEmail || 'afrisale@admin.com';

  useEffect(() => {
    if (!loading) {
      if (user) {
        if (user.role === 'admin' || user.email === adminEmail) {
          router.replace('/(admin)');
        } else {
          router.replace('/(tabs)');
        }
      } else {
        router.replace('/(tabs)/profil');
      }
    }
  }, [user, loading]);

  useEffect(() => {
    if (user?.uid) {
      registerForPushNotificationsAsync(user).catch((error) => {
        console.error('Erreur notifications push:', error);
      });
    }
  }, [user]);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F5F5F5' }}>
        <ActivityIndicator size="large" color="#DC2626" />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="(admin)" options={{ headerShown: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        refetchIfNeeded();
      }
    });
    return () => subscription.remove();
  }, []);

  return (
    <AuthProvider>
      <ThemeProvider>
        <LanguageProvider>
          <UserProvider>
            <FavoritesProvider>
              <CartProvider>
                <MessageProvider>
                  <RootLayoutNav />
                </MessageProvider>
              </CartProvider>
            </FavoritesProvider>
          </UserProvider>
        </LanguageProvider>
      </ThemeProvider>
    </AuthProvider>
  );
}
