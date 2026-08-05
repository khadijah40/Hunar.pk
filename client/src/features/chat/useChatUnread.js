import { useEffect, useState, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { getUnreadCountApi } from '../../api/chatApi';

// Unread chat count for header/sidebar badges. Polls every 30s and again on
// window focus so the badge is near-current without realtime infra. Exposes
// refresh() for an immediate re-check after sending/reading a message.
const POLL_MS = 30000;

const useChatUnread = () => {
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const [count, setCount] = useState(0);

  const refresh = useCallback(async () => {
    // Chat only exists for customers and vendors; admin review doesn't unread.
    if (!isAuthenticated || !user || (user.role !== 'customer' && user.role !== 'vendor')) {
      setCount(0);
      return;
    }
    try {
      const { count: c } = await getUnreadCountApi();
      setCount(c || 0);
    } catch {
      // Ignore transient network/refresh failures — the badge just stays.
    }
  }, [isAuthenticated, user]);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, POLL_MS);
    window.addEventListener('focus', refresh);
    return () => {
      clearInterval(id);
      window.removeEventListener('focus', refresh);
    };
  }, [refresh]);

  return { count, refresh };
};

export default useChatUnread;
