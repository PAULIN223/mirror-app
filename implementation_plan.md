# Implementation Plan - Dark Mode, Language System & Admin Email Login

This plan outlines the changes needed to introduce a premium dark mode, a global language system (supporting French, English, and Spanish), and to configure the admin login with `afrisale@admin.com`.

## User Review Required

> [!IMPORTANT]
> - **Theme Palettes**: The palettes match the requested colors (warm dark grays, `#0F1117` background, and unchanged `#DC2626` accent).
> - **Language System**: Translations are structured by section (`navigation`, `profile`, `common`, `orders`) for easy extensibility.
> - **Admin Login**: Admin email has been updated to `afrisale@admin.com` with the password `afrique123??`.

## Proposed Changes

---

### 1. Theme and Language Contexts

#### [NEW] [ThemeContext.js](file:///C:/Users/RAPIDE%20COMPUTER/mirror-app/app/context/ThemeContext.js)
Create `ThemeContext.js` exporting `ThemeProvider` and `useTheme()` hook:
- Theme configuration for `light` and `dark` matching the requested palettes.
- Persistence using `AsyncStorage` under the key `@theme_preference`.
- Exporting `theme`, `isDarkMode`, and `toggleDarkMode` (also alias `toggleTheme` for backward compatibility).

#### [NEW] [LanguageContext.js](file:///C:/Users/RAPIDE%20COMPUTER/mirror-app/app/context/LanguageContext.js)
Create `LanguageContext.js` exporting `LanguageProvider` and `useLanguage()` hook:
- Complete translations for French, English, and Spanish.
- Structured sections for `navigation`, `profile`, `common`, and others.
- All translations previously defined in `ProfileScreen.js` integrated here.
- Persistence using `AsyncStorage` under the key `@language_preference`.
- Exporting `t` (active translation dictionary), `language`, and `setLanguage()`.

#### [DELETE] [ThemeContext.jsx](file:///C:/Users/RAPIDE%20COMPUTER/mirror-app/app/context/ThemeContext.jsx)
Delete the old `.jsx` file to avoid resolver conflicts.

#### [DELETE] [LanguageContext.jsx](file:///C:/Users/RAPIDE%20COMPUTER/mirror-app/app/context/LanguageContext.jsx)
Delete the old `.jsx` file to avoid resolver conflicts.

---

### 2. Admin Email Update

We will update the default fallback admin email from `admin@africsales.com` to `afrisale@admin.com` in the following files:

#### [MODIFY] [app.config.js](file:///C:/Users/RAPIDE%20COMPUTER/mirror-app/app.config.js)
Update default `adminEmail` inside `extra` configuration to `'afrisale@admin.com'`.

#### [MODIFY] [AuthContext.jsx](file:///C:/Users/RAPIDE%20COMPUTER/mirror-app/app/context/AuthContext.jsx)
Update `ADMIN_CREDENTIALS` email fallback to `'afrisale@admin.com'`.

#### [MODIFY] [_layout.jsx](file:///C:/Users/RAPIDE%20COMPUTER/mirror-app/app/_layout.jsx)
Update `adminEmail` fallback to `'afrisale@admin.com'`.

#### [MODIFY] [messages.jsx](file:///C:/Users/RAPIDE%20COMPUTER/mirror-app/app/(admin)/messages.jsx)
Update `adminEmail` fallback to `'afrisale@admin.com'`.

#### [MODIFY] [parrain.jsx](file:///C:/Users/RAPIDE%20COMPUTER/mirror-app/app/(admin)/parrain.jsx)
Update `adminEmail` fallback to `'afrisale@admin.com'`.

#### [MODIFY] [utilisateurs.jsx](file:///C:/Users/RAPIDE%20COMPUTER/mirror-app/app/(admin)/utilisateurs.jsx)
Update `adminEmail` fallback to `'afrisale@admin.com'`.

---

### 3. Screen Refactoring

#### [MODIFY] [ProfileScreen.js](file:///C:/Users/RAPIDE%20COMPUTER/mirror-app/ProfileScreen.js)
Refactor the profile screen to use the new global contexts:
- Use `useTheme()` and `useLanguage()` contexts.
- Remove internal translation tables and use `t.profile` and `t.common`.
- Apply premium styles:
  - Cards: Apply shadow in light mode, border in dark mode (no shadow).
  - Modals: Use `cardElevated` background.
  - Inputs: Use `soft` background.
  - Icons: Use `accentSoft` as background.
  - Switches: Apply theme colors (`#10B981` / `#DC2626` / `#22263A`).

#### [MODIFY] [index.jsx](file:///C:/Users/RAPIDE%20COMPUTER/mirror-app/app/archives/index.jsx) (Orders Screen)
Adapt the archives/orders screen as a complete real-world showcase:
- Import `useTheme` and `useLanguage` to dynamically color and translate elements.
- Translate header titles, empty messages, buttons, and status labels.
- Style containers with `theme.background`, text with `theme.text`, and cards with `theme.card` (shadows on light mode, borders on dark mode).

---

## Verification Plan

### Automated / Manual Verification
- Launch the application locally using `npm run dev` or Expo start.
- Test login with admin email `afrisale@admin.com` and password `afrique123??`. Verify it routes to the `/(admin)` dashboard.
- Access the **Profil** screen, change language (Français, English, Español) and verify that all sections update instantly.
- Toggle dark mode in the **Profil** screen and verify colors shift to deep premium warm grays (#0F1117, #1A1D27).
- Go to the **Commandes** (Archives) screen, verify that the theme and language preferences persist and are applied instantly.
