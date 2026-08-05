import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import {
  ChevronLeft,
  Inbox,
  MessageSquare,
  Search,
  Send,
  ShieldAlert,
} from 'lucide-react';
import {
  getConversationsApi,
  getMessagesApi,
  sendMessageApi,
  getConversationMessagesApi,
  sendConversationMessageApi,
} from '../../api/chatApi';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import useChatUnread from './useChatUnread';

// Polling keeps the chat near-real-time without any third-party service
// (no Socket.IO) — the vite /api proxy and plain HTTP are all we need.
const LIST_POLL_MS = 20000; // conversation list
const THREAD_POLL_MS = 3000; // open thread

const formatTime = (iso) =>
  new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const formatDay = (iso) => {
  const d = new Date(iso);
  const today = new Date();
  return d.toDateString() === today.toDateString() ? '' : d.toLocaleDateString([], { month: 'short', day: 'numeric' });
};

// ── One row in the conversation list ───────────────────────────────
const ConversationRow = ({ conv, active, onClick }) => {
  const { counterparty, orderNumber, unread, lastMessage } = conv;
  const initial = (counterparty.name || '?').charAt(0).toUpperCase();
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex items-start gap-3 px-3 py-2.5 rounded-xl text-left transition-all active:scale-[0.98] ${
        active ? 'bg-primary-50 ring-1 ring-primary-200' : 'hover:bg-gray-50'
      }`}
    >
      <span
        className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm shrink-0 ${
          active ? 'bg-primary-100 text-primary-700' : 'bg-gray-100 text-gray-500'
        }`}
      >
        {initial}
      </span>
      <span className="flex-1 min-w-0">
        <span className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-gray-900 truncate">{counterparty.name}</span>
          {unread > 0 && (
            <span className="w-5 h-5 bg-primary-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center shrink-0">
              {unread > 99 ? '99+' : unread}
            </span>
          )}
        </span>
        <span className="block text-xs text-gray-500 truncate">
          {conv.conversationId || conv.type === 'direct'
            ? 'Direct message'
            : orderNumber
              ? `Order ${orderNumber}`
              : 'Order chat'}
        </span>
        <span
          className={`block text-xs truncate mt-0.5 ${
            lastMessage ? 'text-gray-400' : 'text-gray-300 italic'
          }`}
        >
          {lastMessage ? lastMessage.content : 'No messages yet'}
        </span>
      </span>
    </button>
  );
};

