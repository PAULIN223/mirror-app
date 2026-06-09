import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import Toast from 'react-native-toast-message';
import CartItem from '../components/CartItem';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { getOrCreateAfriCart, getPercentage, updatePoints } from '../services/afriCartService';

export default function PanierScreen() {
  const { cart, getTotal, placeOrder, clearCart } = useCart();
  const { user } = useAuth();
  const router = useRouter();
  const [ordering, setOrdering] = useState(false);
  const [selectedDiscount, setSelectedDiscount] = useState(0);
  const [points, setPoints] = useState(0);

  const loadPoints = async () => {
    if (user) {
      const africart = await getOrCreateAfriCart(user.uid);
      setPoints(africart?.points || 0);
    }
  };

  useEffect(() => {
    loadPoints();
  }, [user]);
  const total = getTotal();
  const totalFCFA = total;
  const maxPercent = getPercentage(points);

  // Déterminer les pourcentages disponibles (min 80k FCFA, >=500pts)
  const getAvailableDiscounts = () => {
    if (points < 500 || totalFCFA <= 80000) return [0];

    const discounts = [];
    for (let p = 0.5; p <= maxPercent; p += 0.5) {
      discounts.push(p);
    }
    return [0, ...discounts];
  };

  const availableDiscounts = getAvailableDiscounts();
  const finalTotal = total * (1 - (selectedDiscount / 100));

  const handleOrder = async () => {
    if (!user) {
      Alert.alert(
        'Connexion requise',
        'Veuillez vous connecter pour passer une commande.',
        [
          { text: 'Annuler', style: 'cancel' },
          { text: 'Se connecter', onPress: () => router.push('/profil') }
        ]
      );
      return;
    }

    setOrdering(true);
    const result = await placeOrder({}, selectedDiscount);
    setOrdering(false);

    if (result.success) {
      if (selectedDiscount > 0) {
        const deductPts = Math.round(selectedDiscount * 1000);
        await updatePoints(user.uid, -deductPts);
        await loadPoints();
        Toast.show({
          type: 'success',
          text1: 'Commande confirmée !',
          text2: `✅ ${deductPts} pts AfriCart déduits`,
        });
      } else {
        Toast.show({
          type: 'success',
          text1: 'Commande confirmée !',
          text2: 'Enregistrée avec succès',
        });
      }
      router.push('/archives');
    } else {
      Toast.show({
        type: 'error',
        text1: 'Erreur',
        text2: result.error || 'Une erreur est survenue',
      });
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Mon Panier</Text>
        <Text style={styles.headerSubtitle}>
          {cart.length} {cart.length === 1 ? 'article' : 'articles'}
        </Text>
      </View>

      {cart.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>🛒</Text>
          <Text style={styles.emptyText}>Votre panier est vide</Text>
          <TouchableOpacity
            style={styles.shopButton}
            onPress={() => router.push('/produits')}
          >
            <Text style={styles.shopButtonText}>Voir les produits</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <FlatList
            data={cart}
            keyExtractor={(item) => item.uniqueId || item.id}
            renderItem={({ item }) => <CartItem item={item} />}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
          />

          <View style={styles.footer}>
            {/* AfriCart Loyalty Points UI */}
{points >= 500 && totalFCFA > 80000 && (

              <View style={styles.africartSection}>
                <Text style={styles.africartTitle}>💳 AfriCart (Solde: {points} pts)</Text>
                <Text style={styles.africartSubtitle}>Choisissez votre pourcentage de réduction :</Text>

                <View style={styles.discountRow}>
                  {availableDiscounts.map((discount, index) => (
                    <TouchableOpacity
                      key={index}
                      style={[
                        styles.discountBadge,
                        selectedDiscount === discount && styles.discountBadgeActive
                      ]}
                      onPress={() => setSelectedDiscount(discount)}
                    >
                      <Text style={[
                        styles.discountText,
                        selectedDiscount === discount && styles.discountTextActive
                      ]}>
                        {discount === 0 ? 'Aucun' : `${discount}%`}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                {selectedDiscount > 0 && (
                  <Text style={styles.discountAlert}>
                    ⚠️ Attention : Valider cette commande réinitialisera votre solde AfriCart.
                  </Text>
                )}
              </View>
            )}

            <View style={styles.totalContainer}>
              <View>
                <Text style={styles.totalLabel}>Total</Text>
                <Text style={styles.fcfaText}>{Math.round(totalFCFA).toLocaleString()} FCFA</Text>
                {selectedDiscount > 0 && (
                  <Text style={styles.originalTotalText}>{Math.round(total).toLocaleString()} FCFA</Text>
                )}
              </View>
              <Text style={styles.totalPrice}>{Math.round(finalTotal).toLocaleString()} FCFA</Text>
            </View>

            <TouchableOpacity
              style={[styles.orderButton, ordering && styles.orderButtonDisabled]}
              onPress={handleOrder}
              disabled={ordering}
            >
              {ordering ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.orderButtonText}>Commander</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.clearButton}
              onPress={() => {
                Alert.alert(
                  'Vider le panier ?',
                  'Êtes-vous sûr de vouloir retirer tous les articles ?',
                  [
                    { text: 'Annuler', style: 'cancel' },
                    { text: 'Vider', style: 'destructive', onPress: clearCart }
                  ]
                );
              }}
            >
              <Text style={styles.clearButtonText}>Vider le panier</Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  header: {
    backgroundColor: '#DC2626',
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 4,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 18,
    color: '#6B7280',
    marginBottom: 24,
  },
  shopButton: {
    backgroundColor: '#DC2626',
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 12,
  },
  shopButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  list: {
    paddingBottom: 8,
  },
  footer: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  totalContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  totalLabel: {
    fontSize: 18,
    color: '#1F2937',
    fontWeight: '600',
  },
  totalPrice: {
    fontSize: 24,
    color: '#DC2626',
    fontWeight: 'bold',
  },
  orderButton: {
    backgroundColor: '#DC2626',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  orderButtonDisabled: {
    opacity: 0.7,
  },
  orderButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  clearButton: {
    alignItems: 'center',
    padding: 8,
  },
  clearButtonText: {
    color: '#6B7280',
    fontSize: 14,
  },
  africartSection: {
    backgroundColor: '#FFFBEB',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  africartTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#92400E',
    marginBottom: 4,
  },
  africartSubtitle: {
    fontSize: 12,
    color: '#B45309',
    marginBottom: 12,
  },
  discountRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#FDE68A',
    paddingBottom: 12,
    marginBottom: 8,
  },
  discountBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  discountBadgeActive: {
    backgroundColor: '#DC2626',
    borderColor: '#DC2626',
  },
  discountText: {
    fontSize: 14,
    color: '#4B5563',
    fontWeight: '600',
  },
  discountTextActive: {
    color: '#FFFFFF',
  },
  discountAlert: {
    fontSize: 12,
    color: '#DC2626',
    fontStyle: 'italic',
    marginTop: 4,
  },
  originalTotalText: {
    fontSize: 14,
    color: '#9CA3AF',
    textDecorationLine: 'line-through',
    marginTop: 2,
  },
});
