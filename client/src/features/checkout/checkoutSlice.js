import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { createOrderApi } from '../../api/orderApi';

const initialState = {
  currentOrder: null,
  loading: false,
  error: null,
  success: false,
  // Address form fields
  address: {
    fullName: '',
    phone: '',
    street: '',
    city: '',
    province: '',
    postalCode: '',
    instructions: '',
  },
  paymentMethod: 'cod',
};

// ── Async Thunks ──────────────────────────────────────────────

export const placeOrder = createAsyncThunk(
  'checkout/placeOrder',
  async (orderData, { rejectWithValue }) => {
    try {
      return await createOrderApi(orderData);
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || 'Failed to place order'
      );
    }
  }
);

// ── Slice ──────────────────────────────────────────────────────

const checkoutSlice = createSlice({
  name: 'checkout',
  initialState,
  reducers: {
    updateAddress: (state, action) => {
      state.address = { ...state.address, ...action.payload };
    },
    setPaymentMethod: (state, action) => {
      state.paymentMethod = action.payload;
    },
    resetCheckout: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      .addCase(placeOrder.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(placeOrder.fulfilled, (state, action) => {
        state.loading = false;
        state.currentOrder = action.payload;
        state.success = true;
      })
      .addCase(placeOrder.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.success = false;
      });
  },
});

export const { updateAddress, setPaymentMethod, resetCheckout } =
  checkoutSlice.actions;
export default checkoutSlice.reducer;