// ── One chat bubble ────────────────────────────────────────────────
const MessageBubble = ({ message }) => {
  const { user } = useSelector((state) => state.auth);
  const mine = String(message.sender.id) === String(user?._id);
  const dayLabel = formatDay(message.createdAt);
  const timeLabel = formatTime(message.createdAt);

  return (
    <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[80%] sm:max-w-[70%] px-3.5 py-2 rounded-2xl text-sm shadow-sm animate-fade-up ${
          mine
            ? 'bg-primary-500 text-white rounded-br-md'
            : 'bg-white text-gray-800 border border-gray-100 rounded-bl-md'
        }`}
      >
        <p className="whitespace-pre-wrap break-words">{message.content}</p>
        {message.isFlagged && !mine && (
          <span className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-amber-500">
            <ShieldAlert className="w-3 h-3" /> Contact info filtered
          </span>
        )}
        <p className={`mt-1 text-[10px] ${mine ? 'text-primary-100' : 'text-gray-400'}`}>
          {dayLabel ? `${dayLabel} ` : ''}
          {timeLabel}
        </p>
      </div>
    </div>
  );
};

// ── Reusable chat page (customer /messages, vendor /vendor/messages) ─
const MessagesPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useSelector((state) => state.auth);
  const isVendor = user?.role === 'vendor';
  const basePath = isVendor ? '/vendor/messages' : '/messages';

  const [conversations, setConversations] = useState([]);
  const [loadingConv, setLoadingConv] = useState(true);
  const [filter, setFilter] = useState('');

  const [active, setActive] = useState(null); // { orderId, orderNumber, orderStatus, counterparty }
  const [messages, setMessages] = useState([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [sending, setSending] = useState(false);
  const [draft, setDraft] = useState('');

  const [mobileThread, setMobileThread] = useState(false);

  const scrollRef = useRef(null);
  const activeRef = useRef(active);
  activeRef.current = active;

  const { refresh: refreshUnread } = useChatUnread();

  // ── Conversation list ────────────────────────────────────────────
  const loadConversations = useCallback(async () => {
    try {
      const data = await getConversationsApi();
      setConversations(data || []);
    } catch {
      // Transient — keep showing the previous list.
    } finally {
      setLoadingConv(false);
    }
  }, []);

  const openThread = useCallback(
    (conv) => {
      if (!conv) return;
      const isDirect = conv.conversationId || conv.type === 'direct';
      setActive({
        conversationId: isDirect ? conv.conversationId : null,
        orderId: isDirect ? null : conv.orderId,
        orderNumber: conv.orderNumber || null,
        orderStatus: conv.orderStatus || null,
        counterparty: conv.counterparty || { id: null, name: 'Chat' },
      });
      setMobileThread(true);
      const withId = conv.counterparty?.id;
      navigate(
        isDirect
          ? `${basePath}?conv=${conv.conversationId}${withId ? `&with=${withId}` : ''}&name=${encodeURIComponent(conv.counterparty?.name || 'Chat')}`
          : `${basePath}?order=${conv.orderId}${withId ? `&with=${withId}` : ''}`,
        { replace: true }
      );
    },
    [basePath, navigate]
  );

  useEffect(() => {
    loadConversations();
    const id = setInterval(loadConversations, LIST_POLL_MS);
    return () => clearInterval(id);
  }, [loadConversations]);

  // Deep-link: ?order= / ?conv= (+ &with=&name=) from the order pages or the
  // vendor profile "Message this vendor" button → open that thread.
  const didOpen = useRef(false);
  useEffect(() => {
    if (loadingConv || didOpen.current) return;
    const convParam = searchParams.get('conv');
    const orderParam = searchParams.get('order');
    if (!convParam && !orderParam) return;
    didOpen.current = true;
    const withParam = searchParams.get('with');
    const nameParam = searchParams.get('name');

    if (convParam) {
      const match = conversations.find(
        (c) =>
          c.conversationId === convParam &&
          (!withParam || c.counterparty.id === withParam)
      );
      if (match) {
        openThread(match);
      } else {
        // Brand-new direct thread that hasn't appeared in the list yet.
        setActive({
          conversationId: convParam,
          orderId: null,
          orderNumber: null,
          orderStatus: null,
          counterparty: { id: withParam || null, name: nameParam || 'Direct message' },
        });
        setMobileThread(true);
      }
      return;
    }

    const match = conversations.find(
      (c) => c.orderId === orderParam && (!withParam || c.counterparty.id === withParam)
    );
    if (match) {
      openThread(match);
    } else {
      // Brand-new thread that hasn't appeared in the list yet.
      setActive({
        conversationId: null,
        orderId: orderParam,
        orderNumber: null,
        orderStatus: null,
        counterparty: { id: withParam || null, name: nameParam || 'Order chat' },
      });
      setMobileThread(true);
    }
  }, [loadingConv, conversations, searchParams, openThread]);

  // ── Active thread ────────────────────────────────────────────────
  const loadMessages = useCallback(
    async (conv) => {
      const convId = conv?.conversationId;
      if (!convId && !conv?.orderId) return;
      setLoadingMsgs(true);
      try {
        const data = convId
          ? await getConversationMessagesApi(convId)
          : await getMessagesApi(conv.orderId);
        setMessages(data.messages || []);
        if (data.orderNumber) {
          setActive((a) =>
            a && a.orderId === conv.orderId && a.orderNumber !== data.orderNumber
              ? { ...a, orderNumber: data.orderNumber }
              : a
          );
        }
        refreshUnread();
      } catch {
        // Leave the current messages on transient errors.
      } finally {
        setLoadingMsgs(false);
      }
    },
    [refreshUnread]
  );

  useEffect(() => {
    if (!active) return;
    loadMessages(active);
    const id = setInterval(() => loadMessages(activeRef.current), THREAD_POLL_MS);
    return () => clearInterval(id);
  }, [active, loadMessages]);

  // Auto-scroll to the newest message.
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, active]);

  // ── Send ─────────────────────────────────────────────────────────
  const handleSend = async (e) => {
    e.preventDefault();
    const content = draft.trim();
    if (!content || !active) return;
    setSending(true);
    try {
      if (active.conversationId) {
        await sendConversationMessageApi(active.conversationId, content);
      } else {
        await sendMessageApi(active.orderId, { content, receiver: active.counterparty?.id });
      }
      setDraft('');
      loadMessages(active);
      loadConversations();
      refreshUnread();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not send the message. Please try again.');
    } finally {
      setSending(false);
    }
  };

  // Client-side filter of the conversation list ("contact filtering").
  const q = filter.trim().toLowerCase();
  const visible = conversations.filter(
    (c) =>
      !q ||
      (c.counterparty?.name || '').toLowerCase().includes(q) ||
      String(c.orderNumber || '').toLowerCase().includes(q)
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="mb-5">
        <h1 className="font-heading text-2xl font-bold text-gray-900 flex items-center gap-2">
          <MessageSquare className="w-7 h-7 text-primary-600" />
          Messages
        </h1>
        <p className="text-gray-500 mt-1 text-sm">
          Chat with the people involved in your orders.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="grid md:grid-cols-[320px_1fr] h-[calc(100vh-320px)] min-h-[520px]">
          {/* ── Conversation list ── */}
          <aside className={`${mobileThread ? 'hidden' : 'flex'} md:flex flex-col border-r border-gray-100`}>
            <div className="p-3 border-b border-gray-100">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  placeholder="Filter by person or order…"
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-transparent"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {loadingConv ? (
                <div className="flex justify-center py-10">
                  <LoadingSpinner size="sm" />
                </div>
              ) : visible.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-gray-400 px-4 text-center">
                  <Inbox className="w-8 h-8 mb-2" />
                  <p className="text-sm">{q ? 'No conversations match your filter.' : 'No conversations yet.'}</p>
                  {!q && <p className="text-xs mt-1">Message a vendor or order something to start a chat.</p>}
                </div>
              ) : (
                visible.map((c) => {
                  const isDirect = c.conversationId || c.type === 'direct';
                  const threadKey = isDirect ? c.conversationId : c.orderId;
                  return (
                    <ConversationRow
                      key={`${isDirect ? 'conv' : 'order'}-${threadKey}-${c.counterparty.id}`}
                      conv={c}
                      active={Boolean(active) && (isDirect ? active.conversationId === c.conversationId : active.orderId === c.orderId)}
                      onClick={() => openThread(c)}
                    />
                  );
                })
              )}
            </div>
          </aside>

          {/* ── Thread ── */}
          <section className={`${mobileThread ? 'flex' : 'hidden'} md:flex flex-col bg-gray-50/40`}>
            {active ? (
              <>
                <div className="px-4 py-3 border-b border-gray-100 bg-white flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMobileThread(false)}
                    className="md:hidden p-1.5 -ml-1.5 rounded-lg text-gray-500 hover:bg-gray-100"
                    aria-label="Back to conversations"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">
                      {active.counterparty.name}
                    </p>
                    <p className="text-xs text-gray-500 truncate">
                      {active.orderNumber
                        ? `Order ${active.orderNumber}`
                        : active.conversationId
                          ? 'Direct message'
                          : 'Order chat'}
                    </p>
                  </div>
                  {isVendor ? (
                    <Link to="/vendor/orders" className="text-xs font-medium text-primary-600 hover:text-primary-700 shrink-0">
                      View orders
                    </Link>
                  ) : (
                    active.orderId && (
                      <Link to={`/orders/${active.orderId}`} className="text-xs font-medium text-primary-600 hover:text-primary-700 shrink-0">
                        View order
                      </Link>
                    )
                  )}
                </div>

                <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
                  {loadingMsgs && messages.length === 0 ? (
                    <div className="flex justify-center py-10">
                      <LoadingSpinner size="sm" />
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-gray-400 text-center px-4">
                      <MessageSquare className="w-8 h-8 mb-2" />
                      <p className="text-sm">No messages yet.</p>
                      <p className="text-xs mt-1">Say hello — your conversation appears here.</p>
                    </div>
                  ) : (
                    messages.map((m) => <MessageBubble key={m._id} message={m} />)
                  )}
                </div>

                <form onSubmit={handleSend} className="p-3 border-t border-gray-100 bg-white">
                  <div className="flex items-end gap-2">
                    <textarea
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSend(e);
                        }
                      }}
                      rows={1}
                      maxLength={2000}
                      placeholder="Type a message…"
                      className="flex-1 resize-none px-3.5 py-2.5 text-sm rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-transparent max-h-32"
                    />
                    <button
                      type="submit"
                      disabled={sending || !draft.trim()}
                      className="shrink-0 inline-flex items-center justify-center w-10 h-10 rounded-lg bg-primary-500 text-white hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      aria-label="Send message"
                    >
                      {sending ? (
                        <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  <p className="text-[11px] text-gray-400 mt-1.5 px-1">
                    Phone numbers, emails and links are filtered for safety and reviewed by our team.
                  </p>
                </form>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-gray-400 px-4">
                <MessageSquare className="w-10 h-10 mb-3" />
                <p className="text-sm font-medium text-gray-500">Select a conversation</p>
                <p className="text-xs mt-1 text-center">Pick a conversation on the left to see its messages.</p>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

export default MessagesPage;
