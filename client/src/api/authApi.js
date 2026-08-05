import axiosInstance from './axiosInstance';

export const loginApi = async (credentials) => {
  const { data } = await axiosInstance.post('/auth/login', credentials);
  return data.data;
};

export const registerApi = async (userData) => {
  const { data } = await axiosInstance.post('/auth/register', userData);
  return data.data;
};

export const logoutApi = async () => {
  const { data } = await axiosInstance.post('/auth/logout');
  return data;
};

export const refreshTokenApi = async () => {
  const { data } = await axiosInstance.post('/auth/refresh-token');
  return data.data;
};

export const forgotPasswordApi = async (email) => {
  const { data } = await axiosInstance.post('/auth/forgot-password', { email });
  return data;
};

export const resetPasswordApi = async (token, password) => {
  const { data } = await axiosInstance.post(`/auth/reset-password/${token}`, { password });
  return data;
};
