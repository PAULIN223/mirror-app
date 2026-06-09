# AfriCart Implementation TODO

## Plan Steps (Approved by User)

- [ ] 1. Install dependencies: lucide-react-native, react-native-toast-message
- [ ] 2. Update app/services/afriCartService.js (add getPercentage, updatePoints, checkAndReward20Filleuls)
- [ ] 3. Create app/(tabs)/africart.jsx (premium card UI, tiers explanation)
- [ ] 4. Update app/context/AuthContext.jsx (call reward check on login/register)
- [ ] 5. Update app/panier/index.jsx (AfriCart discount selector, FCFA>80k, toast)
- [ ] 6. Update app/context/CartContext.jsx (placeOrder deduct africart.points post-order)
- [ ] 7. Update app/profil/index.jsx (add AfriCart nav link)
- [ ] 8. Update app/(tabs)/_layout.jsx (add africart tab if needed)
- [ ] 9. Test: UI, Firebase updates, 20-filleuls reward, discount apply/deduct

**Notes:**
- FCFA rate: 650 €/FCFA
- Colors: gold/black gradient (#FFD700 to #000)
- Points deduct: based on tier e.g. 500 for 0.5%
- Admin alert: notifications_admin collection doc
