import React, { useContext, useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import '../styles/auth.css';

const VerifyOtp = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { login } = useContext(AuthContext);

  const [email, setEmail] = useState(location.state?.email || '');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);

  const parseResponse = async (res) => {
    const text = await res.text();
    try {
      return text ? JSON.parse(text) : {};
    } catch {
      return { message: text };
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp }),
      });
      const data = await parseResponse(res);
      if (res.ok) {
        login(data);
        navigate('/');
      } else {
        setError(data.message || 'Verification failed. Please try again.');
      }
    } catch (err) {
      console.error(err);
      setError('Cannot connect to the server. Make sure the backend is running and accessible.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setError('');
    setInfo('');
    setResending(true);
    try {
      const res = await fetch('/api/auth/resend-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await parseResponse(res);
      if (res.ok) {
        setInfo(data.message || 'A new OTP has been sent to your email.');
      } else {
        setError(data.message || 'Could not resend OTP. Please try again.');
      }
    } catch (err) {
      console.error(err);
      setError('Cannot connect to the server. Make sure the backend is running and accessible.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="auth-container">
      <form onSubmit={handleVerify} className="auth-form">
        <h2>Verify Your Email</h2>
        <p>We sent a 6-digit code to your email. Enter it below to finish creating your account.</p>
        {error && <p role="alert" className="auth-error">{error}</p>}
        {info && <p role="status">{info}</p>}
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="text"
          inputMode="numeric"
          pattern="[0-9]{6}"
          maxLength={6}
          placeholder="6-digit OTP"
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
          required
        />
        <button type="submit" className="btn" disabled={submitting}>
          {submitting ? 'Verifying...' : 'Verify & Continue'}
        </button>
        <button
          type="button"
          className="btn"
          onClick={handleResend}
          disabled={resending || !email}
        >
          {resending ? 'Resending...' : 'Resend OTP'}
        </button>
        <p>Wrong email? <Link to="/register">Go back to Register</Link></p>
      </form>
    </div>
  );
};

export default VerifyOtp;
