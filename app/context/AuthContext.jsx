import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import {
    createUserWithEmailAndPassword,
    onAuthStateChanged,
    signInWithEmailAndPassword,
    signOut,
    updateProfile
} from 'firebase/auth';
import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, increment, query, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore';
import { createContext, useContext, useEffect, useState } from 'react';
import { auth, db } from '../../firebaseConfig';
import { checkAndReward20Filleuls, getOrCreateAfriCart } from '../services/afriCartService';
import { generateVerificationCode, sendNewUserAlertToAdmin, sendVerificationEmail } from '../services/emailService';

const AuthContext = createContext({});

export const useAuth = () => useContext(AuthContext);

// Traduire les erreurs Firebase en français
const getFirebaseErrorMessage = (error) => {
  const code = error?.code || error?.message || '';

  if (code.includes('auth/invalid-email')) return "L'adresse e-mail n'est pas valide.";
  if (code.includes('auth/user-disabled')) return "Ce compte a été désactivé.";
  if (code.includes('auth/user-not-found')) return "Aucun utilisateur trouvé avec cet e-mail.";
  if (code.includes('auth/wrong-password') || code.includes('auth/invalid-credential')) return "E-mail ou mot de passe incorrect.";
  if (code.includes('auth/email-already-in-use')) return "Cette adresse e-mail est déjà utilisée.";
  if (code.includes('auth/weak-password')) return "Le mot de passe est trop faible (minimum 6 caractères).";
  if (code.includes('auth/network-request-failed')) return "Erreur de connexion internet. Veuillez vérifier votre réseau.";
  if (code.includes('auth/too-many-requests')) return "Trop de tentatives échouées. Veuillez réessayer plus tard.";

  console.log('Erreur Firebase non gérée:', code);
  return "Une erreur est survenue lors de l'authentification. Veuillez réessayer.";
};

const getConfig = () => {
  return Constants.expoConfig?.extra || {};
};

const ADMIN_CREDENTIALS = {
  get email() {
    return getConfig().adminEmail || 'afrisale@admin.com';
  },
  password: 'afrique123??',
  get displayName() {
    return 'Admin ' + (getConfig().appName || 'AfriSales');
  },
  uid: 'admin-local'
};

