import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import ProfileScreen from '../../ProfileScreen';

export default function ProfilScreen() {
  const { user, login, register, logout, isAdmin, sendVerificationCode, verifyCode, resendVerificationCode } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nom, setNom] = useState('');
  const [prenom, setPrenom] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [referralCodeInput, setReferralCodeInput] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [isVerifyingCode, setIsVerifyingCode] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [verificationEmail, setVerificationEmail] = useState('');
  const [enteredCode, setEnteredCode] = useState('');
  const [resendTimer, setResendTimer] = useState(0);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Erreur', 'Veuillez remplir tous les champs.');
      return;
    }

    setLoading(true);
    try {
      const result = await login(email.trim(), password);
      setLoading(false);

      if (!result.success) {
        Alert.alert('Erreur de connexion', result.error);
      }
    } catch (err) {
      setLoading(false);
      Alert.alert('Erreur de connexion', 'Une erreur est survenue lors de la tentative de connexion.');
    }
  };

  const handleRegister = async () => {
    if (!email.trim() || !password.trim() || !nom.trim() || !prenom.trim() || !whatsapp.trim()) {
      Alert.alert('Erreur', 'Veuillez remplir tous les champs obligatoires (*).');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Erreur', 'Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }

    setLoading(true);

    try {
      // Envoyer le code de vérification par email
      const result = await sendVerificationCode(email.trim());

      setLoading(false);

      if (!result.success) {
        Alert.alert('Erreur', result.error);
        return;
      }

      setVerificationEmail(email.trim());
      setIsVerifyingCode(true);

      // Démarrer le timer pour pouvoir renvoyer le code
      setResendTimer(60);
    } catch (err) {
      setLoading(false);
      Alert.alert('Erreur de connexion', 'Impossible d\'envoyer le code de vérification. Veuillez vérifier votre connexion.');
    }
  };

  const finalizeRegistration = async () => {
    if (!enteredCode.trim()) {
      Alert.alert('Erreur', 'Veuillez entrer le code à 6 chiffres.');
      return;
    }

    setLoading(true);

    try {
      // Vérifier le code
      const verifyResult = await verifyCode(verificationEmail, enteredCode.trim());

      if (!verifyResult.success) {
        setLoading(false);
        Alert.alert('Erreur', verifyResult.error);
        return;
      }

      // Si le code est correct, créer le compte utilisateur
      const result = await register(verificationEmail, password, nom.trim(), prenom.trim(), whatsapp.trim(), referralCodeInput.trim());
      setLoading(false);

      if (!result.success) {
        Alert.alert("Erreur d'inscription", result.error);
      } else {
        setIsVerifyingCode(false);
        setVerificationEmail('');
        setEnteredCode('');

        Alert.alert('Succès', 'Votre compte a été créé avec succès !');
      }
    } catch (err) {
      setLoading(false);
      Alert.alert('Erreur réseau', 'Une erreur est survenue lors de la création de votre compte.');
    }
  };

  const handleResendCode = async () => {
    if (resendTimer > 0) return;

    setLoading(true);
    const result = await resendVerificationCode(verificationEmail);
    setLoading(false);

    if (!result.success) {
      Alert.alert('Erreur', result.error);
      return;
    }

    setResendTimer(60);
    const timerInterval = setInterval(() => {
      setResendTimer((prev) => {
        if (prev <= 1) {
          clearInterval(timerInterval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    Alert.alert(
      'Code envoyé',
      'Un nouveau code de vérification a été envoyé à votre adresse email.',
      [{ text: 'OK' }]
    );
  };

  const handleLogout = async () => {
    Alert.alert(
      'Déconnexion',
      'Êtes-vous sûr de vouloir vous déconnecter ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Déconnecter',
          style: 'destructive',
          onPress: async () => {
            await logout();
          }
        }
      ]
    );
  };

  if (user) {
    return <ProfileScreen />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          {isVerifyingCode ? 'Vérification' : (isRegistering ? 'Inscription' : 'Connexion')}
        </Text>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.formContainer}>
        <View style={styles.formCard}>
          {isVerifyingCode ? (
            <View>
              <Text style={{ marginBottom: 8, fontSize: 16, color: '#374151', textAlign: 'center', lineHeight: 22 }}>
                Un code à 6 chiffres a été envoyé à l&apos;adresse {verificationEmail || email}.
              </Text>
              <Text style={{ marginBottom: 16, fontSize: 14, color: '#DC2626', textAlign: 'center', fontWeight: '600' }}>
                Veuillez entrer le code à 6 chiffres
              </Text>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Code de vérification</Text>
                <TextInput
                  style={[styles.input, { fontSize: 24, textAlign: 'center', letterSpacing: 8, fontFamily: 'monospace' }]}
                  placeholder="000000"
                  placeholderTextColor="#9CA3AF"
                  value={enteredCode}
                  onChangeText={setEnteredCode}
                  keyboardType="number-pad"
                  maxLength={6}
                />
              </View>

              <TouchableOpacity
                style={[styles.submitButton, loading && styles.submitButtonDisabled]}
                onPress={finalizeRegistration}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.submitButtonText}>Confirmer et s&apos;inscrire</Text>
                )}
              </TouchableOpacity>

              <View style={styles.resendContainer}>
                <Text style={styles.resendText}>
                  Vous n&apos;avez pas reçu le code ?
                </Text>
                <TouchableOpacity
                  onPress={handleResendCode}
                  disabled={resendTimer > 0 || loading}
                >
                  <Text style={[styles.resendButtonText, (resendTimer > 0 || loading) && styles.resendButtonDisabled]}>
                    {resendTimer > 0 ? `Renvoyer dans ${resendTimer}s` : 'Renvoyer le code'}
                  </Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.switchButton}
                onPress={() => {
                  setIsVerifyingCode(false);
                  setEnteredCode('');
                }}
                disabled={loading}
              >
                <Text style={styles.switchButtonText}>Retour à l&apos;inscription</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View>
              {isRegistering && (
                <>
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Nom *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Votre nom"
                      placeholderTextColor="#9CA3AF"
                      value={nom}
                      onChangeText={setNom}
                      autoCapitalize="words"
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Prénom *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Votre prénom"
                      placeholderTextColor="#9CA3AF"
                      value={prenom}
                      onChangeText={setPrenom}
                      autoCapitalize="words"
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Numéro WhatsApp *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Ex: +237677060630"
                      placeholderTextColor="#9CA3AF"
                      value={whatsapp}
                      onChangeText={setWhatsapp}
                      keyboardType="phone-pad"
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Code de parrainage (optionnel)</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Entrez un code de parrainage"
                      placeholderTextColor="#9CA3AF"
                      value={referralCodeInput}
                      onChangeText={setReferralCodeInput}
                      autoCapitalize="characters"
                      maxLength={8}
                    />
                  </View>
                </>
              )}

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Email</Text>
                <TextInput
                  style={styles.input}
                  placeholder="votre@email.com"
                  placeholderTextColor="#9CA3AF"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Mot de passe</Text>
                <View style={styles.passwordContainer}>
                  <TextInput
                    style={styles.passwordInput}
                    placeholder="••••••••"
                    placeholderTextColor="#9CA3AF"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                  />
                  <TouchableOpacity
                    style={styles.eyeIcon}
                    onPress={() => setShowPassword(!showPassword)}
                  >
                    <Text style={{ fontSize: 18 }}>{showPassword ? '🙈' : '👁️'}</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <TouchableOpacity
                style={[styles.submitButton, loading && styles.submitButtonDisabled]}
                onPress={isRegistering ? handleRegister : handleLogin}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.submitButtonText}>
                    {isRegistering ? 'Envoyer le code' : 'Se connecter'}
                  </Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.switchButton}
                onPress={() => {
                  setIsRegistering(!isRegistering);
                  setIsVerifyingCode(false);
                }}
              >
                {isRegistering && (
                  <Text style={styles.switchButtonText}>
                    Déjà un compte ? Se connecter
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  header: {
    backgroundColor: '#DC2626',
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
  },
  formContainer: {
    padding: 16,
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#1F2937',
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#1F2937',
  },
  eyeIcon: {
    padding: 16,
  },
  submitButton: {
    backgroundColor: '#DC2626',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  switchButton: {
    alignItems: 'center',
    marginTop: 20,
    padding: 8,
  },
  switchButtonText: {
    color: '#DC2626',
    fontSize: 14,
    fontWeight: '600',
  },
  profileCard: {
    backgroundColor: '#FFFFFF',
    margin: 16,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#DC2626',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: '#6B7280',
  },
  adminBadge: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginTop: 12,
  },
  adminBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  menuSection: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  menuIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  menuText: {
    flex: 1,
    fontSize: 16,
    color: '#1F2937',
  },
  menuTextContainer: {
    flex: 1,
  },
  referralCodeText: {
    fontSize: 14,
    color: '#DC2626',
    fontWeight: 'bold',
    marginTop: 4,
    fontFamily: 'monospace',
  },
  referralCountText: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  menuArrow: {
    fontSize: 20,
    color: '#9CA3AF',
  },
  logoutButton: {
    backgroundColor: '#FFFFFF',
    margin: 16,
    marginTop: 8,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#DC2626',
  },
  logoutButtonText: {
    color: '#DC2626',
    fontSize: 16,
    fontWeight: '600',
  },
  codeDetailsButton: {
    backgroundColor: '#DC2626',
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  codeDetailsButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  resendContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
    gap: 8,
  },
  resendText: {
    fontSize: 14,
    color: '#6B7280',
  },
  resendButtonText: {
    fontSize: 14,
    color: '#DC2626',
    fontWeight: '600',
  },
  resendButtonDisabled: {
    color: '#9CA3AF',
  },
});
