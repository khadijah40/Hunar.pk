import axiosInstance from './axiosInstance';

// Phase 3 — vendor order management (requires a logged-in vendor).

export const getVendorOrdersApi = async (params = {}) => {
  const { data } = await axiosInstance.get('/vendor/orders', { params });
  return data.data; // { vendorOrders, pagination }
};

export const getVendorOrderApi = async (id) => {
  const { data } = await axiosInstance.get(`/vendor/orders/${id}`);
  return data.data;
};

export const acceptVendorOrderApi = async (id) => {
  const { data } = await axiosInstance.post(`/vendor/orders/${id}/accept`);
  return data.data;
};

export const rejectVendorOrderApi = async (id, reason) => {
  const { data } = await axiosInstance.post(`/vendor/orders/${id}/reject`, { reason });
  return data.data;
};

export const markPreparingVendorOrderApi = async (id) => {
  const { data } = await axiosInstance.post(`/vendor/orders/${id}/preparing`);
  return data.data;
};

export const markReadyVendorOrderApi = async (id) => {
  const { data } = await axiosInstance.post(`/vendor/orders/${id}/ready`);
  return data.data;
};
