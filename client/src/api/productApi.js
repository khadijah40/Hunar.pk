import axiosInstance from './axiosInstance';

export const getProductsApi = async (params = {}) => {
  const { data } = await axiosInstance.get('/products', { params });
  return data.data;
};

export const getProductApi = async (id) => {
  const { data } = await axiosInstance.get(`/products/${id}`);
  return data.data;
};

export const getVendorProductsApi = async (vendorId, params = {}) => {
  const { data } = await axiosInstance.get(`/products/vendor/${vendorId}`, { params });
  return data.data;
};

export const createProductApi = async (productData) => {
  const { data } = await axiosInstance.post('/products', productData);
  return data.data;
};

export const updateProductApi = async (id, productData) => {
  const { data } = await axiosInstance.put(`/products/${id}`, productData);
  return data.data;
};

export const deleteProductApi = async (id) => {
  const { data } = await axiosInstance.delete(`/products/${id}`);
  return data;
};

export const uploadProductImagesApi = async (id, files) => {
  const formData = new FormData();
  Array.from(files).forEach((file) => formData.append('images', file));
  const { data } = await axiosInstance.post(`/products/${id}/images`, formData);
  return data.data;
};

export const uploadProductVideoApi = async (id, file) => {
  const formData = new FormData();
  formData.append('video', file);
  const { data } = await axiosInstance.post(`/products/${id}/video`, formData);
  return data.data;
};
