import { createSlice } from '@reduxjs/toolkit';

const getCartStorageKey = (userId) => `cartItems:${userId || 'guest'}`;

const readCartItems = (userId) => {
  try {
    const storedItems = localStorage.getItem(getCartStorageKey(userId));
    return storedItems ? JSON.parse(storedItems) : [];
  } catch {
    return [];
  }
};

const initialState = {
  userId: null,
  cartItems: readCartItems(null),
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    setCartUser: (state, action) => {
      state.userId = action.payload || null;
      state.cartItems = readCartItems(state.userId);
    },
    addToCart: (state, action) => {
      const item = action.payload;
      const existItem = state.cartItems.find((x) => x.productId === item.productId);
      if (existItem) {
        state.cartItems = state.cartItems.map((x) =>
          x.productId === existItem.productId ? item : x
        );
      } else {
        state.cartItems.push(item);
      }
      localStorage.setItem(getCartStorageKey(state.userId), JSON.stringify(state.cartItems));
    },
    removeFromCart: (state, action) => {
      state.cartItems = state.cartItems.filter((x) => x.productId !== action.payload);
      localStorage.setItem(getCartStorageKey(state.userId), JSON.stringify(state.cartItems));
    },
    clearCart: (state) => {
      state.cartItems = [];
      localStorage.removeItem(getCartStorageKey(state.userId));
    }
  },
});

export const { setCartUser, addToCart, removeFromCart, clearCart } = cartSlice.actions;
export default cartSlice.reducer;
