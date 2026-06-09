import * as dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config();

export default {
  expo: {
    name: 'Africsales',
    slug: 'africsales-app',
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/icon.png',
    userInterfaceStyle: 'automatic',
    newArchEnabled: true,
    splash: {
      image: './assets/splash-icon.png',
      resizeMode: 'contain',
      backgroundColor: '#ffffff',
    },
    assetBundlePatterns: ['**/*'],
    ios: {
      supportsTabletMode: true,
    },
    android: {
      adaptiveIcon: {
        foregroundImage: './assets/adaptive-icon.png',
        backgroundColor: '#ffffff',
      },
    },
    web: {
      favicon: './assets/favicon.png',
    },
    plugins: ['expo-router', 'expo-notifications'],
    extra: {
      // Environment variables accessible via Constants.expoConfig.extra
      // Firebase / Expo project identifier (used by expo-notifications)
      projectId: process.env.EXPO_PROJECT_ID || process.env.FIREBASE_PROJECT_ID || 'mirror-app-ef781',
      resendApiKey: process.env.RESEND_API_KEY || '',
      adminEmail: process.env.ADMIN_EMAIL || 'afrisale@admin.com',
      appName: process.env.APP_NAME || 'AfriSales',
    },
    scheme: 'africsales',
  },
};
