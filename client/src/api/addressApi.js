import axiosInstance from './axiosInstance';

// ── Saved addresses ───────────────────────────────────────────────

export const getAddressesApi = async () => {
  const { data } = await axiosInstance.get('/addresses');
  return data.data;
};

export const createAddressApi = async (payload) => {
  const { data } = await axiosInstance.post('/addresses', payload);
  return data.data;
};

export const updateAddressApi = async (id, payload) => {
  const { data } = await axiosInstance.put(`/addresses/${id}`, payload);
  return data.data;
};

export const deleteAddressApi = async (id) => {
  const { data } = await axiosInstance.delete(`/addresses/${id}`);
  return data.data;
};