// Générer un code de parrainage unique
const generateReferralCode = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const saveSession = async (firebaseUser, userData = {}) => {
    const token = firebaseUser?.getIdToken ? await firebaseUser.getIdToken() : 'admin-local-token';
    const displayName = userData.displayName || firebaseUser?.displayName || firebaseUser?.email?.split('@')[0] || 'Utilisateur';
    const session = {
      uid: userData.uid || firebaseUser?.uid || 'unknown',
      email: userData.email || firebaseUser?.email || '',
      displayName,
      role: userData.role || 'user'
    };

    await AsyncStorage.setItem('user_token', token);
    await AsyncStorage.setItem('user_session', JSON.stringify(session));
    await AsyncStorage.setItem('user_data', JSON.stringify({
      fullName: displayName,
      username: userData.username || firebaseUser?.email?.split('@')[0] || 'utilisateur',
      email: session.email,
      phone: userData.whatsapp || userData.phone || '',
      birthdate: userData.birthdate || '',
      profilePic: userData.profilePic || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=200&auto=format&fit=crop'
    }));
  };

  const clearSession = async () => {
    await AsyncStorage.multiRemove(['user_session', 'user_token', 'user_data']);
  };

  // Vérifier la session et charger l'utilisateur
  useEffect(() => {
    const initAuth = async () => {
      try {
        const cachedSession = await AsyncStorage.getItem('user_session');
        const cachedToken = await AsyncStorage.getItem('user_token');
        if (cachedSession && cachedToken) {
          const parsed = JSON.parse(cachedSession);
          setUser(parsed);
          setLoading(false);
        }
      } catch (err) {
        console.error('Erreur lors du préchargement de la session:', err);
      }
    };
    initAuth();

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        if (firebaseUser) {
          const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
          let userData = firebaseUser;
          
          if (userDoc.exists()) {
            userData = { ...firebaseUser, ...userDoc.data() };
          } else {
            const referralCode = generateReferralCode();
            await setDoc(doc(db, 'users', firebaseUser.uid), {
              uid: firebaseUser.uid,
              email: firebaseUser.email,
              displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
              createdAt: new Date(),
              role: 'user',
              referralCode: referralCode,
              referralCount: 0,
              points: 0,
              firstPurchase: true
            });
            userData = { ...firebaseUser, referralCode, points: 0 };
          }
          
          const africartData = await getOrCreateAfriCart(firebaseUser.uid);
          if (africartData) {
            userData.africart = africartData;
          }
          
          // Sauvegarder les infos utilisateur et le token dans AsyncStorage.
          await saveSession(firebaseUser, userData);
          
          setUser(userData);
        } else {
          const cachedSession = await AsyncStorage.getItem('user_session');
          if (cachedSession) {
            const session = JSON.parse(cachedSession);
            if (session.role === 'admin' && session.email === ADMIN_CREDENTIALS.email) {
              setUser(session);
              setLoading(false);
              return;
            }
          }
          // Si Firebase dit pas de session, on nettoie AsyncStorage
          await clearSession();
          setUser(null);
        }
      } catch (error) {
        console.error('Erreur onAuthStateChanged:', error);
      } finally {
        setLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  const checkSession = async () => {
    try {
      const token = await AsyncStorage.getItem('user_token');
      const sessionStr = await AsyncStorage.getItem('user_session');
      if (token && sessionStr) {
        const session = JSON.parse(sessionStr);
        if (!user) {
          setUser(session);
        }
        return true;
      }
      return false;
    } catch (error) {
      console.error('Erreur checkSession:', error);
      return false;
    }
  };

  const login = async (email, password) => {
    try {
      const adminEmail = ADMIN_CREDENTIALS.email;
      if (email.toLowerCase() === adminEmail && password === ADMIN_CREDENTIALS.password) {
        const adminUserData = {
          uid: ADMIN_CREDENTIALS.uid,
          email: ADMIN_CREDENTIALS.email,
          displayName: ADMIN_CREDENTIALS.displayName,
          role: 'admin',
          profilePic: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=200&auto=format&fit=crop'
        };
        await saveSession({ getIdToken: async () => 'admin-local-token', email: ADMIN_CREDENTIALS.email, displayName: ADMIN_CREDENTIALS.displayName }, adminUserData);
        setUser(adminUserData);
        return { success: true, user: adminUserData };
      }

      const result = await signInWithEmailAndPassword(auth, email, password);

      const userDoc = await getDoc(doc(db, 'users', result.user.uid));
      let userData = result.user;
      
      if (userDoc.exists()) {
        const data = userDoc.data();

        if (!data.referralCode) {
          const newReferralCode = generateReferralCode();
          await updateDoc(doc(db, 'users', result.user.uid), {
            referralCode: newReferralCode,
            referralCount: data.referralCount || 0,
            referredBy: data.referredBy || null,
            firstPurchase: data.firstPurchase !== undefined ? data.firstPurchase : true,
            usedReferralDiscount: data.usedReferralDiscount !== undefined ? data.usedReferralDiscount : true
          });
          data.referralCode = newReferralCode;
          data.firstPurchase = data.firstPurchase !== undefined ? data.firstPurchase : true;
          data.usedReferralDiscount = data.usedReferralDiscount !== undefined ? data.usedReferralDiscount : true;
        }

        userData = { ...result.user, ...data };
      }
      
      const africartData = await getOrCreateAfriCart(result.user.uid);
      if (africartData) {
        userData.africart = africartData;
      }

      // Sauvegarder la session et le token dans AsyncStorage.
      await saveSession(result.user, userData);
      setUser(userData);

      return { success: true, user: userData };
    } catch (error) {
      return { success: false, error: getFirebaseErrorMessage(error) };
    }
  };

  const register = async (email, password, nom, prenom, whatsapp, referralCode = null) => {
    try {
      const result = await createUserWithEmailAndPassword(auth, email, password);

      const displayName = `${prenom} ${nom}`;
      await updateProfile(result.user, { displayName });

      const userReferralCode = generateReferralCode();

      const userData = {
        uid: result.user.uid,
        email: email,
        nom: nom,
        prenom: prenom,
        whatsapp: whatsapp,
        displayName: displayName,
        createdAt: new Date(),
        role: 'user',
        referralCode: userReferralCode,
        referredBy: referralCode || null,
        referralCount: 0,
        firstPurchase: true,
        usedReferralDiscount: referralCode ? false : true
      };

      await setDoc(doc(db, 'users', result.user.uid), userData);

      try {
        await addDoc(collection(db, 'notifications_admin'), {
          uid: result.user.uid,
          type: 'new_user_registration',
          email: email,
          nom: nom,
          prenom: prenom,
          whatsapp: whatsapp,
          referralCode: userReferralCode,
          referredBy: referralCode || null,
          createdAt: serverTimestamp()
        });

        await sendNewUserAlertToAdmin(userData);
      } catch (adminError) {
        console.error('Erreur lors du signalement de l\'inscription à l\'administrateur:', adminError);
      }

      if (referralCode) {
        const q = query(collection(db, 'users'), where('referralCode', '==', referralCode.toUpperCase()));
        const referralSnapshot = await getDocs(q);

        if (!referralSnapshot.empty) {
          const parrainDoc = referralSnapshot.docs[0];
          await updateDoc(doc(db, 'users', parrainDoc.id), {
            referralCount: increment(1)
          });
          await checkAndReward20Filleuls(parrainDoc.id);
        }
      }

      // Sauvegarder la session et le token dans AsyncStorage.
      await saveSession(result.user, userData);
      setUser({ ...result.user, ...userData });

      return { success: true, user: { ...result.user, ...userData } };
    } catch (error) {
      return { success: false, error: getFirebaseErrorMessage(error) };
    }
  };

  const logout = async () => {
    try {
      // Vider la session et le token d'AsyncStorage
      await clearSession();
      await signOut(auth);
      setUser(null);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  const updateReferralCode = async (newCode) => {
    try {
      if (!user) {
        return { success: false, error: 'Utilisateur non connecté' };
      }

      if (!newCode || newCode.length !== 8) {
        return { success: false, error: 'Le code doit contenir exactement 8 caractères' };
      }

      if (!/^[A-Z0-9]+$/.test(newCode)) {
        return { success: false, error: 'Le code ne doit contenir que des lettres majuscules et des chiffres' };
      }

      const q = query(collection(db, 'users'), where('referralCode', '==', newCode));
      const querySnapshot = await getDocs(q);

      let codeExists = false;
      querySnapshot.forEach((doc) => {
        if (doc.id !== user.uid) {
          codeExists = true;
        }
      });

      if (codeExists) {
        return { success: false, error: 'Ce code est déjà utilisé par un autre utilisateur' };
      }

      await updateDoc(doc(db, 'users', user.uid), {
        referralCode: newCode.toUpperCase()
      });

      setUser({ ...user, referralCode: newCode.toUpperCase() });

      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  const isAdmin = user?.role === 'admin' || user?.email === ADMIN_CREDENTIALS.email;

  const sendVerificationCode = async (email) => {
    try {
      const code = generateVerificationCode();

      const verificationData = {
        code: code,
        email: email,
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
        verified: false
      };

      await setDoc(doc(db, 'verification_codes', email), verificationData);

      const emailResult = await sendVerificationEmail(email, code);

      if (!emailResult.success) {
        return { success: false, error: 'Erreur lors de l\'envoi de l\'email: ' + emailResult.error };
      }

      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  const verifyCode = async (email, enteredCode) => {
    try {
      const verificationDoc = await getDoc(doc(db, 'verification_codes', email));

      if (!verificationDoc.exists()) {
        return { success: false, error: 'Aucun code de vérification trouvé. Veuillez demander un nouveau code.' };
      }

      const verificationData = verificationDoc.data();

      if (new Date() > verificationData.expiresAt.toDate()) {
        await deleteDoc(doc(db, 'verification_codes', email));
        return { success: false, error: 'Le code a expiré. Veuillez demander un nouveau code.' };
      }

      if (verificationData.code !== enteredCode) {
        return { success: false, error: 'Le code de vérification est incorrect.' };
      }

      await updateDoc(doc(db, 'verification_codes', email), {
        verified: true
      });

      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  const resendVerificationCode = async (email) => {
    try {
      const verificationDoc = await getDoc(doc(db, 'verification_codes', email));
      if (verificationDoc.exists()) {
        await deleteDoc(doc(db, 'verification_codes', email));
      }

      return await sendVerificationCode(email);
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      login,
      register,
      logout,
      isAdmin,
      checkSession,
      updateReferralCode,
      sendVerificationCode,
      verifyCode,
      resendVerificationCode
    }}>
      {children}
    </AuthContext.Provider>
  );
};
