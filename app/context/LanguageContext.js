import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState } from 'react';

const LanguageContext = createContext();

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

const STORAGE_KEY = '@language_preference';
export const supportedLanguages = ['Français', 'English', 'Español'];

const translations = {
  Français: {
    navigation: {
      home: 'Accueil',
      profile: 'Profil',
      orders: 'Commandes',
      favorites: 'Favoris',
      messages: 'Messages'
    },
    profile: {
      personalInfo: 'INFORMATIONS PERSONNELLES',
      accountSecurity: 'SÉCURITÉ DU COMPTE',
      preferences: 'PRÉFÉRENCES',
      activity: 'ACTIVITÉ',
      loyalty: 'FIDÉLITÉ AFRICART',
      support: 'SUPPORT',
      account: 'COMPTE',
      changePassword: 'Changer le mot de passe',
      language: 'Langue',
      notifications: 'Notifications',
      theme: 'Thème (Sombre)',
      orderHistory: 'Historique des commandes',
      favorites: 'Favoris / produits sauvegardés',
      reviews: 'Avis laissés',
      contactSupport: 'Contacter le support',
      logout: 'Se déconnecter',
      deleteAccount: 'Supprimer le compte',
      edit: 'Modifier',
      chooseLanguage: 'Choisir la langue',
      close: 'Fermer',
      fullName: 'Nom complet',
      email: 'Email',
      phone: 'Numéro de téléphone'
    },
    common: {
      cancel: 'Annuler',
      confirm: 'Confirmer',
      save: 'Enregistrer',
      error: 'Erreur',
      success: 'Succès',
      loading: 'Chargement...'
    },
    orders: {
      myOrders: 'Mes Commandes',
      emptyOrders: 'Aucune commande passée',
      discoverProducts: 'Découvrir les produits',
      loginToSeeOrders: 'Connectez-vous pour voir vos commandes',
      connect: 'Se connecter',
      orderNumber: 'Commande',
      otherItems: 'autre(s) article(s)',
      total: 'Total',
      statusConfirme: 'Confirmé',
      statusEnAttente: 'En attente',
      statusLivre: 'Livré',
      statusAnnule: 'Annulé'
    },
    homeScreen: {
      welcome: 'Bienvenue',
      heroSubtitle: 'Nos meilleures offres pour vous',
      supportLabel: 'Support'
    }
  },
  English: {
    navigation: {
      home: 'Home',
      profile: 'Profile',
      orders: 'Orders',
      favorites: 'Favorites',
      messages: 'Messages'
    },
    profile: {
      personalInfo: 'PERSONAL INFO',
      accountSecurity: 'ACCOUNT SECURITY',
      preferences: 'PREFERENCES',
      activity: 'ACTIVITY',
      loyalty: 'AFRI-CART LOYALTY',
      support: 'SUPPORT',
      account: 'ACCOUNT',
      changePassword: 'Change password',
      language: 'Language',
      notifications: 'Notifications',
      theme: 'Dark theme',
      orderHistory: 'Order history',
      favorites: 'Favorites / saved products',
      reviews: 'Reviews',
      contactSupport: 'Contact support',
      logout: 'Log out',
      deleteAccount: 'Delete account',
      edit: 'Edit',
      chooseLanguage: 'Choose language',
      close: 'Close',
      fullName: 'Full name',
      email: 'Email',
      phone: 'Phone number'
    },
    common: {
      cancel: 'Cancel',
      confirm: 'Confirm',
      save: 'Save',
      error: 'Error',
      success: 'Success',
      loading: 'Loading...'
    },
    orders: {
      myOrders: 'My Orders',
      emptyOrders: 'No orders placed',
      discoverProducts: 'Discover products',
      loginToSeeOrders: 'Log in to see your orders',
      connect: 'Log In',
      orderNumber: 'Order',
      otherItems: 'other item(s)',
      total: 'Total',
      statusConfirme: 'Confirmed',
      statusEnAttente: 'Pending',
      statusLivre: 'Delivered',
      statusAnnule: 'Cancelled'
    },
    homeScreen: {
      welcome: 'Welcome',
      heroSubtitle: 'Our top picks for you',
      supportLabel: 'Support'
    }
  },
  Español: {
    navigation: {
      home: 'Inicio',
      profile: 'Perfil',
      orders: 'Pedidos',
      favorites: 'Favoritos',
      messages: 'Mensajes'
    },
    profile: {
      personalInfo: 'INFORMACIÓN PERSONAL',
      accountSecurity: 'SEGURIDAD',
      preferences: 'PREFERENCIAS',
      activity: 'ACTIVIDAD',
      loyalty: 'FIDELIDAD AFRICART',
      support: 'SOPORTE',
      account: 'CUENTA',
      changePassword: 'Cambiar contraseña',
      language: 'Idioma',
      notifications: 'Notificaciones',
      theme: 'Tema oscuro',
      orderHistory: 'Historial',
      favorites: 'Favoritos / guardados',
      reviews: 'Opiniones',
      contactSupport: 'Contactar soporte',
      logout: 'Cerrar sesión',
      deleteAccount: 'Eliminar cuenta',
      edit: 'Editar',
      chooseLanguage: 'Elegir idioma',
      close: 'Cerrar',
      fullName: 'Nombre completo',
      email: 'Correo electrónico',
      phone: 'Número de teléfono'
    },
    common: {
      cancel: 'Cancelar',
      confirm: 'Confirmar',
      save: 'Guardar',
      error: 'Error',
      success: 'Éxito',
      loading: 'Cargando...'
    },
    orders: {
      myOrders: 'Mis Pedidos',
      emptyOrders: 'No hay pedidos realizados',
      discoverProducts: 'Descubrir productos',
      loginToSeeOrders: 'Inicia sesión para ver tus pedidos',
      connect: 'Iniciar sesión',
      orderNumber: 'Pedido',
      otherItems: 'otro(s) artículo(s)',
      total: 'Total',
      statusConfirme: 'Confirmado',
      statusEnAttente: 'En espera',
      statusLivre: 'Entregado',
      statusAnnule: 'Cancelado'
    },
    homeScreen: {
      welcome: 'Bienvenido',
      heroSubtitle: 'Nuestras mejores ofertas para ti',
      supportLabel: 'Soporte'
    }
  }
};

export const LanguageProvider = ({ children }) => {
  const [language, setLanguageState] = useState('Français');

  useEffect(() => {
    const loadLanguage = async () => {
      try {
        const storedLanguage = await AsyncStorage.getItem(STORAGE_KEY);
        if (storedLanguage && supportedLanguages.includes(storedLanguage)) {
          setLanguageState(storedLanguage);
        }
      } catch (error) {
        console.error('Erreur chargement de la langue:', error);
      }
    };
    loadLanguage();
  }, []);

  const setLanguage = async (nextLanguage) => {
    if (!supportedLanguages.includes(nextLanguage)) {
      return;
    }
    try {
      setLanguageState(nextLanguage);
      await AsyncStorage.setItem(STORAGE_KEY, nextLanguage);
    } catch (error) {
      console.error('Erreur sauvegarde de la langue:', error);
    }
  };

  const t = translations[language] || translations.Français;

  return (
    <LanguageContext.Provider value={{ language, setLanguage, supportedLanguages, t }}>
      {children}
    </LanguageContext.Provider>
  );
};
