import { addDoc, collection, doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '../../firebaseConfig';

/**
 * Récupère ou crée les données AfriCart d'un utilisateur.
 * @param {string} uid - L'identifiant unique Firebase Auth de l'utilisateur
 * @returns {Promise<Object|null>} Les données africart ou null si UID invalide
 */
export const getOrCreateAfriCart = async (uid) => {
  // Gestion d'erreur : Vérifier que l'UID est valide
  if (!uid || uid.trim() === '') {
    console.error('❌ [AfriCart] UID requis pour getOrCreateAfriCart. UID fourni:', uid);
    return null;
  }

  try {
    // Étape 1: Tenter de récupérer le document utilisateur
    const userRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userRef);

    let africartData;

    if (userSnap.exists()) {
      // Document existe : Vérifier si africart existe
      const userData = userSnap.data();
      africartData = userData.africart;

      if (africartData) {
        // africart existe déjà → Retourner les données existantes
        console.log('✅ [AfriCart] Données africart récupérées:', africartData);
        return africartData;
      }
    }

    // Étape 2: Créer/mettre à jour avec africart par défaut
    // Structure initiale par défaut
    const defaultAfriCart = {
      points: 0,
      solde: 0,
      createdAt: new Date(),
  lastUpdated: new Date(),
  rewarded20Filleuls: false
      // Possibilité d'ajouter d'autres champs par défaut ici
    };

    // IMPORTANT: Utilisation de setDoc (et non addDoc) pour forcer l'ID du document
    // à correspondre exactement à l'UID Firebase Auth (users/{uid})
    // addDoc générerait un ID automatique aléatoire, ce qui casserait la structure users/{uid}
    await setDoc(userRef, { africart: defaultAfriCart }, { merge: true });

    console.log('✅ [AfriCart] Document créé/ifié avec africart par défaut:', defaultAfriCart);
    return defaultAfriCart;

  } catch (error) {
    console.error('❌ [AfriCart] Erreur lors de getOrCreateAfriCart:', error);
    return null;
  }
};

/**
 * Retourne le pourcentage de réduction basé sur les points AfriCart
 * @param {number} points - Nombre de points
 * @returns {number} Pourcentage (0.5 à 3%)
 */
export const getPercentage = (points) => {
  const tiers = [
    { points: 500, percent: 0.5 },
    { points: 1000, percent: 1 },
    { points: 1500, percent: 1.5 },
    { points: 2000, percent: 2 },
    { points: 2500, percent: 2.5 },
    { points: 3000, percent: 3 }
  ];
  for (const tier of tiers.reverse()) {
    if (points >= tier.points) return tier.percent;
  }
  return 0;
};

/**
 * Met à jour les points AfriCart d'un utilisateur
 * @param {string} uid 
 * @param {number} delta - Montant à ajouter (positif) ou soustraire (négatif)
 * @returns {Promise<boolean>}
 */
export const updatePoints = async (uid, delta) => {
  if (!uid || typeof delta !== 'number') return false;
  try {
    const africart = await getOrCreateAfriCart(uid);
    if (!africart) return false;
    const newPoints = Math.max(0, africart.points + delta);
    const userRef = doc(db, 'users', uid);
    await updateDoc(userRef, {
      'africart.points': newPoints,
      'africart.lastUpdated': new Date()
    });
    console.log(`✅ [AfriCart] Points updated for ${uid}: ${africart.points} -> ${newPoints}`);
    return true;
  } catch (error) {
    console.error('❌ [AfriCart] updatePoints error:', error);
    return false;
  }
};

/**
 * Vérifie si l'utilisateur a atteint 20 filleuls et récompense si applicable
 * @param {string} uid - UID du parrain
 * @returns {Promise<boolean>} true si récompensé
 */
export const checkAndReward20Filleuls = async (uid) => {
  if (!uid) return false;
  try {
    const userRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) return false;

    const userData = userSnap.data();
    const count = userData.referralCount || 0;
    const africart = userData.africart || {};
    const alreadyRewarded = africart.rewarded20Filleuls || false;

    if (count >= 20 && !alreadyRewarded) {
      // Récompense: +3000 points
      await updateDoc(userRef, {
        'africart.points': (africart.points || 0) + 3000,
        'africart.lastUpdated': new Date(),
        'africart.rewarded20Filleuls': true
      });

      // Alert admin
      await addDoc(collection(db, 'notifications_admin'), {
        uid,
        type: '20_filleuls',
        userName: userData.displayName || userData.email,
        referralCount: count,
        pointsAwarded: 3000,
        createdAt: serverTimestamp()
      });

      console.log(`🎉 [AfriCart] ${uid} rewarded 3000 points for 20+ filleuls!`);
      return true;
    }
    return false;
  } catch (error) {
    console.error('❌ [AfriCart] checkAndReward20Filleuls error:', error);
    return false;
  }
};


