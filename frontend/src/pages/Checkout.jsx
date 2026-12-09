import React, { useState, useContext, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { clearCart } from '../redux/cartSlice';

const Checkout = () => {
  const { user } = useContext(AuthContext);
  const cartItems = useSelector((state) => state.cart.cartItems);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [address, setAddress] = useState({
    fullName: '', street: '', city: '', postalCode: '', country: ''
  });
  const [bypassSubmitting, setBypassSubmitting] = useState(false);

  const totalPrice = cartItems.reduce((acc, item) => acc + item.price * item.qty, 0);

  const orderFinalized = useRef(false);
  const bypassInProgress = useRef(false);

  const requireLogin = () => {
    if (user?.token) return true;

    alert('Please login first');
    navigate('/login');
    return false;
  };

  const saveOrder = async (paymentId) => {
    if (!user?.token) {
      throw new Error('Please login first');
    }

    const saveOrderRes = await fetch('/api/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${user.token}`
      },
      body: JSON.stringify({ items: cartItems, totalAmount: totalPrice, address, paymentId })
    });

    if (!saveOrderRes.ok) {
      throw new Error('Order saving failed');
    }

    if (!orderFinalized.current) {
      orderFinalized.current = true;
      dispatch(clearCart());
      navigate('/ordersuccess');
    }
  };

  const bypassPayment = async () => {
    if (orderFinalized.current || bypassInProgress.current) return;

    bypassInProgress.current = true;
    setBypassSubmitting(true);
    try {
      await saveOrder(`bypass_txn_${Date.now()}`);
    } catch (error) {
      console.error(error);
      alert(error.message || 'Unable to place the order');
    } finally {
      bypassInProgress.current = false;
      setBypassSubmitting(false);
    }
  };

  const handleBypass = (event) => {
    if (!requireLogin()) return;
    if (!event.currentTarget.form.reportValidity()) return;
    bypassPayment();
  };

  const handlePayment = async () => {
    try {
      const orderRes = await fetch('/api/payment/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: totalPrice })
      });
      if (!orderRes.ok) {
        return bypassPayment();
      }

      const orderData = await orderRes.json();

      if (!orderData.key_id) {
        return bypassPayment();
      }

      const options = {
        key: orderData.key_id,
        amount: orderData.amount,
        currency: orderData.currency,
        name: 'ShopNest',
        description: 'Test Transaction',
        order_id: orderData.id,
        handler: async function (response) {
          const verifyRes = await fetch('/api/payment/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(response)
          });
          if (verifyRes.ok) {
            await saveOrder(response.razorpay_payment_id);
          } else {
            await bypassPayment();
          }
        },
        prefill: {
          name: address.fullName,
          email: user?.email,
          contact: '9999999999'
        },
        theme: {
          color: '#f97316'
        },
        modal: {
          ondismiss: bypassPayment
        }
      };

      if (typeof window.Razorpay !== 'function') {
        return bypassPayment();
      }

      const rzp1 = new window.Razorpay(options);
      rzp1.on('payment.failed', bypassPayment);
      rzp1.open();
    } catch (error) {
      console.error(error);
      await bypassPayment();
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!requireLogin()) return;
    handlePayment();
  };

  return (
    <div className="checkout-container">
      <h2>Checkout</h2>
      <div className="checkout-content">
        <form onSubmit={handleSubmit} className="shipping-form">
          <h3>Shipping Address</h3>
          <input type="text" placeholder="Full Name" required value={address.fullName} onChange={(e) => setAddress({...address, fullName: e.target.value})} />
          <input type="text" placeholder="Street" required value={address.street} onChange={(e) => setAddress({...address, street: e.target.value})} />
          <input type="text" placeholder="City" required value={address.city} onChange={(e) => setAddress({...address, city: e.target.value})} />
          <input type="text" placeholder="Postal Code" required value={address.postalCode} onChange={(e) => setAddress({...address, postalCode: e.target.value})} />
          <input type="text" placeholder="Country" required value={address.country} onChange={(e) => setAddress({...address, country: e.target.value})} />
          <div className="checkout-summary">
            <h4>Total to Pay: ₹{totalPrice.toFixed(2)}</h4>
            <button type="submit" className="btn">Pay Now</button>
            <button type="button" className="btn btn-bypass" onClick={handleBypass} disabled={bypassSubmitting}>
              {bypassSubmitting ? 'Placing test order...' : 'Use Bypass Mode'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Checkout;
