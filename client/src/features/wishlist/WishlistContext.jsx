import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useSelector } from 'react-redux';
import {
  getWishlistApi,
  addToWishlistApi,
  removeFromWishlistApi,
} from '../../api/wishlistApi';

// Holds the current customer's wishlist product ids so every heart button
// (product cards, product detail) stays in sync without re-fetching.
const WishlistContext = createContext(null);

export const WishlistProvider = ({ children }) => {
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const [ids, setIds] = useState([]);
  const [loading, setLoading] = useState(false);

  const isCustomer = isAuthenticated && user?.role === 'customer';

  // Load ids once when a customer signs in; clear when they leave.
  useEffect(() => {
    if (!isCustomer) {
      setIds([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    getWishlistApi()
      .then((data) => {
        if (!cancelled) setIds(data.productIds || []);
      })
      .catch(() => {
        // Not authenticated / network hiccup — leave ids empty.
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isCustomer]);

  const toggle = useCallback(
    async (productId) => {
      const exists = ids.includes(productId);
      // Optimistic update, revert if the request fails.
      setIds((prev) =>
        exists
          ? prev.filter((id) => id !== productId)
          : [...prev, productId]
      );
      try {
        if (exists) {
          await removeFromWishlistApi(productId);
        } else {
          await addToWishlistApi(productId);
        }
        return true;
      } catch {
        setIds((prev) =>
          exists
            ? [...prev, productId]
            : prev.filter((id) => id !== productId)
        );
        return false;
      }
    },
    [ids]
  );

  const isWishlisted = useCallback(
    (productId) => ids.includes(productId),
    [ids]
  );

  return (
    <WishlistContext.Provider value={{ ids, loading, toggle, isWishlisted }}>
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => useContext(WishlistContext);
