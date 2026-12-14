import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const { user } = useAuth();
  const [cart, setCart] = useState({
    items: [],
    subtotal: 0,
    discount: 0,
    shippingCharge: 0,
    taxAmount: 0,
    totalAmount: 0,
    couponCode: null,
    freeShippingThreshold: 999,
  });
  const [cartLoading, setCartLoading] = useState(false);

  const fetchCart = useCallback(async () => {
    try {
      const res = await api.get('/cart');
      setCart(res.data.data);
    } catch {
      // Keep default empty cart
    }
  }, []);

  useEffect(() => {
    fetchCart();
  }, [fetchCart, user?._id]);

  const addToCart = async (productId, variantId = null, quantity = 1) => {
    setCartLoading(true);
    try {
      const res = await api.post('/cart/items', { productId, variantId, quantity });
      setCart(res.data.data);
      return res.data;
    } finally {
      setCartLoading(false);
    }
  };

  const updateItem = async (itemId, updates) => {
    setCartLoading(true);
    try {
      const res = await api.put(`/cart/items/${itemId}`, updates);
      setCart(res.data.data);
    } finally {
      setCartLoading(false);
    }
  };

  const removeItem = async (itemId) => {
    setCartLoading(true);
    try {
      const res = await api.delete(`/cart/items/${itemId}`);
      setCart(res.data.data);
    } finally {
      setCartLoading(false);
    }
  };

  const applyCoupon = async (code) => {
    const res = await api.post('/cart/coupon', { code });
    setCart(res.data.data);
    return res.data;
  };

  const removeCoupon = async () => {
    const res = await api.delete('/cart/coupon');
    setCart(res.data.data);
  };

  const itemCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        itemCount,
        cartLoading,
        fetchCart,
        addToCart,
        updateItem,
        removeItem,
        applyCoupon,
        removeCoupon,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
