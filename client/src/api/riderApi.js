import axiosInstance from './axiosInstance';

// ── Rider's own account (requires a logged-in rider) ────────────────

export const getMyRiderProfileApi = async () => {
  const { data } = await axiosInstance.get('/rider/me');
  return data.data; // { profile }
};

export const createRiderProfileApi = async (payload) => {
  const { data } = await axiosInstance.post('/rider/me', payload);
  return data.data;
};

export const updateRiderProfileApi = async (payload) => {
  const { data } = await axiosInstance.put('/rider/me', payload);
  return data.data;
};

export const uploadRiderDocumentsApi = async (files) => {
  const formData = new FormData();
  Array.from(files).forEach((file) => formData.append('documents', file));
  const { data } = await axiosInstance.post('/rider/me/documents', formData);
  return data.data;
};

// ── Deliveries (requires an approved rider) ─────────────────────────

export const getAvailableDeliveriesApi = async (params = {}) => {
  const { data } = await axiosInstance.get('/rider/deliveries/available', { params });
  return data.data; // { deliveries, pagination }
};

export const getMyDeliveriesApi = async (params = {}) => {
  const { data } = await axiosInstance.get('/rider/deliveries', { params });
  return data.data; // { deliveries, pagination }
};

export const getDeliveryApi = async (id) => {
  const { data } = await axiosInstance.get(`/rider/deliveries/${id}`);
  return data.data;
};

export const claimDeliveryApi = async (id) => {
  const { data } = await axiosInstance.post(`/rider/deliveries/${id}/claim`);
  return data.data;
};

export const markPickedUpDeliveryApi = async (id) => {
  const { data } = await axiosInstance.post(`/rider/deliveries/${id}/picked-up`);
  return data.data;
};

export const markDeliveredDeliveryApi = async (id) => {
  const { data } = await axiosInstance.post(`/rider/deliveries/${id}/delivered`);
  return data.data;
};
