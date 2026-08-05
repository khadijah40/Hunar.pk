import axiosInstance from './axiosInstance';

export const getCartApi = async () => {
  const { data } = await axiosInstance.get('/cart');
  return data.data;
};

export const addToCartApi = async (productId, quantity = 1) => {
  const { data } = await axiosInstance.post('/cart', { productId, quantity });
  return data.data;
};

export const updateCartItemApi = async (productId, quantity) => {
  const { data } = await axiosInstance.put(`/cart/items/${productId}`, { quantity });
  return data.data;
};

export const removeCartItemApi = async (productId) => {
  const { data } = await axiosInstance.delete(`/cart/items/${productId}`);
  return data.data;
};

export const clearCartApi = async () => {
  const { data } = await axiosInstance.delete('/cart');
  return data.data;
};
