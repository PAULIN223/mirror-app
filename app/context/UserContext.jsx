import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';

const UserContext = createContext();

export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(null);

  const loadUser = async () => {
    try {
      const storedUser = await AsyncStorage.getItem('user_data');
      setUser(storedUser ? JSON.parse(storedUser) : null);
    } catch (error) {
      console.error("Erreur lors du chargement de l'utilisateur:", error);
    }
  };

  useEffect(() => {
    loadUser();
  }, []);

  const updateUser = async (newData) => {
    try {
      const updatedUser = { ...(user || {}), ...newData };
      setUser(updatedUser);
      await AsyncStorage.setItem('user_data', JSON.stringify(updatedUser));
      return { success: true };
    } catch (error) {
      console.error("Erreur lors de la mise a jour de l'utilisateur:", error);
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
    throw new Error("useUser doit etre utilise a l'interieur d'un UserProvider");
  }
  return context;
};
