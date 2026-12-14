import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import api from '../services/api';
import SEO from '../components/SEO';

export function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const from = location.state?.from?.pathname || '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(email, password);
      showToast(`Welcome back, ${user.name}!`);
      navigate(user.role === 'admin' ? '/admin' : from, { replace: true });
    } catch (err) {
      showToast(err.userMessage || 'Invalid credentials', 'danger');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <SEO title="Login | YashPromoter" />
      <div className="container py-5" style={{ maxWidth: 440 }}>
        <div className="np-card p-4 p-md-5">
          <h2 className="fw-bold mb-1">Sign In</h2>
          <p className="text-secondary small mb-4">Access your YashPromoter orders, wishlist & profile</p>
          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label small fw-semibold">Email</label>
              <input
                type="email"
                required
                className="form-control"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="mb-3">
              <div className="d-flex justify-content-between">
                <label className="form-label small fw-semibold">Password</label>
                <Link to="/forgot-password" className="small text-decoration-none">
                  Forgot password?
                </Link>
              </div>
              <input
                type="password"
                required
                className="form-control"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <button className="btn np-btn-primary w-100 mb-3" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
          <div className="text-center small text-secondary">
            New to YashPromoter?{' '}
            <Link to="/register" className="fw-semibold text-decoration-none">
              Create an account
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useStore();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await register(form);
      showToast('Account created! Please check your email to verify.');
      navigate('/account');
    } catch (err) {
      showToast(err.userMessage || 'Registration failed', 'danger');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <SEO title="Create Account | YashPromoter" />
      <div className="container py-5" style={{ maxWidth: 460 }}>
        <div className="np-card p-4 p-md-5">
          <h2 className="fw-bold mb-1">Create Account</h2>
          <p className="text-secondary small mb-4">Join YashPromoter for faster checkout and order tracking</p>
          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label small fw-semibold">Full Name</label>
              <input
                required
                className="form-control"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="mb-3">
              <label className="form-label small fw-semibold">Email</label>
              <input
                type="email"
                required
                className="form-control"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div className="mb-3">
              <label className="form-label small fw-semibold">Mobile Number</label>
              <input
                className="form-control"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div className="mb-3">
              <label className="form-label small fw-semibold">Password (min 8 chars)</label>
              <input
                type="password"
                required
                minLength={8}
                className="form-control"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>
            <button className="btn np-btn-primary w-100 mb-3" disabled={loading}>
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>
          <div className="text-center small text-secondary">
            Already have an account?{' '}
            <Link to="/login" className="fw-semibold text-decoration-none">
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}

export function ForgotPasswordPage() {
  const { showToast } = useStore();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/auth/forgot-password', { email });
      showToast(res.data.message);
      setSent(true);
    } catch (err) {
      showToast(err.userMessage || 'Request failed', 'danger');
    }
  };

  return (
    <div className="container py-5" style={{ maxWidth: 440 }}>
      <div className="np-card p-4">
        <h3 className="fw-bold mb-2">Forgot Password</h3>
        {sent ? (
          <p className="text-secondary small">
            If an account matches <strong>{email}</strong>, a password reset link has been sent.
          </p>
        ) : (
          <form onSubmit={handleSubmit}>
            <p className="text-secondary small mb-3">Enter your email to receive a reset link.</p>
            <input
              type="email"
              required
              className="form-control mb-3"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <button className="btn np-btn-primary w-100">Send Reset Link</button>
          </form>
        )}
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useStore();
  const [password, setPassword] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/auth/reset-password', {
        token: searchParams.get('token'),
        password,
      });
      showToast('Password updated! Please log in.');
      navigate('/login');
    } catch (err) {
      showToast(err.userMessage || 'Reset failed', 'danger');
    }
  };

  return (
    <div className="container py-5" style={{ maxWidth: 440 }}>
      <div className="np-card p-4">
        <h3 className="fw-bold mb-3">Set New Password</h3>
        <form onSubmit={handleSubmit}>
          <input
            type="password"
            required
            minLength={8}
            className="form-control mb-3"
            placeholder="New password (min 8 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button className="btn np-btn-primary w-100">Update Password</button>
        </form>
      </div>
    </div>
  );
}

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState('Verifying your email...');

  useEffect(() => {
    const token = searchParams.get('token');
    if (!token) {
      setStatus('Missing verification token.');
      return;
    }
    api
      .post('/auth/verify-email', { token })
      .then(() => setStatus('Your email has been verified successfully!'))
      .catch((err) => setStatus(err.userMessage || 'Verification link is invalid or expired.'));
  }, [searchParams]);

  return (
    <div className="container py-5 text-center" style={{ maxWidth: 500 }}>
      <div className="np-card p-5">
        <h3 className="fw-bold mb-2">Email Verification</h3>
        <p className="text-secondary mb-4">{status}</p>
        <Link to="/login" className="btn np-btn-primary">
          Go to Login
        </Link>
      </div>
    </div>
  );
}
