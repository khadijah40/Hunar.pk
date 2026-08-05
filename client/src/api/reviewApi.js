import axiosInstance from './axiosInstance';

// ── Reviews ───────────────────────────────────────────────────────

export const getProductReviewsApi = async (productId) => {
  const { data } = await axiosInstance.get(`/products/${productId}/reviews`);
  return data.data; // { reviews, average, count }
};

export const createReviewApi = async (payload) => {
  const { data } = await axiosInstance.post('/reviews', payload);
  return data.data;
};

export const updateReviewApi = async (reviewId, payload) => {
  const { data } = await axiosInstance.put(`/reviews/${reviewId}`, payload);
  return data.data;
};

export const deleteReviewApi = async (reviewId) => {
  const { data } = await axiosInstance.delete(`/reviews/${reviewId}`);
  return data.data;
};
