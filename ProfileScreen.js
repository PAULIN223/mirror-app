import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect } from 'react';
import {
    Alert,
    Dimensions,
    Image,
    Modal,
    Platform,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TouchableOpacity,
    View,
    Linking
} from 'react-native';
import { useAuth } from './app/context/AuthContext';
import { useLanguage } from './app/context/LanguageContext';
import { useTheme } from './app/context/ThemeContext';
import { useUser } from './app/context/UserContext';

const { width } = Dimensions.get('window');

export default function ProfileScreen() {
  const { logout, isAdmin, user: authUser } = useAuth();
  const { user, loadUser } = useUser();
  const { theme, isDarkMode, toggleDarkMode } = useTheme();
  const { language, setLanguage, t: globalT } = useLanguage();
  const t = globalT.profile;
  const commonT = globalT.common;
  const router = useRouter();
  const params = useLocalSearchParams();
  const adminWhatsApp = '6xxxxxxxx';

  // Recharger les données quand l'écran devient actif (focus)
  useFocusEffect(
    useCallback(() => {
      loadUser();
    }, [])
  );

  // Détecter le paramètre "updated" et rafraîchir en temps réel
  useEffect(() => {
    if (params?.updated) {
      loadUser();
    }
  }, [params?.updated]);

  const themeStyles = {
    container: { backgroundColor: theme.background },
    profileHeader: { 
      backgroundColor: theme.card, 
      borderColor: theme.border,
      borderBottomWidth: isDarkMode ? 1 : 0,
      shadowOpacity: isDarkMode ? 0 : 0.16,
      elevation: isDarkMode ? 0 : 8,
    },
    card: { 
      backgroundColor: theme.card, 
      borderColor: theme.border,
      borderWidth: isDarkMode ? 1 : 0,
      shadowOpacity: isDarkMode ? 0 : 0.05,
      elevation: isDarkMode ? 0 : 2,
    },
    sectionTitle: { color: theme.text },
    menuTitle: { color: theme.text },
    menuSubtitle: { color: theme.muted },
    profileName: { color: theme.text },
    profileUsername: { color: theme.muted },
    adminPill: { backgroundColor: theme.accent },
    editBtn: { backgroundColor: theme.soft, borderColor: theme.border },
    editBtnText: { color: theme.text },
    divider: { backgroundColor: theme.border },
    modalContent: { backgroundColor: theme.cardElevated, borderColor: theme.border },
    modalTitle: { color: theme.text },
    label: { color: theme.muted },
    input: { backgroundColor: theme.soft, color: theme.text, borderColor: theme.border },
    modalCancelBtn: { backgroundColor: theme.soft },
    modalCancelBtnText: { color: theme.muted },
    modalSaveBtn: { backgroundColor: theme.accent },
    modalSaveBtnText: { color: '#FFFFFF' },
    langOption: { borderBottomColor: theme.border },
    langOptionSelected: { backgroundColor: theme.soft },
    langOptionText: { color: theme.text }
  };

  // --- ÉTATS LOCAUX (PRÉFÉRENCES & PARAMÈTRES) ---
  const [langModal, setLangModal] = React.useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = React.useState(true);

  // --- ACTIONS & GESTIONNAIRES ---

  // Contacter le support via la page Support
  const handleContactSupport = () => {
    router.push('/messages');
  };

  const handleContactAdminWhatsApp = async () => {
    const cleaned = adminWhatsApp.replace(/[^\d+]/g, '');
    if (!cleaned || cleaned.includes('x')) {
      Alert.alert('WhatsApp', `Contactez l'administrateur au ${adminWhatsApp}.`);
      return;
    }

    const international = cleaned.startsWith('+') ? cleaned.slice(1) : cleaned;
    const message = encodeURIComponent("Bonjour, je souhaite contacter l'administrateur AfriSales.");
    try {
      await Linking.openURL(`https://wa.me/${international}?text=${message}`);
    } catch (error) {
      Alert.alert('WhatsApp', "Impossible d'ouvrir WhatsApp.");
    }
  };


  // Déconnexion
  const handleLogout = () => {
    Alert.alert(
      'Déconnexion',
      'Êtes-vous sûr de vouloir vous déconnecter de votre compte ?',
      [
        { text: commonT.cancel, style: 'cancel' },
        { 
          text: 'Se déconnecter', 
          style: 'destructive', 
          onPress: async () => {
            try {
              await logout();
            } catch (err) {
              Alert.alert(commonT.error, 'Une erreur est survenue lors de la déconnexion.');
            }
          }
        }
      ]
    );
  };

  // Suppression du compte
  const handleDeleteAccount = () => {
    Alert.alert(
      'Suppression du compte',
      '⚠️ Cette action est irréversible et supprimera définitivement toutes vos données. Voulez-vous continuer ?',
      [
        { text: commonT.cancel, style: 'cancel' },
        { text: 'Supprimer définitivement', style: 'destructive', onPress: () => Alert.alert('Suppression', 'Votre compte a été supprimé.') }
      ]
    );
  };

  // Navigation vers la page d'édition
  const handleNavigateToEdit = () => {
    router.push('/profil/edit');
  };

  // --- COMPOSANT SOUS-MENU POUR CHAQUE LIGNE ---
  const MenuItem = ({ icon, title, subtitle, onPress, rightElement, isDestructive }) => {
    return (
      <TouchableOpacity 
        style={styles.menuItem} 
        onPress={onPress} 
        disabled={!onPress}
        activeOpacity={onPress ? 0.7 : 1}
      >
        <View style={styles.menuLeft}>
          <View style={[
            styles.iconWrapper, 
            { backgroundColor: isDestructive ? '#2D1515' : theme.accentSoft }
          ]}>
            <Ionicons 
              name={icon} 
              size={20} 
              color={isDestructive ? '#DC2626' : theme.accent} 
            />
          </View>
          <View style={styles.menuTextContainer}>
            <Text style={[styles.menuTitle, themeStyles.menuTitle, isDestructive && { color: '#DC2626', fontWeight: 'bold' }]}> 
              {title}
            </Text>
            {subtitle ? <Text style={[styles.menuSubtitle, themeStyles.menuSubtitle]}>{subtitle}</Text> : null}
          </View>
        </View>
        {rightElement ? (
          rightElement
        ) : (
          <Ionicons 
            name="chevron-forward-outline" 
            size={18} 
            color={isDestructive ? '#DC2626' : theme.muted} 
          />
        )}
      </TouchableOpacity>
    );
  };

  const Divider = () => <View style={[styles.divider, themeStyles.divider]} />;

  // Données utilisateur à afficher (tirées du context user)
  const displayFullName = user?.fullName || authUser?.displayName || 'Utilisateur AfriSale';
  const displayEmail = user?.email || authUser?.email || 'Email non disponible';
  const displayPhone = user?.phone || authUser?.whatsapp || 'Numero non renseigne';
  const displayProfilePic = user?.profilePic || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=200&auto=format&fit=crop';

  return (
    <SafeAreaView style={[styles.safeArea, themeStyles.container]}>
      <ScrollView style={[styles.container, themeStyles.container]} showsVerticalScrollIndicator={false}>
        
        {/* --- EN-TÊTE PROFIL --- */}
        <View style={[styles.profileHeader, themeStyles.profileHeader]}>
          <View style={styles.avatarContainer}>
            <Image source={{ uri: displayProfilePic }} style={styles.avatar} />
            <TouchableOpacity style={[styles.changePicBtn, { borderColor: theme.card }]} onPress={handleNavigateToEdit}>
              <Ionicons name="camera" size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
          <Text style={[styles.profileName, themeStyles.profileName]}>{displayFullName}</Text>
          <Text style={[styles.profileUsername, themeStyles.profileUsername]}>{displayEmail}</Text>
          {isAdmin ? <Text style={[styles.adminPill, themeStyles.adminPill]}>ADMIN</Text> : null}
        </View>

        {/* --- SECTIONS DE PARAMÈTRES --- */}

        {/* 1. INFORMATIONS PERSONNELLES */}
        <View style={styles.sectionContainer}>
          <Text style={[styles.sectionTitle, themeStyles.sectionTitle]}>{t.personalInfo}</Text>
          <View style={[styles.card, themeStyles.card]}>
            <MenuItem 
              icon="person-outline" 
              title="Nom complet" 
              subtitle={displayFullName} 
              onPress={handleNavigateToEdit} 
            />
            <Divider />
            <MenuItem 
              icon="mail-outline" 
              title="Email" 
              subtitle={displayEmail} 
            />
            <Divider />
            <MenuItem 
              icon="call-outline" 
              title="Numéro de téléphone" 
              subtitle={displayPhone} 
              onPress={handleNavigateToEdit} 
            />
            <TouchableOpacity 
              style={[styles.editBtn, themeStyles.editBtn]} 
              onPress={handleNavigateToEdit}
            >
              <Text style={[styles.editBtnText, themeStyles.editBtnText]}>{t.edit}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 3. PRÉFÉRENCES */}
        <View style={styles.sectionContainer}>
          <Text style={[styles.sectionTitle, themeStyles.sectionTitle]}>{t.preferences}</Text>
          <View style={[styles.card, themeStyles.card]}>
            <MenuItem 
              icon="language-outline" 
              title={t.language} 
              subtitle={language} 
              onPress={() => setLangModal(true)} 
            />
            <Divider />
            <MenuItem 
              icon="notifications-outline" 
              title={t.notifications} 
              rightElement={
                <Switch 
                  value={notificationsEnabled} 
                  onValueChange={setNotificationsEnabled} 
                  trackColor={{ false: theme.border, true: '#10B981' }} 
                  thumbColor={Platform.OS === 'ios' ? undefined : '#FFFFFF'} 
                />
              } 
            />
            <Divider />
            <MenuItem 
              icon="moon-outline" 
              title={t.theme} 
              rightElement={
                <Switch 
                  value={isDarkMode} 
                  onValueChange={toggleDarkMode} 
                  trackColor={{ false: theme.border, true: theme.accent }} 
                  thumbColor={Platform.OS === 'ios' ? undefined : '#FFFFFF'} 
                />
              } 
            />
          </View>
        </View>

        {/* 5. FIDÉLITÉ */}
        <View style={styles.sectionContainer}>
          <Text style={[styles.sectionTitle, themeStyles.sectionTitle]}>{t.loyalty}</Text>
          <View style={[styles.card, themeStyles.card]}> 
            <TouchableOpacity style={styles.loyaltyCard} onPress={() => router.push('/africart')}>
              <View style={styles.loyaltyBadge}>
                <Ionicons name="cart-outline" size={22} color="#FFFFFF" />
              </View>
              <View style={styles.loyaltyTextWrapper}>
                <Text style={[styles.loyaltyTitle, { color: theme.text }]}>AfriCart</Text>
                <Text style={[styles.loyaltySubtitle, { color: theme.muted }]}>{language === 'English' ? 'Your loyalty wallet' : language === 'Español' ? 'Tu cartera de fidelidad' : 'Votre carte de fidélité'}</Text>
              </View>
              <Ionicons name="chevron-forward-outline" size={20} color={theme.muted} />
            </TouchableOpacity>
          </View>
        </View>

        {/* 7. SUPPORT */}
        <View style={styles.sectionContainer}>
          <Text style={[styles.sectionTitle, themeStyles.sectionTitle]}>{t.support}</Text>
          <View style={[styles.card, themeStyles.card]}>
            <MenuItem 
              icon="message-circle-outline" 
              title={t.contactSupport} 
              subtitle={language === 'English' ? 'Open support page' : language === 'Español' ? 'Abrir soporte' : 'Ouvrir le support'}
              onPress={handleContactSupport} 
            />
            <Divider />
            <MenuItem
              icon="logo-whatsapp"
              title={language === 'English' ? 'Contact administrator on WhatsApp' : language === 'Español' ? 'Contactar al administrador por WhatsApp' : "Contacter l'administrateur via WhatsApp"}
              subtitle={adminWhatsApp}
              onPress={handleContactAdminWhatsApp}
            />
          </View>
        </View>

        {/* 8. COMPTE */}
        <View style={styles.sectionContainer}>
          <Text style={[styles.sectionTitle, themeStyles.sectionTitle]}>{t.account}</Text>
          <View style={[styles.card, themeStyles.card]}>
            <MenuItem 
              icon="log-out-outline" 
              title={t.logout} 
              isDestructive 
              onPress={handleLogout} 
            />
            <Divider />
            <MenuItem 
              icon="trash-outline" 
              title={t.deleteAccount} 
              isDestructive 
              onPress={handleDeleteAccount} 
            />
          </View>
        </View>

        {/* Marges de fin */}
        <View style={{ height: 60 }} />

      </ScrollView>

      {/* --- MODAL LANGUE --- */}
      <Modal visible={langModal} transparent animationType="slide">
        <View style={styles.modalBg}>
          <View style={[styles.modalContent, themeStyles.modalContent]}>
            <Text style={[styles.modalTitle, themeStyles.modalTitle]}>{t.chooseLanguage}</Text>
            {['Français', 'English', 'Español'].map((lang) => (
              <TouchableOpacity
                key={lang}
                style={[
                  styles.langOption, 
                  themeStyles.langOption,
                  language === lang && [styles.langOptionSelected, themeStyles.langOptionSelected]
                ]}
                onPress={() => { setLanguage(lang); setLangModal(false); }}
              >
                <Text style={[
                  styles.langOptionText, 
                  themeStyles.langOptionText,
                  language === lang && styles.langOptionTextSelected
                ]}>{lang}</Text>
                {language === lang && <Ionicons name="checkmark-circle" size={20} color="#10B981" />}
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={[styles.modalBtn, styles.modalCancelBtn, themeStyles.modalCancelBtn, { marginTop: 16 }]} onPress={() => setLangModal(false)}>
              <Text style={[styles.modalCancelBtnText, themeStyles.modalCancelBtnText]}>{t.close}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

// --- Styles CSS ---
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  profileHeader: {
    alignItems: 'center',
    paddingTop: 34,
    paddingBottom: 28,
    backgroundColor: '#111827',
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 18,
    elevation: 8,
    marginBottom: 20
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 16
  },
  avatar: {
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 0,
    backgroundColor: '#E5E7EB'
  },
  changePicBtn: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    backgroundColor: '#DC2626',
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2
  },
  profileName: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 4
  },
  profileUsername: {
    fontSize: 14,
    color: '#D1D5DB',
    fontWeight: '500'
  },
  adminPill: {
    marginTop: 12,
    backgroundColor: '#DC2626',
    color: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0,
  },
  sectionContainer: {
    marginHorizontal: 16,
    marginBottom: 20
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#888888',
    marginBottom: 8,
    letterSpacing: 1.5,
    paddingLeft: 4
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    overflow: 'hidden'
  },
  divider: {
    height: 1,
    backgroundColor: '#F3F4F6',
  },
  editBtn: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 12
  },
  editBtnText: {
    fontSize: 14,
    color: '#1A1A1A',
    fontWeight: '700'
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconWrapper: {
    width: 38,
    height: 38,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  menuIcon: {
    marginRight: 14,
  },
  menuTextContainer: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  menuSubtitle: {
    fontSize: 13,
    color: '#888888',
    marginTop: 2,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  addressLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: 10
  },
  addressInfo: {
    flex: 1
  },
  addressLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1A1A1A',
    marginBottom: 4
  },
  addressText: {
    fontSize: 13,
    color: '#888888',
    lineHeight: 18,
    fontWeight: '500'
  },
  addressActions: {
    flexDirection: 'row',
    gap: 8
  },
  addressBtn: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#F3F4F6'
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
  },
  addBtnText: {
    fontSize: 14,
    color: '#10B981',
    fontWeight: '700'
  },
  paymentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14
  },
  paymentLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1
  },
  paymentName: {
    fontSize: 15,
    color: '#1A1A1A',
    fontWeight: '600'
  },
  // --- Modals ---
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end'
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    maxHeight: '85%'
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1A1A1A',
    marginBottom: 20,
    textAlign: 'center'
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: '#888888',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5
  },
  input: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 14,
    fontSize: 15,
    color: '#1A1A1A',
    marginBottom: 16,
    fontWeight: '600'
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 10
  },
  modalBtn: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center'
  },
  modalCancelBtn: {
    backgroundColor: '#F3F4F6'
  },
  modalCancelBtnText: {
    fontSize: 15,
    color: '#4B5563',
    fontWeight: '700'
  },
  modalSaveBtn: {
    backgroundColor: '#1A1A1A'
  },
  modalSaveBtnText: {
    fontSize: 15,
    color: '#FFFFFF',
    fontWeight: '700'
  },
  langOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6'
  },
  langOptionSelected: {
    backgroundColor: '#FFF'
  },
  langOptionText: {
    fontSize: 16,
    color: '#1A1A1A',
    fontWeight: '600'
  },
  langOptionTextSelected: {
    color: '#10B981',
    fontWeight: '700'
  },
  paymentTypeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16
  },
  paymentTypeChip: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center'
  },
  paymentTypeChipActive: {
    backgroundColor: '#1A1A1A'
  },
  paymentTypeChipText: {
    fontSize: 12,
    color: '#4B5563',
    fontWeight: '700'
  },
  paymentTypeChipTextActive: {
    color: '#FFFFFF'
  }
});
