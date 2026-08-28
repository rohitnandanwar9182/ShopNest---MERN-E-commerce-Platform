import React, { createContext, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { setCartUser } from '../redux/cartSlice';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const dispatch = useDispatch();
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('userInfo')) || null;
    } catch {
      localStorage.removeItem('userInfo');
      return null;
    }
  });

  useEffect(() => {
    dispatch(setCartUser(user?._id));
  }, [dispatch, user]);

  const login = (userData) => {
    setUser(userData);
    dispatch(setCartUser(userData?._id));
    localStorage.setItem('userInfo', JSON.stringify(userData));
  };

  const logout = () => {
    setUser(null);
    dispatch(setCartUser(null));
    localStorage.removeItem('userInfo');
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
