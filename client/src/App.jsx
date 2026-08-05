import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { Routes, Route, Navigate } from 'react-router-dom';
import { restoreSession } from './features/auth/authSlice';
import PublicLayout from './components/layout/PublicLayout';
import AdminLayout from './components/layout/AdminLayout';
import VendorLayout from './components/layout/VendorLayout';
import RiderLayout from './components/layout/RiderLayout';
import ProtectedRoute from './components/common/ProtectedRoute';
import ScrollManager from './components/common/ScrollManager';
import HomePage from './features/home/HomePage';
import LoginPage from './features/auth/LoginPage';
import RegisterPage from './features/auth/RegisterPage';
import ForgotPasswordPage from './features/auth/ForgotPasswordPage';
import ProductsPage from './features/products/ProductsPage';
import ProductDetailPage from './features/products/ProductDetailPage';
import VendorProfilePage from './features/vendors/VendorProfilePage';
import CartPage from './features/cart/CartPage';
import CheckoutPage from './features/checkout/CheckoutPage';
import OrderHistoryPage from './features/orders/OrderHistoryPage';
import OrderDetailPage from './features/orders/OrderDetailPage';
import OrderConfirmationPage from './features/orders/OrderConfirmationPage';
import WishlistPage from './features/wishlist/WishlistPage';
import AddressBookPage from './features/addresses/AddressBookPage';
import MessagesPage from './features/chat/MessagesPage';
import AdminMessagesPage from './features/admin/AdminMessagesPage';
import { WishlistProvider } from './features/wishlist/WishlistContext';
import VendorDashboardPage from './features/vendor/VendorDashboardPage';
import VendorSetupPage from './features/vendor/VendorSetupPage';
import VendorProductsPage from './features/vendor/VendorProductsPage';
import VendorProductFormPage from './features/vendor/VendorProductFormPage';
import VendorOrdersPage from './features/vendor/VendorOrdersPage';
import AdminDashboardPage from './features/admin/AdminDashboardPage';
import AdminAnalyticsPage from './features/admin/AdminAnalyticsPage';
import RiderDashboardPage from './features/rider/RiderDashboardPage';
import RiderSetupPage from './features/rider/RiderSetupPage';
import RiderDeliveriesPage from './features/rider/RiderDeliveriesPage';

const App = () => {
  const dispatch = useDispatch();

  // Restore the session on every page load (F5). If a valid httpOnly
  // refresh-token cookie exists, the user is silently logged back in and
  // protected routes stay accessible after a reload.
  useEffect(() => {
    dispatch(restoreSession());
  }, [dispatch]);

  return (
    <WishlistProvider>
      <ScrollManager />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/products/:id" element={<ProductDetailPage />} />
          <Route path="/vendors/:id" element={<VendorProfilePage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/orders" element={<OrderHistoryPage />} />
          <Route path="/orders/:id" element={<OrderDetailPage />} />
          <Route path="/order-confirmation/:id" element={<OrderConfirmationPage />} />
          <Route
            path="/wishlist"
            element={
              <ProtectedRoute roles={['customer']}>
                <WishlistPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/account/addresses"
            element={
              <ProtectedRoute roles={['customer']}>
                <AddressBookPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/messages"
            element={
              <ProtectedRoute roles={['customer']}>
                <MessagesPage />
              </ProtectedRoute>
            }
          />
        </Route>

      {/* Admin area — full-width panel, no public header/footer */}
      <Route element={<ProtectedRoute roles={['admin']}><AdminLayout /></ProtectedRoute>}>
        <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
        <Route path="/admin/analytics" element={<AdminAnalyticsPage />} />
        <Route path="/admin/messages" element={<AdminMessagesPage />} />
      </Route>

      {/* Vendor area — full-width panel, no public header/footer */}
      <Route element={<ProtectedRoute roles={['vendor']}><VendorLayout /></ProtectedRoute>}>
        <Route path="/vendor/dashboard" element={<VendorDashboardPage />} />
        <Route path="/vendor/orders" element={<VendorOrdersPage />} />
        <Route path="/vendor/messages" element={<MessagesPage />} />
        <Route path="/vendor/setup" element={<VendorSetupPage />} />
        <Route path="/vendor/products" element={<VendorProductsPage />} />
        <Route path="/vendor/products/new" element={<VendorProductFormPage />} />
        <Route path="/vendor/products/:id/edit" element={<VendorProductFormPage />} />
      </Route>

      {/* Rider area — full-width panel, no public header/footer */}
      <Route element={<ProtectedRoute roles={['rider']}><RiderLayout /></ProtectedRoute>}>
        <Route path="/rider/dashboard" element={<RiderDashboardPage />} />
        <Route path="/rider/deliveries" element={<RiderDeliveriesPage />} />
        <Route path="/rider/setup" element={<RiderSetupPage />} />
      </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </WishlistProvider>
  );
};

export default App;
