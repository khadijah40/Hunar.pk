import axiosInstance from './axiosInstance';

export const getCategoriesApi = async (params = {}) => {
  const { data } = await axiosInstance.get('/categories', { params });
  return data.data;
};

export const getCategoryApi = async (id) => {
  const { data } = await axiosInstance.get(`/categories/${id}`);
  return data.data;
};

export const createCategoryApi = async (categoryData) => {
  const { data } = await axiosInstance.post('/categories', categoryData);
  return data.data;
};

export const updateCategoryApi = async (id, categoryData) => {
  const { data } = await axiosInstance.put(`/categories/${id}`, categoryData);
  return data.data;
};

export const deleteCategoryApi = async (id) => {
  const { data } = await axiosInstance.delete(`/categories/${id}`);
  return data;
};
