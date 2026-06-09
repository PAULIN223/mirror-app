import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const UserContext = createContext();

export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(null);

  // Charger les informations de l'utilisateur depuis AsyncStorage
  const loadUser = async () => {
    try {
      const storedUser = await AsyncStorage.getItem('user_data');
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      } else {
        // Profil par défaut initial
        const defaultUser = {
          fullName: 'Jean Dupont',
          username: 'jeandupont',
          email: 'jean.dupont@example.com',
          phone: '+237 677 06 06 30',
          birthdate: '15/08/1995',
          profilePic: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=200&auto=format&fit=crop'
        };
        setUser(defaultUser);
        await AsyncStorage.setItem('user_data', JSON.stringify(defaultUser));
      }
    } catch (error) {
      console.error('Erreur lors du chargement de l\'utilisateur:', error);
    }
  };

  useEffect(() => {
    loadUser();
  }, []);

  // Mettre à jour l'état utilisateur et persister dans AsyncStorage
  const updateUser = async (newData) => {
    try {
      const updatedUser = { ...user, ...newData };
      setUser(updatedUser);
      await AsyncStorage.setItem('user_data', JSON.stringify(updatedUser));
      return { success: true };
    } catch (error) {
      console.error('Erreur lors de la mise à jour de l\'utilisateur:', error);
      return { success: false, error: error.message };
    }
  };

  return (
    <UserContext.Provider value={{ user, updateUser, loadUser }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUser doit être utilisé à l\'intérieur d\'un UserProvider');
  }
  return context;
};
