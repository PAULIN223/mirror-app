# Walkthrough - Premium Dark Mode, Global Translation System & Admin Email Login

We have successfully integrated a premium dark mode, a global language context supporting French, English, and Spanish, refactored the profile screen, and updated the admin configuration so that they can log in using `afrisale@admin.com` with the password `afrique123??`.

---

## 1. Context Changes

### A. Theme Context (`app/context/ThemeContext.js`)
- Exposes `theme`, `isDarkMode`, and `toggleDarkMode` (alias `toggleTheme`).
- **Palettes Used**:
  - **Light Mode**:
    - `bg`: `#F5F7FA` (Light gray-white)
    - `card`: `#FFFFFF` (Pure white)
    - `cardElevated`: `#FFFFFF` (Pure white)
    - `text`: `#111827` (Charcoal)
    - `muted`: `#6B7280` (Medium gray)
    - `border`: `#E5E9F0` (Light gray border)
    - `soft`: `#F9FAFB` (Very light input bg)
    - `accent`: `#DC2626` (Brand red)
    - `accentSoft`: `#FEF2F2` (Soft red background)
    - `success`: `#10B981` (Green)
  - **Dark Mode**:
    - `bg`: `#0F1117` (Deep soft dark gray)
    - `card`: `#1A1D27` (Warm deep gray-blue card)
    - `cardElevated`: `#22263A` (Modals & popups background)
    - `text`: `#F0F2F5` (Off-white text)
    - `muted`: `#8B95A8` (Readable bluish gray secondary text)
    - `border`: `#2A2F45` (Subtle boundary borders)
    - `soft`: `#1E2235` (Input backgrounds)
    - `accent`: `#DC2626` (Brand red)
    - `accentSoft`: `#2D1515` (Dark red icon bg)
    - `success`: `#10B981` (Green)

### B. Language Context (`app/context/LanguageContext.js`)
- Exposes `language`, `setLanguage`, and `t` (structured translation dictionary).
- Organizes translation keys into sections (`navigation`, `profile`, `common`, `orders`, `homeScreen`) to make it easily extensible.
- Full translations are provided for **Français**, **English**, and **Español**.

---

## 2. Admin Login Configurations
Fallback admin email config has been updated from `admin@africsales.com` to `afrisale@admin.com` in:
- `app.config.js`
- `app/context/AuthContext.jsx`
- `app/_layout.jsx`
- `app/(admin)/messages.jsx`
- `app/(admin)/parrain.jsx`
- `app/(admin)/utilisateurs.jsx`

This guarantees that logging in with `afrisale@admin.com` and `afrique123??` properly triggers local admin routing.

---

## 3. Screen Modifications

### A. Profile Screen (`ProfileScreen.js`)
- Hooks into global `useTheme()` and `useLanguage()`.
- Swapped local translations and state logic for the unified context hooks.
- **Styling updates**:
  - Cards now utilize dynamic shadows in light mode (`shadowOpacity: 0.05` and `elevation: 2`) and clear borders in dark mode (`borderWidth: 1` and `borderColor: theme.border` without shadows).
  - Modal contents styled using `theme.cardElevated`.
  - TextInputs styled using `theme.soft` background.
  - Menu list icons wrapped in a background container styled with `theme.accentSoft` to highlight the brand color.
  - The Switch buttons use `theme.accent` and `theme.border` for track colors.

### B. Orders Screen (`app/archives/index.jsx` - Real-world Showcase)
Serves as an implementation example. It loads orders, handles theme changes, and translates titles, counts, dates, status badges, and total fields dynamically.

Here is the exact pattern showing how to use `useTheme` and `useLanguage` in any screen of the application:

```javascript
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

export default function MyCustomScreen() {
  const { theme, isDarkMode } = useTheme();
  const { language, t } = useLanguage();
  
  // Access translations by section:
  const ordersTranslations = t.orders;
  const commonTranslations = t.common;

  // Apply card borders conditionally:
  const cardStyle = [
    styles.card,
    {
      backgroundColor: theme.card,
      borderColor: theme.border,
      borderWidth: isDarkMode ? 1 : 0,
    },
    !isDarkMode ? styles.shadow : null
  ];

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={cardStyle}>
        <Text style={{ color: theme.text }}>
          {ordersTranslations.myOrders}
        </Text>
        <Text style={{ color: theme.muted }}>
          {commonTranslations.loading}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  card: { padding: 16, borderRadius: 12 },
  shadow: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  }
});
```
