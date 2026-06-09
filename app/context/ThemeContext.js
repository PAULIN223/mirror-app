import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const ThemeContext = createContext();

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

const STORAGE_KEY = '@theme_preference';

const themes = {
  light: {
    mode: 'light',
    background: '#F5F7FA',
    card: '#FFFFFF',
    cardElevated: '#FFFFFF',
    text: '#111827',
    muted: '#6B7280',
    border: '#E5E9F0',
    soft: '#F9FAFB',
    accent: '#DC2626',
    accentSoft: '#FEF2F2',
    success: '#10B981',
    // Backward compatibility fields
    primary: '#DC2626',
    input: '#F9FAFB',
    placeholder: '#6B7280'
  },
  dark: {
    mode: 'dark',
    background: '#0F1117',
    card: '#1A1D27',
    cardElevated: '#22263A',
    text: '#F0F2F5',
    muted: '#8B95A8',
    border: '#2A2F45',
    soft: '#1E2235',
    accent: '#DC2626',
    accentSoft: '#2D1515',
    success: '#10B981',
    // Backward compatibility fields
    primary: '#DC2626',
    input: '#1E2235',
    placeholder: '#8B95A8'
  }
};

export const ThemeProvider = ({ children }) => {
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    const loadTheme = async () => {
      try {
        const storedTheme = await AsyncStorage.getItem(STORAGE_KEY);
        setIsDarkMode(storedTheme === 'dark');
      } catch (error) {
        console.error('Erreur chargement du thème:', error);
      }
    };
    loadTheme();
  }, []);

  const toggleDarkMode = async () => {
    try {
      const nextValue = !isDarkMode;
      setIsDarkMode(nextValue);
      await AsyncStorage.setItem(STORAGE_KEY, nextValue ? 'dark' : 'light');
    } catch (error) {
      console.error('Erreur sauvegarde du thème:', error);
    }
  };

  const theme = useMemo(() => (isDarkMode ? themes.dark : themes.light), [isDarkMode]);

  return (
    <ThemeContext.Provider value={{ isDarkMode, theme, toggleDarkMode, toggleTheme: toggleDarkMode }}>
      {children}
    </ThemeContext.Provider>
  );
};
