import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import {
  getCartApi,
  addToCartApi,
  updateCartItemApi,
  removeCartItemApi,
  clearCartApi,
} from '../../api/cartApi';

const initialState = {
  items: [],
  loading: false,
  error: null,
  itemCount: 0,
  subtotal: 0,
};

// ── Async Thunks ──────────────────────────────────────────────

export const fetchCart = createAsyncThunk(
  'cart/fetchCart',
  async (_, { rejectWithValue }) => {
    try {
      return await getCartApi();
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || 'Failed to load cart'
      );
    }
  }
);

export const addToCart = createAsyncThunk(
  'cart/addToCart',
  async ({ productId, quantity }, { rejectWithValue }) => {
    try {
      return await addToCartApi(productId, quantity);
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || 'Failed to add to cart'
      );
    }
  }
);

export const updateQuantity = createAsyncThunk(
  'cart/updateQuantity',
  async ({ productId, quantity }, { rejectWithValue }) => {
    try {
      return await updateCartItemApi(productId, quantity);
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || 'Failed to update quantity'
      );
    }
  }
);

export const removeFromCart = createAsyncThunk(
  'cart/removeFromCart',
  async (productId, { rejectWithValue }) => {
    try {
      return await removeCartItemApi(productId);
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || 'Failed to remove item'
      );
    }
  }
);

export const clearCart = createAsyncThunk(
  'cart/clearCart',
  async (_, { rejectWithValue }) => {
    try {
      return await clearCartApi();
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || 'Failed to clear cart'
      );
    }
  }
);

// ── Helpers ────────────────────────────────────────────────────

const computeTotals = (items) => {
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  return { itemCount, subtotal };
};

// ── Slice ──────────────────────────────────────────────────────

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    resetCart: (state) => {
      state.items = [];
      state.itemCount = 0;
      state.subtotal = 0;
      state.loading = false;
      state.error = null;
    },
    clearCartError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch cart
      .addCase(fetchCart.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCart.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items || [];
        const totals = computeTotals(state.items);
        state.itemCount = totals.itemCount;
        state.subtotal = totals.subtotal;
      })
      .addCase(fetchCart.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Add to cart
      .addCase(addToCart.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addToCart.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items || [];
        const totals = computeTotals(state.items);
        state.itemCount = totals.itemCount;
        state.subtotal = totals.subtotal;
      })
      .addCase(addToCart.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Update quantity
      .addCase(updateQuantity.fulfilled, (state, action) => {
        state.items = action.payload.items || [];
        const totals = computeTotals(state.items);
        state.itemCount = totals.itemCount;
        state.subtotal = totals.subtotal;
      })
      .addCase(updateQuantity.rejected, (state, action) => {
        state.error = action.payload;
      })
      // Remove item
      .addCase(removeFromCart.fulfilled, (state, action) => {
        state.items = action.payload.items || [];
        const totals = computeTotals(state.items);
        state.itemCount = totals.itemCount;
        state.subtotal = totals.subtotal;
      })
      .addCase(removeFromCart.rejected, (state, action) => {
        state.error = action.payload;
      })
      // Clear cart
      .addCase(clearCart.fulfilled, (state) => {
        state.items = [];
        state.itemCount = 0;
        state.subtotal = 0;
      });
  },
});

export const { resetCart, clearCartError } = cartSlice.actions;
export default cartSlice.reducer;
