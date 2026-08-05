import axiosInstance from './axiosInstance';

export const getVendorsApi = async (params = {}) => {
  const { data } = await axiosInstance.get('/vendors', { params });
  return data.data;
};

export const getTopVendorsApi = async () => {
  const { data } = await axiosInstance.get('/vendors/top');
  return data.data;
};

export const getVendorApi = async (id) => {
  const { data } = await axiosInstance.get(`/vendors/${id}`);
  return data.data;
};

// ── Vendor's own account (requires a logged-in vendor) ──────────────

export const getMyVendorProfileApi = async () => {
  const { data } = await axiosInstance.get('/vendor/me');
  return data.data; // { profile }
};

export const createVendorProfileApi = async (payload) => {
  const { data } = await axiosInstance.post('/vendor/me', payload);
  return data.data;
};

export const updateVendorProfileApi = async (payload) => {
  const { data } = await axiosInstance.put('/vendor/me', payload);
  return data.data;
};

export const uploadVendorDocumentsApi = async (files) => {
  const formData = new FormData();
  Array.from(files).forEach((file) => formData.append('documents', file));
  const { data } = await axiosInstance.post('/vendor/me/documents', formData);
  return data.data;
};

export const uploadVendorBrandingApi = async ({ logo, banner }) => {
  const formData = new FormData();
  if (logo) formData.append('logo', logo);
  if (banner) formData.append('banner', banner);
  const { data } = await axiosInstance.post('/vendor/me/branding', formData);
  return data.data;
};

// Vendor's own full catalog (includes inactive/unavailable products)
export const getMyProductsApi = async (params = {}) => {
  const { data } = await axiosInstance.get('/vendor/me/products', { params });
  return data.data;
};
