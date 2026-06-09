# Implementation Checklist

- `[x]` 1. Create Theme Context (`app/context/ThemeContext.js`)
- `[x]` 2. Create Language Context (`app/context/LanguageContext.js`)
- `[x]` 3. Delete old `.jsx` context files
- `[x]` 4. Update default admin email to `afrisale@admin.com` in:
  - `app.config.js`
  - `app/context/AuthContext.jsx`
  - `app/_layout.jsx`
  - `app/(admin)/messages.jsx`
  - `app/(admin)/parrain.jsx`
  - `app/(admin)/utilisateurs.jsx`
- `[x]` 5. Update `ProfileScreen.js` to use global contexts and apply premium styling
- `[x]` 6. Update `app/archives/index.jsx` (Orders Screen) as a complete real-world usage example
- `[x]` 7. Verification
