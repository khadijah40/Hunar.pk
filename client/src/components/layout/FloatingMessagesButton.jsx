import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { MessageSquare } from 'lucide-react';
import useChatUnread from '../../features/chat/useChatUnread';

// Persistent "Messages" button, fixed to the bottom-right corner so it stays
// constant across the storefront. Rendered in PublicLayout. Shows for everyone
// so it's always findable; each role lands on their own messages page and
// guests are sent to login.
const FloatingMessagesButton = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const { count: unreadChatCount } = useChatUnread();

  // Riders have no chat in this app — hide the button for them.
  if (isAuthenticated && user?.role === 'rider') return null;

  const handleClick = () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (user.role === 'vendor') navigate('/vendor/messages');
    else if (user.role === 'admin') navigate('/admin/messages');
    else navigate('/messages');
  };

  return (
    <button
      onClick={handleClick}
      aria-label="Messages"
      title="Messages"
      className="fixed bottom-24 right-6 z-40 flex items-center gap-2 rounded-full bg-gradient-to-r from-primary-500 to-primary-700 hover:from-primary-600 hover:to-primary-800 text-white shadow-lg hover:shadow-xl hover:scale-105 active:scale-95 transition-all px-3.5 py-3.5 group"
    >
      <MessageSquare className="w-5 h-5" />
      <span className="hidden sm:inline text-sm font-semibold pr-1">Messages</span>
      {unreadChatCount > 0 && (
        <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow ring-2 ring-white">
          {unreadChatCount > 99 ? '99+' : unreadChatCount}
        </span>
      )}
    </button>
  );
};

export default FloatingMessagesButton;
