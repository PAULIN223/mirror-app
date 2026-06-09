import {
    addDoc,
    collection,
    doc,
    getDocs,
    onSnapshot,
    orderBy,
    query,
    serverTimestamp,
    updateDoc,
    where
} from 'firebase/firestore';
import { createContext, useContext, useEffect, useState } from 'react';
import { db } from '../../firebaseConfig';
import { useAuth } from './AuthContext';

const CartContext = createContext({});
const ADMIN_ID = 'admin';

export const useCart = () => useContext(CartContext);

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState([]);
  const { user } = useAuth();

  // Charger les commandes depuis Firestore
  useEffect(() => {
    if (!user) {
      setOrders([]);
      return;
    }

    const q = query(
      collection(db, 'orders'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const ordersData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setOrders(ordersData);
    });

    return unsubscribe;
  }, [user]);

  // Ajouter un produit au panier
  const addToCart = (product) => {
    setCart(prev => {
      const color = product.selectedColor ?? product.color ?? null;
      const size = product.selectedSize ?? product.size ?? null;
      const uniqueId = product.cartItemId || `${product.id}_${color || 'no-color'}_${size || 'no-size'}`;

      const existingItem = prev.find(item => item.uniqueId === uniqueId);

      if (existingItem) {
        return prev.map(item =>
          item.uniqueId === uniqueId
            ? { ...item, quantity: item.quantity + (product.quantity || 1) }
            : item
        );
      }
      return [
        ...prev,
        {
          ...product,
          selectedColor: color,
          selectedSize: size,
          color,
          size,
          quantity: product.quantity || 1,
          uniqueId
        }
      ];
    });
  };

  // Retirer un produit du panier
  const removeFromCart = (productId) => {
    setCart(prev => prev.filter(item => item.uniqueId !== productId));
  };

  // Modifier la quantité
  const updateQuantity = (productId, quantity) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart(prev =>
      prev.map(item =>
        item.uniqueId === productId
          ? { ...item, quantity }
          : item
      )
    );
  };

  // Vider le panier
  const clearCart = () => {
    setCart([]);
  };

  // Calculer le total
  const getTotal = () => {
    const parseCartPrice = (priceVal) => {
      if (!priceVal && priceVal !== 0) return 0;
      if (typeof priceVal === 'number') return priceVal;
      const strPrice = String(priceVal).replace(',', '.').replace(/[^0-9.]/g, '');
      return Number(strPrice) || 0;
    };

    const baseTotal = cart.reduce((sum, item) => sum + (parseCartPrice(item.price) * (item.quantity || 1)), 0);
    return baseTotal;
  };

  // Envoyer notification à l'admin
  const sendAdminNotification = async (order, user) => {
    try {
      // Compter le nombre d'articles
      const totalItems = order.items.reduce((sum, item) => sum + item.quantity, 0);

      // Créer un résumé de la commande
      const itemsSummary = order.items.map(item =>
        `- ${item.quantity}x ${item.title}${item.color ? ` (${item.color})` : ''}${item.size ? ` (${item.size})` : ''}`
      ).join('\n');

      // Ensure total is always a valid number
      const safeTotal = Math.max(0, Number(order.finalTotal || order.total || 0));
      const notification = {
        type: 'nouvelle_commande',
        orderId: order.id || '',
        userId: user.uid,
        userEmail: user.email || '',
        userName: user.displayName || user.email || 'Anonyme',
        total: safeTotal,
        itemsCount: totalItems,
        itemsSummary: itemsSummary,
        createdAt: new Date().toISOString(),
        read: false
      };

      console.log('Notification total:', safeTotal, 'order:', order.finalTotal, order.total);

      // Ajouter la notification
      await addDoc(collection(db, 'notifications'), notification);

      // Ajouter un message automatique dans le chat admin
      const chatId = `${user.uid}_${ADMIN_ID}`;
      await addDoc(collection(db, 'messages'), {
        text: `📦 Nouvelle commande passée ! Montant: ${Math.round(safeTotal).toLocaleString()} FCFA`,
        senderId: user.uid,
        senderEmail: user.email || 'Client',
        senderName: user.displayName || user.email?.split('@')[0] || 'Client',
        receiverId: ADMIN_ID,
        chatId,
        isFromAdmin: false,
        isFromUser: true,
        orderId: order.id || '',
        createdAt: new Date(),
        read: false
      });

      // Ajouter un message automatique à l'utilisateur pour paiement
      await sendOrderPaymentInstructions(order.id || '', user.uid);
    } catch (error) {
      console.error('Erreur notification admin:', error);
    }
  };

  const sendOrderPaymentInstructions = async (orderId, userId) => {
    if (!orderId || !userId) return;
    try {
      const chatId = [userId, ADMIN_ID].sort().join('_');
      const paymentPhone = '6xxxxxxxx';
      await addDoc(collection(db, 'messages'), {
        text: `📣 Votre commande #${orderId.slice(0, 8).toUpperCase()} est enregistrée. Veuillez envoyer l'argent au ${paymentPhone} avant que le vendeur confirme votre commande.`,
        senderId: ADMIN_ID,
        senderEmail: 'admin@support.com',
        senderName: 'Support AfriSale',
        receiverId: userId,
        chatId,
        isFromAdmin: true,
        isFromUser: false,
        orderId,
        createdAt: new Date(),
        read: false
      });
    } catch (error) {
      console.error('Erreur envoi instructions de paiement:', error);
    }
  };

  // Passer une commande
  const placeOrder = async (shippingDetails = {}, discountPercentage = 0) => {
    if (!user) {
      return { success: false, error: 'Utilisateur non connecté' };
    }

    if (cart.length === 0) {
      return { success: false, error: 'Panier vide' };
    }

    try {
      // Helper function to safely parse price strings like "45,99" or "45.99"
      const parsePrice = (priceVal) => {
        if (!priceVal && priceVal !== 0) return 0;
        if (typeof priceVal === 'number') return priceVal;
        const strPrice = String(priceVal).replace(',', '.').replace(/[^0-9.]/g, '');
        return Number(strPrice) || 0;
      };

      // Sanitize cart items - remove invalid items and ensure no undefined fields
      const validItems = cart
        .filter(item => item?.title && parsePrice(item?.price) > 0)
        .map(item => ({
          id: item.id ?? '',
          title: item.title ?? 'Produit inconnu',
          price: parsePrice(item.price),
          image: item.image ?? '',
          quantity: Number(item.quantity ?? 1),
          color: item.selectedColor ?? item.color ?? null,
          size: item.selectedSize ?? item.size ?? null,
          category: item.category ?? ''
        }));

      if (validItems.length === 0) {
        return { success: false, error: 'Aucun article valide dans le panier' };
      }

      const baseTotal = validItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
      const discountValue = baseTotal * (discountPercentage / 100);
      const finalTotal = baseTotal - discountValue;

      const order = {
        userId: user.uid,
        userEmail: user.email ?? '',
        userName: (user.displayName ?? '') || (user.email ?? 'Anonyme'),
        items: validItems,
        baseTotal: Math.max(0, Number(baseTotal)),
        discount: discountPercentage, // Store % directly for UI references if needed
        discountValue: discountValue, // The calculated reduction amount
        finalTotal: Math.max(0, Number(finalTotal)),
        status: 'en_attente',
        createdAt: serverTimestamp(),
        shippingInfo: shippingDetails
      };

      const userUpdates = {};
      if (user.firstPurchase) {
        userUpdates.firstPurchase = false;
      }

      if (Object.keys(userUpdates).length > 0) {
        await updateDoc(doc(db, 'users', user.uid), userUpdates);
      }

      console.log('Creating order:', order); // Debug log

      const orderDoc = await addDoc(collection(db, 'orders'), order);

      // Envoyer notification à l'admin
      await sendAdminNotification({ ...order, id: orderDoc.id }, user);

      clearCart();
      return { success: true, orderId: orderDoc.id };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  // Obtenir toutes les commandes (pour admin)
  const getAllOrders = async () => {
    try {
      const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      return [];
    }
  };

  // Mettre à jour le statut d'une commande (admin)
  const updateOrderStatus = async (orderId, status) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), { status });
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  return (
    <CartContext.Provider value={{
      cart,
      orders,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      getTotal,
      placeOrder,
      getAllOrders,
      updateOrderStatus
    }}>
      {children}
    </CartContext.Provider>
  );
};
