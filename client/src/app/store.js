import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../features/auth/authSlice';
import cartReducer from '../features/cart/cartSlice';
import checkoutReducer from '../features/checkout/checkoutSlice';
import { injectStore } from '../api/axiosInstance';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    cart: cartReducer,
    checkout: checkoutReducer,
  },
  devTools: import.meta.env.DEV,
});

// Inject store into axios interceptor to avoid circular dependency
injectStore(store);
