import axiosInstance from './axiosInstance';

export const createOrderApi = async (orderData) => {
  const { data } = await axiosInstance.post('/orders', orderData);
  return data.data;
};

export const getOrdersApi = async (params = {}) => {
  const { data } = await axiosInstance.get('/orders', { params });
  return data.data;
};

export const getOrderApi = async (id) => {
  const { data } = await axiosInstance.get(`/orders/${id}`);
  return data.data;
};

export const cancelOrderApi = async (id) => {
  const { data } = await axiosInstance.put(`/orders/${id}/cancel`);
  return data.data;
};
