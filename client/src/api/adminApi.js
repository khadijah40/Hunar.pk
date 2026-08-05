import axiosInstance from './axiosInstance';

// ── Admin: analytics overview ───────────────────────────────────────

export const getAnalyticsApi = async () => {
  const { data } = await axiosInstance.get('/admin/analytics');
  return data.data; // { totals, ordersLast30Days, topVendors, recentOrders }
};

// ── Admin: vendor application management ───────────────────────────

export const getVendorApplicationsApi = async (params = {}) => {
  const { data } = await axiosInstance.get('/admin/vendors', { params });
  return data.data; // { vendors, counts, pagination }
};

export const approveVendorApi = async (id) => {
  const { data } = await axiosInstance.put(`/admin/vendors/${id}/approve`);
  return data.data;
};

export const rejectVendorApi = async (id, reason) => {
  const { data } = await axiosInstance.put(`/admin/vendors/${id}/reject`, { reason });
  return data.data;
};

export const suspendVendorApi = async (id) => {
  const { data } = await axiosInstance.put(`/admin/vendors/${id}/suspend`);
  return data.data;
};

// ── Admin: rider application management ────────────────────────────

export const getRiderApplicationsApi = async (params = {}) => {
  const { data } = await axiosInstance.get('/admin/riders', { params });
  return data.data; // { riders, counts, pagination }
};

export const approveRiderApi = async (id) => {
  const { data } = await axiosInstance.put(`/admin/riders/${id}/approve`);
  return data.data;
};

export const rejectRiderApi = async (id, reason) => {
  const { data } = await axiosInstance.put(`/admin/riders/${id}/reject`, { reason });
  return data.data;
};

export const suspendRiderApi = async (id) => {
  const { data } = await axiosInstance.put(`/admin/riders/${id}/suspend`);
  return data.data;
};
