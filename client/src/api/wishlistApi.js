import axiosInstance from './axiosInstance';

// ── Wishlist ──────────────────────────────────────────────────────

export const getWishlistApi = async () => {
  const { data } = await axiosInstance.get('/wishlist');
  return data.data; // { products, productIds }
};

export const addToWishlistApi = async (productId) => {
  const { data } = await axiosInstance.post(`/wishlist/${productId}`);
  return data.data;
};

export const removeFromWishlistApi = async (productId) => {
  const { data } = await axiosInstance.delete(`/wishlist/${productId}`);
  return data.data;
};
