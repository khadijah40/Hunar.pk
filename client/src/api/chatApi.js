import axiosInstance from './axiosInstance';

// ── Order chat ─────────────────────────────────────────────────────

// List the user's conversations (one per order + counterparty).
export const getConversationsApi = async () => {
  const { data } = await axiosInstance.get('/chat/conversations');
  return data.data; // [{ orderId, orderNumber, orderStatus, counterparty:{id,name}, lastMessage, unread, updatedAt }]
};

// Full thread for one order. Marks the viewer's incoming messages as read.
export const getMessagesApi = async (orderId) => {
  const { data } = await axiosInstance.get(`/chat/orders/${orderId}/messages`);
  return data.data; // { orderId, orderNumber, messages: [...] }
};

export const sendMessageApi = async (orderId, payload) => {
  const { data } = await axiosInstance.post(`/chat/orders/${orderId}/messages`, payload);
  return data.data;
};

export const getUnreadCountApi = async () => {
  const { data } = await axiosInstance.get('/chat/unread-count');
  return data.data; // { count }
};

// ── Pre-order (direct) chat ────────────────────────────────────────

// Find-or-create a direct conversation with an approved vendor. Same pair
// always returns the same conversation.
export const startConversationApi = async (vendorId) => {
  const { data } = await axiosInstance.post('/chat/conversations', { vendorId });
  return data.data; // { conversationId, counterparty: { id, name } }
};

// Full thread for a direct conversation. Marks the viewer's incoming as read.
export const getConversationMessagesApi = async (conversationId) => {
  const { data } = await axiosInstance.get(
    `/chat/conversations/${conversationId}/messages`
  );
  return data.data; // { conversationId, counterparty, messages: [...] }
};

export const sendConversationMessageApi = async (conversationId, content) => {
  const { data } = await axiosInstance.post(
    `/chat/conversations/${conversationId}/messages`,
    { content }
  );
  return data.data;
};

// ── Admin flagged-message review ───────────────────────────────────

export const getFlaggedMessagesApi = async () => {
  const { data } = await axiosInstance.get('/admin/messages/flagged');
  return data.data;
};

export const resolveFlaggedMessageApi = async (messageId) => {
  const { data } = await axiosInstance.post(`/admin/messages/${messageId}/resolve`);
  return data.data;
};
