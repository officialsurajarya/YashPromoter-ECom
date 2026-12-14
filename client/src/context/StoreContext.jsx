import { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const StoreContext = createContext(null);

export const StoreProvider = ({ children }) => {
  const [storeData, setStoreData] = useState({
    settings: {
      storeName: 'YashPromoter',
      tagline: 'Precision Smartwatches, Audio & Everyday Tech',
      announcementText:
        'Free Express Shipping across India on orders above ₹999 • Use code NEXA10 for 10% off',
      announcementActive: true,
      supportEmail: 'support@yashpromoter.in',
      supportPhone: '+91 80 4568 9200',
      businessAddress: '42 Tech Park, Indiranagar, Bengaluru, Karnataka 560038, India',
    },
    banners: [],
    categories: [],
  });
  const [toast, setToast] = useState(null);

  useEffect(() => {
    api
      .get('/store/public')
      .then((res) => {
        if (res.data?.data) setStoreData(res.data.data);
      })
      .catch(() => {});
  }, []);

  const showToast = (message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => setToast(null), 3500);
  };

  const recordRecentlyViewed = (product) => {
    if (!product?._id) return;
    try {
      const raw = localStorage.getItem('nexapulse_recent');
      const list = raw ? JSON.parse(raw) : [];
      const filtered = list.filter((p) => p._id !== product._id);
      const updated = [
        {
          _id: product._id,
          name: product.name,
          slug: product.slug,
          sellingPrice: product.sellingPrice,
          mrp: product.mrp,
          discountPercent: product.discountPercent,
          images: product.images,
        },
        ...filtered,
      ].slice(0, 6);
      localStorage.setItem('nexapulse_recent', JSON.stringify(updated));
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <StoreContext.Provider value={{ ...storeData, toast, showToast, recordRecentlyViewed }}>
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => useContext(StoreContext);
