import { Image } from 'expo-image';
import { Minus, Plus, X } from 'lucide-react-native';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useCart } from '../context/CartContext';

const CartItem = ({ item }) => {
  const { updateQuantity, removeFromCart } = useCart();

  return (
    <View style={styles.container}>
      <Image
        source={item.image || 'https://via.placeholder.com/80'}
        style={styles.image}
        contentFit="cover"
        transition={200}
      />
      <View style={styles.content}>
        <Text style={styles.title} numberOfLines={2}>{item.title}</Text>

        {item.color && (
          <View style={styles.colorContainer}>
            <Text style={styles.colorLabel}>Couleur:</Text>
            <Text style={styles.colorValue}>{item.color}</Text>
          </View>
        )}

        {item.size && (
          <View style={styles.sizeContainer}>
            <Text style={styles.sizeLabel}>Taille:</Text>
            <Text style={styles.sizeValue}>{item.size}</Text>
          </View>
        )}

        <Text style={styles.price}>{Math.round(item.price).toLocaleString()} FCFA</Text>

        <View style={styles.quantityContainer}>
          <TouchableOpacity
            style={styles.quantityButton}
            onPress={() => updateQuantity(item.uniqueId || item.id, item.quantity - 1)}
          >
            <Minus color="#111827" size={16} />
          </TouchableOpacity>

          <Text style={styles.quantity}>{item.quantity}</Text>

          <TouchableOpacity
            style={styles.quantityButton}
            onPress={() => updateQuantity(item.uniqueId || item.id, item.quantity + 1)}
          >
            <Plus color="#111827" size={16} />
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity
        style={styles.removeButton}
        onPress={() => removeFromCart(item.uniqueId || item.id)}
      >
        <X color="#6B7280" size={16} />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginVertical: 8,
    marginHorizontal: 4,
    padding: 12,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  image: {
    width: 90,
    height: 90,
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
  },
  content: {
    flex: 1,
    marginLeft: 16,
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
    paddingRight: 24, // Pour éviter le bouton X
  },
  colorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  colorLabel: {
    fontSize: 12,
    color: '#6B7280',
  },
  colorValue: {
    fontSize: 12,
    color: '#374151',
    fontWeight: '600',
    marginLeft: 4,
  },
  sizeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  sizeLabel: {
    fontSize: 12,
    color: '#6B7280',
  },
  sizeValue: {
    fontSize: 12,
    color: '#374151',
    fontWeight: '600',
    marginLeft: 4,
  },
  price: {
    fontSize: 16,
    fontWeight: '900',
    color: '#DC2626',
    marginTop: 4,
  },
  quantityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    backgroundColor: '#F9FAFB',
    borderRadius: 20,
    alignSelf: 'flex-start',
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  quantityButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  quantityButtonText: {
    color: '#111827',
    fontSize: 16,
    fontWeight: 'bold',
  },
  quantity: {
    marginHorizontal: 16,
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  removeButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeButtonText: {
    color: '#6B7280',
    fontSize: 14,
    fontWeight: 'bold',
  },
});

export default CartItem;
