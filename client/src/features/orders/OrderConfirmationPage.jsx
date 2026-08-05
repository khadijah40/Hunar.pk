import { useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { CheckCircle, ChevronRight, Package } from 'lucide-react';
import { getOrderApi } from '../../api/orderApi';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Button from '../../components/common/Button';
import { useState } from 'react';

const OrderConfirmationPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useSelector((state) => state.auth);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (!id) {
      navigate('/orders');
      return;
    }
    const fetchOrder = async () => {
      try {
        const data = await getOrderApi(id);
        setOrder(data);
      } catch {
        // Order fetch failed, just show generic success
      } finally {
        setLoading(false);
      }
    };
    fetchOrder();
  }, [id, navigate]);

  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-gray-50/60">
      <div className="max-w-lg mx-auto px-4 text-center">
        {/* Success animation */}
        <div className="w-20 h-20 mx-auto bg-green-100 rounded-full flex items-center justify-center mb-6 animate-bounce">
          <CheckCircle size={44} className="text-green-600" />
        </div>

        {loading ? (
          <LoadingSpinner size="md" text="Loading confirmation..." />
        ) : (
          <>
            <h1 className="font-heading text-3xl font-bold text-gray-900 mb-2">
              Order Placed! 🎉
            </h1>
            <p className="text-gray-500 mb-2">
              Your order has been placed successfully.
            </p>
            {order && (
              <p className="text-sm text-gray-400 mb-8">
                Order #{order.orderNumber} — Rs. {order.grandTotal?.toLocaleString()}
              </p>
            )}
            {!order && <div className="h-6 mb-8" />}

            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 mb-8 text-left">
              <h3 className="font-semibold text-gray-900 mb-3 text-sm">
                What happens next?
              </h3>
              <ol className="space-y-3 text-sm text-gray-600">
                <li className="flex items-start gap-3">
                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary-100 text-primary-700 text-xs font-bold shrink-0 mt-0.5">
                    1
                  </span>
                  <span>The vendor will review and accept your order</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary-100 text-primary-700 text-xs font-bold shrink-0 mt-0.5">
                    2
                  </span>
                  <span>Your items will be prepared fresh</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary-100 text-primary-700 text-xs font-bold shrink-0 mt-0.5">
                    3
                  </span>
                  <span>A rider will pick up and deliver to your address</span>
                </li>
              </ol>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link to={`/orders/${id}`}>
                <Button variant="outline">
                  <Package size={16} className="mr-1.5" />
                  View Order Details
                </Button>
              </Link>
              <Link to="/orders">
                <Button>
                  My Orders
                  <ChevronRight size={16} className="ml-1" />
                </Button>
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default OrderConfirmationPage;
