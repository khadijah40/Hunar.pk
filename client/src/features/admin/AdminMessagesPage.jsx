import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { CheckCircle, Inbox, MessageSquare, RefreshCw, ShieldAlert } from 'lucide-react';
import { getFlaggedMessagesApi, resolveFlaggedMessageApi } from '../../api/chatApi';
import LoadingSpinner from '../../components/common/LoadingSpinner';

// Admin review queue for chat messages where the contact filter caught a phone
// number, email or link. Only admins can see the original text.
const AdminMessagesPage = () => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getFlaggedMessagesApi();
      setMessages(data || []);
    } catch {
      toast.error('Could not load flagged messages');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleResolve = async (id) => {
    setBusyId(id);
    try {
      await resolveFlaggedMessageApi(id);
      toast.success('Flag cleared — message now shows normally');
      await load();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Could not resolve the message');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <MessageSquare className="w-6 h-6 text-primary-600" /> Chat Review
          </h1>
          <p className="text-gray-500 mt-1">
            Messages where the contact filter caught phone numbers, emails or links. Only admins see the original text.
          </p>
        </div>
        <button
          onClick={load}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-gray-600 hover:text-gray-900 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
        >
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      {loading ? (
        <LoadingSpinner text="Loading flagged messages..." />
      ) : messages.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-emerald-50 flex items-center justify-center mb-3">
            <Inbox className="w-7 h-7 text-emerald-600" />
          </div>
          <h3 className="font-semibold text-gray-900">Nothing flagged</h3>
          <p className="text-gray-500 mt-1 text-sm">
            All chat messages are clean right now.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {messages.map((m) => (
            <div
              key={m._id}
              className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                    <ShieldAlert className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">
                      {m.sender?.name || 'Unknown'}{' '}
                      <span className="text-gray-400 font-normal">→</span>{' '}
                      {m.receiver?.name || 'Unknown'}
                    </p>
                    <p className="text-xs text-gray-500">
                      Order {m.order?.orderNumber || '—'}
                      {m.order?.status ? ` · ${m.order.status}` : ''} ·{' '}
                      {new Date(m.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleResolve(m._id)}
                  disabled={busyId === m._id}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-emerald-700 hover:text-emerald-800 rounded-lg border border-emerald-200 hover:bg-emerald-50 disabled:opacity-50 transition-colors shrink-0"
                >
                  {busyId === m._id ? (
                    <span className="w-4 h-4 border-2 border-emerald-300 border-t-emerald-700 rounded-full animate-spin" />
                  ) : (
                    <CheckCircle className="w-4 h-4" />
                  )}
                  {busyId === m._id ? 'Clearing…' : 'Resolve'}
                </button>
              </div>

              <div className="mt-3 bg-red-50/60 border border-red-100 rounded-xl px-4 py-3">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-red-400 mb-1">
                  Original message (contact info removed for the other party)
                </p>
                <p className="text-sm text-gray-800 whitespace-pre-wrap break-words">
                  {m.content}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminMessagesPage;
