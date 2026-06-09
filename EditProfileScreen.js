import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { updateProfile } from 'firebase/auth';
import { doc, updateDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
    Alert,
    Linking,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { useAuth } from './app/context/AuthContext';
import { useUser } from './app/context/UserContext';
import { auth, db } from './firebaseConfig';

export default function EditProfileScreen() {
  const { user, updateUser } = useUser();
  const { user: authUser } = useAuth();
  const router = useRouter();

  // --- ÉTATS LOCAUX ---
  const [fullName, setFullName] = useState(user?.fullName || authUser?.displayName || '');
  const [email] = useState(user?.email || authUser?.email || '');
  const [phone, setPhone] = useState(user?.phone || authUser?.whatsapp || '');
  const [profilePic, setProfilePic] = useState(user?.profilePic || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=200&auto=format&fit=crop');

  useEffect(() => {
    setFullName(user?.fullName || authUser?.displayName || '');
    setPhone(user?.phone || authUser?.whatsapp || '');
    setProfilePic(user?.profilePic || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=200&auto=format&fit=crop');
  }, [user, authUser]);

  // Modifier la photo de profil
  const handleEditProfilePic = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      const status = permissionResult.status;

      if (status === 'denied') {
        Alert.alert(
          'Autorisation requise',
          "L’accès à la galerie est nécessaire pour sélectionner une photo.",
          [
            { text: 'Annuler', style: 'cancel' },
            { text: "Ouvrir les paramètres", onPress: () => Linking.openSettings() }
          ]
        );
        return;
      }

      // 'limited' (iOS) est accepté — l'utilisateur peut choisir parmi les éléments autorisés
      if (status !== 'granted' && status !== 'limited') {
        Alert.alert('Autorisation requise', "Impossible d'accéder à la galerie.");
        return;
      }

      let result;
      try {
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.7
        });
      } catch (err) {
        console.error('Erreur launchImageLibraryAsync:', err);
        Alert.alert('Erreur', "Impossible d'ouvrir la galerie. Vérifiez les permissions et réessayez.");
        return;
      }

      // L'utilisateur a annulé la sélection
      if (result.canceled) {
        return;
      }

      if (result.assets && result.assets.length > 0) {
        setProfilePic(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Erreur sélection image:', error);
      Alert.alert('Erreur', 'Impossible de sélectionner la photo. Veuillez réessayer.');
    }
  };

  // Enregistrer les modifications
  const handleSave = async () => {
    if (!fullName.trim() || !phone.trim()) {
      Alert.alert('Erreur', 'Veuillez renseigner votre nom complet et votre numero de telephone.');
      return;
    }

    const nextProfile = {
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      profilePic
    };

    try {
      if (auth.currentUser) {
        await updateProfile(auth.currentUser, { displayName: nextProfile.fullName, photoURL: profilePic });
      }
      if (authUser?.uid) {
        await updateDoc(doc(db, 'users', authUser.uid), {
          displayName: nextProfile.fullName,
          phone: nextProfile.phone,
          whatsapp: nextProfile.phone,
          profilePic: nextProfile.profilePic,
        });
      }
    } catch (error) {
      console.error('Erreur mise a jour distante:', error);
    }

    const result = await updateUser(nextProfile);

    if (result.success) {
      Alert.alert('Succès', 'Votre profil a été mis à jour avec succès.', [
        {
          text: 'OK',
          onPress: () => {
            // Naviguer vers l'écran profil avec le paramètre { updated: 'true' }
            router.push({
              pathname: '/profil',
              params: { updated: 'true' }
            });
          }
        }
      ]);
    } else {
      Alert.alert('Erreur', 'Impossible de sauvegarder les modifications.');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#1A1A1A" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Modifier le profil</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        
        {/* Édition Photo de Profil */}
        <View style={styles.avatarSection}>
          <View style={styles.avatarContainer}>
            <Image source={{ uri: profilePic }} style={styles.avatar} cachePolicy="memory-disk" contentFit="cover" transition={200} />
            <TouchableOpacity style={styles.changePicBtn} onPress={handleEditProfilePic}>
              <Ionicons name="camera" size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
          <Text style={styles.avatarText}>Modifier la photo</Text>
        </View>

        {/* Formulaire */}
        <View style={styles.formContainer}>
          <Text style={styles.label}>Nom complet</Text>
          <TextInput
            style={styles.input}
            value={fullName}
            onChangeText={setFullName}
            placeholder="Ex: Jean Dupont"
            placeholderTextColor="#888888"
          />

          <Text style={styles.label}>Adresse email</Text>
          <TextInput
            style={[styles.input, styles.inputReadonly]}
            value={email}
            placeholder="Ex: jean.dupont@example.com"
            placeholderTextColor="#888888"
            keyboardType="email-address"
            autoCapitalize="none"
            editable={false}
          />

          <Text style={styles.label}>Numéro de téléphone</Text>
          <TextInput
            style={styles.input}
            value={phone}
            onChangeText={setPhone}
            placeholder="Ex: +237 677 06 06 30"
            placeholderTextColor="#888888"
            keyboardType="phone-pad"
          />
        </View>

        {/* Bouton de sauvegarde */}
        <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
          <Text style={styles.saveBtnText}>Enregistrer les modifications</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// --- Styles CSS ---
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1A1A1A',
  },
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  avatarSection: {
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 24,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 10,
  },
  avatar: {
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 0,
    backgroundColor: '#E5E7EB',
  },
  changePicBtn: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    backgroundColor: '#10B981',
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
  },
  avatarText: {
    fontSize: 14,
    color: '#888888',
    fontWeight: '600',
  },
  formContainer: {
    paddingHorizontal: 20,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: '#888888',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 14,
    fontSize: 15,
    color: '#1A1A1A',
    marginBottom: 20,
    fontWeight: '600',
  },
  inputReadonly: {
    backgroundColor: '#F3F4F6',
    color: '#6B7280',
  },
  saveBtn: {
    backgroundColor: '#1A1A1A',
    marginHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
  },
  saveBtnText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '800',
  },
});
