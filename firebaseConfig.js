import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth, getReactNativePersistence, initializeAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getFunctions } from "firebase/functions";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyA-50mCUFDuPNLlALgnxbnTlFOdN84RSp8",
  authDomain: "mirror-app-ef781.firebaseapp.com",
  projectId: "mirror-app-ef781",
  storageBucket: "mirror-app-ef781.firebasestorage.app",
  messagingSenderId: "998967369149",
  appId: "1:998967369149:web:7f8cf33f2328d3b04786d4"
};

// Initialiser Firebase une seule fois, meme avec le rechargement Expo.
export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

let authInstance;
try {
  // Persistance native: la session reste active apres fermeture de l'application.
  authInstance = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage)
  });
} catch (_error) {
  // Si Auth est deja initialise par le hot reload, on recupere l'instance existante.
  authInstance = getAuth(app);
}

export const auth = authInstance;
export const db = getFirestore(app);
export const functions = getFunctions(app);
export { getFunctions };
