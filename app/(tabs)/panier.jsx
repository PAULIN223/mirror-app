import { ArrowLeft, CreditCard, ShoppingBag, ShoppingCart } from 'lucide-react-native';
import { useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import CartItem from '../components/CartItem';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';

const PAYMENT_NUMBER = '6xxxxxxxx';

export default function PanierTab() {
  const { cart, removeFromCart, updateQuantity, getTotal, placeOrder, clearCart } = useCart();
  const { user } = useAuth();
  const { theme, isDarkMode } = useTheme();
  const { language } = useLanguage();
  const [ordering, setOrdering] = useState(false);
  const [isCheckout, setIsCheckout] = useState(false);

  // Formulaire de livraison
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('France');
  const [city, setCity] = useState('');
  const [department, setDepartment] = useState('');
  const copy = {
    title: language === 'English' ? 'My Cart' : language === 'Español' ? 'Mi Carrito' : 'Mon Panier',
    checkout: language === 'English' ? 'Delivery' : language === 'Español' ? 'Entrega' : 'Livraison',
    paymentTitle: language === 'English' ? 'Payment before confirmation' : language === 'Español' ? 'Pago antes de confirmar' : 'Paiement avant confirmation',
    paymentText: language === 'English'
      ? `Send the money to ${PAYMENT_NUMBER} before the seller can confirm your order.`
      : language === 'Español'
        ? `Envie el dinero al ${PAYMENT_NUMBER} antes de que el vendedor confirme su pedido.`
        : `Envoyez l'argent au ${PAYMENT_NUMBER} avant que le vendeur puisse confirmer votre commande.`,
    confirm: language === 'English' ? 'Confirm order' : language === 'Español' ? 'Confirmar pedido' : 'Confirmer la commande',
    totalToPay: language === 'English' ? 'Total to pay' : language === 'Español' ? 'Total a pagar' : 'Total à payer',
    empty: language === 'English' ? 'Your cart is empty' : language === 'Español' ? 'Tu carrito está vacío' : 'Votre panier est vide',
    emptySub: language === 'English' ? 'Add products from the Products page' : language === 'Español' ? 'Agrega productos desde la página Productos' : 'Ajoutez des produits depuis la page Produits',
    orderSuccess: language === 'English' ? 'Order placed!' : language === 'Español' ? 'Pedido enviado!' : 'Commande passée !',
  };

  const handleStartCheckout = () => {
    if (!user) {
      Alert.alert('Connexion requise', 'Veuillez vous connecter pour commander.');
      return;
    }

    if (cart.length === 0) {
      Alert.alert('Panier vide', 'Ajoutez des produits avant de commander.');
      return;
    }

    setIsCheckout(true);
  };

  const handleConfirmOrder = async () => {
    if (!phone.trim() || !country.trim() || !city.trim()) {
      Alert.alert('Erreur', 'Veuillez remplir les champs obligatoires (Téléphone, Pays, Ville).');
      return;
    }

    setOrdering(true);
    const result = await placeOrder({
      phone: phone.trim(),
      country: country.trim(),
      city: city.trim(),
      department: department.trim()
    });
    setOrdering(false);

    if (result.success) {
      setIsCheckout(false);
      setPhone('');
      setCity('');
      setDepartment('');
      Alert.alert(copy.orderSuccess, copy.paymentText);
    } else {
      Alert.alert('Erreur', result.error || 'Une erreur est survenue.');
    }
  };

  const total = getTotal();

  if (isCheckout) {
    return (
      <KeyboardAvoidingView
        style={[styles.container, { backgroundColor: theme.background }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Animated.View entering={FadeInDown.duration(400)} style={[styles.headerCheckout, { backgroundColor: theme.card, borderBottomColor: theme.border }]}>
          <TouchableOpacity style={[styles.backButton, { backgroundColor: theme.soft }]} onPress={() => setIsCheckout(false)}>
            <ArrowLeft color={theme.text} size={24} />
          </TouchableOpacity>
          <Text style={[styles.headerTitleCheckout, { color: theme.text }]}>{copy.checkout}</Text>
          <View style={{ width: 24 }} />
        </Animated.View>

        <ScrollView contentContainerStyle={styles.checkoutForm}>
          <View style={[styles.paymentNotice, { backgroundColor: isDarkMode ? '#241B12' : '#FFFBEB', borderColor: isDarkMode ? '#784D12' : '#FDE68A' }]}>
            <Text style={[styles.paymentNoticeTitle, { color: isDarkMode ? '#FBBF24' : '#92400E' }]}>{copy.paymentTitle}</Text>
            <Text style={[styles.paymentNoticeText, { color: isDarkMode ? '#FDE68A' : '#92400E' }]}>{copy.paymentText}</Text>
          </View>

          <Text style={[styles.checkoutLabel, { color: theme.text }]}>Numéro de téléphone *</Text>
          <TextInput
            style={[styles.input, { backgroundColor: theme.soft, borderColor: theme.border, color: theme.text }]}
            placeholder="Ex: 06 12 34 56 78"
            placeholderTextColor={theme.placeholder}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />

          <Text style={[styles.checkoutLabel, { color: theme.text }]}>Pays *</Text>
          <TextInput
            style={[styles.input, { backgroundColor: theme.soft, borderColor: theme.border, color: theme.text }]}
            placeholder="Ex: France"
            placeholderTextColor={theme.placeholder}
            value={country}
            onChangeText={setCountry}
          />

          <Text style={[styles.checkoutLabel, { color: theme.text }]}>Ville *</Text>
          <TextInput
            style={[styles.input, { backgroundColor: theme.soft, borderColor: theme.border, color: theme.text }]}
            placeholder="Ex: Paris"
            placeholderTextColor={theme.placeholder}
            value={city}
            onChangeText={setCity}
          />

          <Text style={[styles.checkoutLabel, { color: theme.text }]}>Département (Optionnel)</Text>
          <TextInput
            style={[styles.input, { backgroundColor: theme.soft, borderColor: theme.border, color: theme.text }]}
            placeholder="Ex: 75"
            placeholderTextColor={theme.placeholder}
            value={department}
            onChangeText={setDepartment}
          />

          <View style={[styles.checkoutTotalContainer, { borderTopColor: theme.border, borderBottomColor: theme.border }]}>
            <Text style={[styles.totalLabel, { color: theme.muted }]}>{copy.totalToPay}</Text>
            <Text style={[styles.totalPrice, { color: theme.text }]}>{Math.round(total).toLocaleString()} FCFA</Text>
          </View>

          <TouchableOpacity
            style={[styles.orderButtonCheckout, ordering && styles.orderButtonDisabled]}
            onPress={handleConfirmOrder}
            disabled={ordering}
          >
            <CreditCard color="#FFFFFF" size={20} style={{ marginRight: 8 }} />
            <Text style={styles.orderButtonText}>
              {ordering ? 'Validation en cours...' : copy.confirm}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.card, borderBottomColor: theme.border }]}>
        <Text style={[styles.headerTitle, { color: theme.text }]}>{copy.title}</Text>
        <Text style={[styles.headerSubtitle, { color: theme.muted }]}>{cart.length} article(s)</Text>
      </View>

      {cart.length === 0 ? (
        <Animated.View entering={FadeInUp.duration(400)} style={styles.emptyContainer}>
          <ShoppingBag color={theme.muted} size={64} style={styles.emptyIcon} strokeWidth={1} />
          <Text style={[styles.emptyText, { color: theme.text }]}>{copy.empty}</Text>
          <Text style={[styles.emptySubtext, { color: theme.muted }]}>{copy.emptySub}</Text>
        </Animated.View>
      ) : (
        <>
          <FlatList
            data={cart}
            keyExtractor={(item) => item.uniqueId || item.id}
            renderItem={({ item }) => (
              <CartItem
                item={item}
              />
            )}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
          />

          <View style={[styles.footer, { backgroundColor: theme.card, borderTopColor: theme.border }]}>
            <View style={styles.totalContainer}>
              <Text style={[styles.totalLabel, { color: theme.muted }]}>Total</Text>
              <Text style={[styles.totalPrice, { color: theme.text }]}>{Math.round(total).toLocaleString()} FCFA</Text>
            </View>
            <TouchableOpacity
              style={styles.orderButton}
              onPress={handleStartCheckout}
            >
              <ShoppingCart color="#FFFFFF" size={20} style={{ marginRight: 8 }} />
              <Text style={styles.orderButtonText}>Commander - {Math.round(total).toLocaleString()} FCFA</Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  header: { backgroundColor: '#FFFFFF', paddingTop: 60, paddingBottom: 16, paddingHorizontal: 20, borderBottomWidth: 1 },
  headerTitle: { fontSize: 32, fontWeight: '900', color: '#111827' },
  headerSubtitle: { fontSize: 15, color: '#6B7280', marginTop: 4 },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  emptyIcon: { marginBottom: 24 },
  emptyText: { fontSize: 20, fontWeight: '800', color: '#111827', marginBottom: 8 },
  emptySubtext: { fontSize: 15, color: '#6B7280' },
  list: { padding: 16, paddingBottom: 40 },
  footer: { backgroundColor: '#FFFFFF', padding: 24, paddingTop: 16, borderTopLeftRadius: 32, borderTopRightRadius: 32, borderTopWidth: 1, shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 10 },
  totalContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  totalLabel: { fontSize: 18, color: '#6B7280', fontWeight: '500' },
  totalPrice: { fontSize: 26, fontWeight: '900', color: '#111827' },
  orderButton: { flexDirection: 'row', justifyContent: 'center', backgroundColor: '#DC2626', paddingVertical: 18, borderRadius: 24, alignItems: 'center', shadowColor: '#DC2626', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 4 },
  orderButtonCheckout: { flexDirection: 'row', justifyContent: 'center', backgroundColor: '#111827', paddingVertical: 18, borderRadius: 24, alignItems: 'center', shadowColor: '#111827', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 4 },
  orderButtonDisabled: { backgroundColor: '#E5E7EB', shadowOpacity: 0, elevation: 0 },
  orderButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },

  // Styles du formulaire de livraison
  headerCheckout: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#FFFFFF', paddingTop: 60, paddingBottom: 16, paddingHorizontal: 20, borderBottomWidth: 1 },
  headerTitleCheckout: { fontSize: 20, fontWeight: '800', color: '#111827' },
  backButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F3F4F6', justifyContent: 'center', alignItems: 'center' },
  checkoutForm: { padding: 24 },
  paymentNotice: { borderWidth: 1, borderRadius: 18, padding: 16, marginBottom: 10 },
  paymentNoticeTitle: { fontSize: 15, fontWeight: '900', marginBottom: 6 },
  paymentNoticeText: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  checkoutLabel: { fontSize: 14, fontWeight: '700', color: '#374151', marginBottom: 8, marginTop: 16 },
  input: { backgroundColor: '#F9FAFB', borderRadius: 16, padding: 18, fontSize: 16, borderWidth: 1, borderColor: '#F3F4F6', color: '#111827' },
  checkoutTotalContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 40, marginBottom: 24, paddingVertical: 20, borderTopWidth: 1, borderTopColor: '#F3F4F6', borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
});
