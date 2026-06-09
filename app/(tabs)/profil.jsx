import { useRouter } from 'expo-router';
import { BarChart, Box, ChevronRight, Eye, EyeOff, LogOut, MapPin, MessageCircle, Settings, Users } from 'lucide-react-native';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import ProfileScreen from '../../ProfileScreen';

export default function ProfilTab() {
  const { user, login, register, logout, isAdmin, sendVerificationCode, verifyCode, resendVerificationCode } = useAuth();
  const router = useRouter();

  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nom, setNom] = useState('');
  const [prenom, setPrenom] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // States pour la vérification par code
  const [isVerifyingCode, setIsVerifyingCode] = useState(false);
  const [verificationEmail, setVerificationEmail] = useState('');
  const [enteredCode, setEnteredCode] = useState('');
  const [resendTimer, setResendTimer] = useState(0);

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
      Alert.alert('Erreur de connexion', 'Impossible d\'envoyer le code. Veuillez vérifier votre connexion internet.');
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
      const result = await register(verificationEmail, password, nom.trim(), prenom.trim(), whatsapp.trim(), referralCode.trim());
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
      Alert.alert('Erreur d\'inscription', 'Une erreur réseau est survenue lors de la création de votre compte.');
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

  const handleAuth = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Erreur', 'Veuillez remplir tous les champs.');
      return;
    }

    setLoading(true);
    try {
      if (isLogin) {
        const result = await login(email, password);
        if (!result.success) {
          Alert.alert('Erreur', result.error);
        }
      } else {
        // Pour l'inscription, on utilise handleRegister qui envoie le code de vérification
        await handleRegister();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    Alert.alert(
      'Déconnexion',
      'Voulez-vous vraiment vous déconnecter ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Déconnexion', style: 'destructive', onPress: async () => {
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
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          {isVerifyingCode ? 'Vérification' : (isLogin ? 'Connexion' : 'Inscription')}
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.authContent}>
        {isVerifyingCode ? (
          // Code de vérification
          <View>
            <Text style={styles.verificationTitle}>
              Vérification de votre email
            </Text>
            <Text style={styles.verificationSubtitle}>
              Un code à 6 chiffres a été envoyé à l&apos;adresse {verificationEmail || email}.
            </Text>
            <Text style={styles.verificationWarning}>
              Veuillez entrer le code à 6 chiffres
            </Text>

            <TextInput
              style={[styles.input, styles.codeInput]}
              placeholder="000000"
              placeholderTextColor="#9CA3AF"
              value={enteredCode}
              onChangeText={setEnteredCode}
              keyboardType="number-pad"
              maxLength={6}
            />

            <TouchableOpacity
              style={[styles.authButton, loading && styles.authButtonDisabled]}
              onPress={finalizeRegistration}
              disabled={loading}
            >
              <Text style={styles.authButtonText}>
                {loading ? 'Chargement...' : 'Confirmer et s\'inscrire'}
              </Text>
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
              <Text style={styles.switchText}>
                Retour à l&apos;inscription
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          // Formulaire de connexion/inscription
          <View>
            <Text style={styles.authTitle}>
              {isLogin ? 'Bienvenue retour !' : 'Créer un compte'}
            </Text>
            <Text style={styles.authSubtitle}>
              {isLogin ? 'Connectez-vous pour continuer' : 'Inscrivez-vous pour commander'}
            </Text>

            {!isLogin && (
              <>
                <TextInput
                  style={styles.input}
                  placeholder="Nom *"
                  placeholderTextColor="#9CA3AF"
                  value={nom}
                  onChangeText={setNom}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Prénom *"
                  placeholderTextColor="#9CA3AF"
                  value={prenom}
                  onChangeText={setPrenom}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Numéro WhatsApp *"
                  placeholderTextColor="#9CA3AF"
                  value={whatsapp}
                  onChangeText={setWhatsapp}
                  keyboardType="phone-pad"
                />
                <TextInput
                  style={styles.input}
                  placeholder="Code de parrainage (optionnel)"
                  placeholderTextColor="#9CA3AF"
                  value={referralCode}
                  onChangeText={setReferralCode}
                  autoCapitalize="characters"
                  maxLength={8}
                />
              </>
            )}

            <TextInput
              style={styles.input}
              placeholder="Email"
              placeholderTextColor="#9CA3AF"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <View style={styles.passwordContainer}>
              <TextInput
                style={styles.passwordInput}
                placeholder="Mot de passe"
                placeholderTextColor="#9CA3AF"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity
                style={styles.eyeIcon}
                onPress={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff color="#9CA3AF" size={20} /> : <Eye color="#9CA3AF" size={20} />}
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.authButton, loading && styles.authButtonDisabled]}
              onPress={handleAuth}
              disabled={loading}
            >
              <Text style={styles.authButtonText}>
                {loading ? 'Chargement...' : (isLogin ? 'Se connecter' : 'Envoyer le code')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.switchButton}
              onPress={() => setIsLogin(!isLogin)}
            >
              <Text style={styles.switchText}>
                {isLogin ? "Pas de compte ? S'inscrire" : 'Déjà un compte ? Se connecter'}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: {
    backgroundColor: '#111827',
    paddingTop: 62,
    paddingBottom: 26,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  headerTitle: { fontSize: 32, fontWeight: '900', color: '#FFFFFF' },

  profileContent: { padding: 24 },
  userInfo: { alignItems: 'center', marginBottom: 32 },
  avatar: { width: 90, height: 90, borderRadius: 45, backgroundColor: '#DC2626', justifyContent: 'center', alignItems: 'center', marginBottom: 16, shadowColor: '#DC2626', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 4 },
  avatarText: { fontSize: 36, fontWeight: '800', color: '#FFFFFF' },
  userName: { fontSize: 24, fontWeight: '800', color: '#111827', marginBottom: 4 },
  userEmail: { fontSize: 15, color: '#6B7280' },
  adminBadge: { backgroundColor: '#111827', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, marginTop: 12 },
  adminBadgeText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },

  menu: { backgroundColor: '#FFFFFF', borderRadius: 16, marginBottom: 24, paddingVertical: 8, borderWidth: 1, borderColor: '#F3F4F6', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.03, shadowRadius: 8, elevation: 2 },
  menuItem: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#F9FAFB' },
  menuIconBg: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  menuText: { flex: 1, fontSize: 16, color: '#111827', fontWeight: '600' },
  menuTextContainer: { flex: 1, justifyContent: 'center' },
  referralCountText: { fontSize: 13, color: '#6B7280', marginTop: 2, fontWeight: '500' },
  adminSection: { padding: 16, paddingTop: 24, paddingBottom: 8, backgroundColor: '#FFFFFF' },
  adminTitle: { fontSize: 12, fontWeight: '800', color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: 1 },

  logoutButton: { flexDirection: 'row', backgroundColor: '#FEF2F2', paddingVertical: 18, borderRadius: 24, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#FCA5A5' },
  logoutButtonText: { color: '#DC2626', fontSize: 16, fontWeight: '800' },

  authContent: { padding: 24, paddingTop: 30 },
  authTitle: { fontSize: 30, fontWeight: '900', color: '#111827', marginBottom: 10, textAlign: 'center' },
  authSubtitle: { fontSize: 16, color: '#6B7280', marginBottom: 32, textAlign: 'center' },
  input: { backgroundColor: '#FFFFFF', borderRadius: 14, padding: 17, fontSize: 16, marginBottom: 14, borderWidth: 1, borderColor: '#E5E7EB', color: '#111827', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.03, shadowRadius: 6, elevation: 1 },
  passwordContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 14, marginBottom: 14, borderWidth: 1, borderColor: '#E5E7EB', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.03, shadowRadius: 6, elevation: 1 },
  passwordInput: { flex: 1, padding: 18, fontSize: 16, color: '#111827' },
  eyeIcon: { padding: 18 },
  authButton: { backgroundColor: '#DC2626', paddingVertical: 18, borderRadius: 18, alignItems: 'center', marginTop: 16, shadowColor: '#DC2626', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.22, shadowRadius: 14, elevation: 5 },
  authButtonDisabled: { backgroundColor: '#E5E7EB', shadowOpacity: 0, elevation: 0 },
  authButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  switchButton: { marginTop: 32, alignItems: 'center' },
  switchText: { color: '#DC2626', fontSize: 16, fontWeight: '700' },

  // Styles pour la vérification
  verificationTitle: { fontSize: 28, fontWeight: '900', color: '#111827', marginBottom: 12, textAlign: 'center' },
  verificationSubtitle: { fontSize: 16, color: '#6B7280', marginBottom: 20, textAlign: 'center', lineHeight: 24 },
  verificationWarning: { fontSize: 15, color: '#DC2626', marginBottom: 24, textAlign: 'center', fontWeight: '700' },
  codeInput: { fontSize: 32, textAlign: 'center', letterSpacing: 12, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', backgroundColor: '#FFFFFF', borderWidth: 0, borderBottomWidth: 2, borderBottomColor: '#111827', borderRadius: 0 },
  resendContainer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 24, gap: 8 },
  resendText: { fontSize: 15, color: '#6B7280' },
  resendButtonText: { fontSize: 15, color: '#DC2626', fontWeight: '700' },
  resendButtonDisabled: { color: '#9CA3AF' },
});
