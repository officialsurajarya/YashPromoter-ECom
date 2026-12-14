import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { User, MapPin, Package, Heart, MessageSquare, Lock, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import api, { formatINR } from '../services/api';
import SEO from '../components/SEO';

export default function AccountDashboard() {
  const { user, setUser } = useAuth();
  const { showToast } = useStore();
  const [tab, setTab] = useState('orders');
  const [orders, setOrders] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [reviews, setReviews] = useState([]);

  const [profileForm, setProfileForm] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '' });
  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    fullName: user?.name || '',
    phone: user?.phone || '',
    street: '',
    city: '',
    state: '',
    pincode: '',
  });

  useEffect(() => {
    Promise.all([
      api.get('/orders/my'),
      api.get('/addresses'),
      api.get('/wishlist'),
      api.get('/users/my-reviews'),
    ])
      .then(([oRes, aRes, wRes, rRes]) => {
        setOrders(oRes.data.data.orders || []);
        setAddresses(aRes.data.data.addresses || []);
        setWishlist(wRes.data.data.products || []);
        setReviews(rRes.data.data.reviews || []);
      })
      .catch(() => {});
  }, []);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put('/auth/profile', profileForm);
      setUser(res.data.data.user);
      showToast('Profile updated');
    } catch (err) {
      showToast(err.userMessage || 'Update failed', 'danger');
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    try {
      await api.put('/auth/change-password', pwdForm);
      showToast('Password updated');
      setPwdForm({ currentPassword: '', newPassword: '' });
    } catch (err) {
      showToast(err.userMessage || 'Password update failed', 'danger');
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/addresses', addrForm);
      setAddresses([res.data.data.address, ...addresses]);
      setAddrForm({ ...addrForm, street: '', city: '', state: '', pincode: '' });
      showToast('Address saved');
    } catch (err) {
      showToast(err.userMessage || 'Failed to save address', 'danger');
    }
  };

  const handleDeleteAddress = async (id) => {
    await api.delete(`/addresses/${id}`);
    setAddresses(addresses.filter((a) => a._id !== id));
    showToast('Address removed');
  };

  const handleCancelOrder = async (orderId) => {
    try {
      const res = await api.post(`/orders/${orderId}/cancel`, { reason: 'Cancelled by customer' });
      setOrders(orders.map((o) => (o._id === orderId ? res.data.data.order : o)));
      showToast('Order cancelled');
    } catch (err) {
      showToast(err.userMessage || 'Could not cancel order', 'danger');
    }
  };

  return (
    <>
      <SEO title="My Account | YashPromoter" />
      <div className="container py-5">
        <h1 className="h2 fw-bold mb-4">Welcome, {user?.name}</h1>
        <div className="row g-4">
          <div className="col-lg-3">
            <div className="np-card p-2 d-flex flex-column gap-1">
              {[
                { id: 'orders', label: 'My Orders', icon: <Package size={16} /> },
                { id: 'addresses', label: 'Saved Addresses', icon: <MapPin size={16} /> },
                { id: 'wishlist', label: 'Wishlist', icon: <Heart size={16} /> },
                { id: 'reviews', label: 'My Reviews', icon: <MessageSquare size={16} /> },
                { id: 'profile', label: 'Profile & Security', icon: <User size={16} /> },
              ].map((item) => (
                <button
                  key={item.id}
                  className={`btn text-start d-flex align-items-center gap-2 ${
                    tab === item.id ? 'btn-primary' : 'btn-light'
                  }`}
                  onClick={() => setTab(item.id)}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="col-lg-9">
            {tab === 'orders' && (
              <div className="d-flex flex-column gap-3">
                <h4 className="fw-bold">Order History</h4>
                {orders.length === 0 ? (
                  <div className="np-card p-4 text-secondary">You haven't placed any orders yet.</div>
                ) : (
                  orders.map((order) => (
                    <div key={order._id} className="np-card p-4">
                      <div className="d-flex flex-wrap justify-content-between align-items-center mb-2 gap-2">
                        <div>
                          <span className="fw-bold">{order.orderNumber}</span>
                          <span className="text-secondary small ms-2">
                            {new Date(order.createdAt).toLocaleDateString('en-IN')}
                          </span>
                        </div>
                        <div className="d-flex gap-2 align-items-center">
                          <span className="badge bg-primary">{order.orderStatus}</span>
                          <span className="fw-bold">{formatINR(order.totalAmount)}</span>
                        </div>
                      </div>
                      <div className="small text-secondary mb-3">
                        {order.items.map((i) => `${i.name} ×${i.quantity}`).join(', ')}
                      </div>
                      <div className="d-flex gap-2">
                        <Link
                          to={`/track-order?order=${order.orderNumber}&contact=${encodeURIComponent(
                            order.shippingAddress.email
                          )}`}
                          className="btn btn-outline-dark btn-sm"
                        >
                          Track & Invoice
                        </Link>
                        {['Order Placed', 'Payment Confirmed', 'Processing'].includes(order.orderStatus) && (
                          <button
                            className="btn btn-outline-danger btn-sm"
                            onClick={() => handleCancelOrder(order._id)}
                          >
                            Cancel Order
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === 'addresses' && (
              <div>
                <h4 className="fw-bold mb-3">Saved Addresses</h4>
                <div className="row g-3 mb-4">
                  {addresses.map((addr) => (
                    <div className="col-md-6" key={addr._id}>
                      <div className="np-card p-3 h-100 d-flex justify-content-between">
                        <div className="small">
                          <span className="badge bg-light text-dark border mb-1">{addr.label}</span>
                          <div className="fw-bold">{addr.fullName}</div>
                          <div className="text-secondary">
                            {addr.street}, {addr.city}, {addr.state} - {addr.pincode}
                          </div>
                          <div className="text-secondary">Phone: {addr.phone}</div>
                        </div>
                        <button
                          className="btn btn-link text-danger p-0 align-self-start"
                          onClick={() => handleDeleteAddress(addr._id)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <form onSubmit={handleAddAddress} className="np-card p-4">
                  <h6 className="fw-bold mb-3">Add New Address</h6>
                  <div className="row g-2">
                    <div className="col-md-4">
                      <input
                        required
                        className="form-control form-control-sm"
                        placeholder="Full Name"
                        value={addrForm.fullName}
                        onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })}
                      />
                    </div>
                    <div className="col-md-4">
                      <input
                        required
                        className="form-control form-control-sm"
                        placeholder="Phone"
                        value={addrForm.phone}
                        onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                      />
                    </div>
                    <div className="col-md-4">
                      <input
                        required
                        maxLength={6}
                        className="form-control form-control-sm"
                        placeholder="PIN Code"
                        value={addrForm.pincode}
                        onChange={(e) => setAddrForm({ ...addrForm, pincode: e.target.value })}
                      />
                    </div>
                    <div className="col-12">
                      <input
                        required
                        className="form-control form-control-sm"
                        placeholder="Street Address"
                        value={addrForm.street}
                        onChange={(e) => setAddrForm({ ...addrForm, street: e.target.value })}
                      />
                    </div>
                    <div className="col-md-6">
                      <input
                        required
                        className="form-control form-control-sm"
                        placeholder="City"
                        value={addrForm.city}
                        onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                      />
                    </div>
                    <div className="col-md-6">
                      <input
                        required
                        className="form-control form-control-sm"
                        placeholder="State"
                        value={addrForm.state}
                        onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                      />
                    </div>
                  </div>
                  <button className="btn np-btn-primary btn-sm mt-3">Save Address</button>
                </form>
              </div>
            )}

            {tab === 'wishlist' && (
              <div>
                <h4 className="fw-bold mb-3">Saved Wishlist</h4>
                <div className="row g-3">
                  {wishlist.length === 0 ? (
                    <div className="col-12">
                      <div className="np-card p-4 text-secondary">No saved items in your wishlist.</div>
                    </div>
                  ) : (
                    wishlist.map((p) => (
                      <div className="col-md-4" key={p._id}>
                        <div className="np-card p-3 h-100">
                          <img src={p.images?.[0]} alt={p.name} className="img-fluid mb-2" style={{ height: 120 }} />
                          <Link to={`/products/${p.slug}`} className="fw-bold text-dark text-decoration-none d-block">
                            {p.name}
                          </Link>
                          <div className="fw-semibold text-primary mt-1">{formatINR(p.sellingPrice)}</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {tab === 'reviews' && (
              <div>
                <h4 className="fw-bold mb-3">My Reviews</h4>
                {reviews.length === 0 ? (
                  <div className="np-card p-4 text-secondary">You haven't written any reviews yet.</div>
                ) : (
                  reviews.map((r) => (
                    <div key={r._id} className="np-card p-3 mb-2">
                      <div className="d-flex justify-content-between">
                        <span className="fw-bold">{r.product?.name}</span>
                        <span className="badge bg-light text-dark border">{r.status}</span>
                      </div>
                      <div className="text-warning small">{'★'.repeat(r.rating)}</div>
                      <div className="fw-semibold small">{r.title}</div>
                      <p className="small text-secondary mb-0">{r.comment}</p>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === 'profile' && (
              <div className="row g-4">
                <div className="col-md-6">
                  <form onSubmit={handleProfileSave} className="np-card p-4">
                    <h5 className="fw-bold mb-3">Profile Information</h5>
                    <div className="mb-3">
                      <label className="form-label small fw-semibold">Name</label>
                      <input
                        className="form-control"
                        value={profileForm.name}
                        onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label small fw-semibold">Phone</label>
                      <input
                        className="form-control"
                        value={profileForm.phone}
                        onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                      />
                    </div>
                    <button className="btn np-btn-primary btn-sm">Update Profile</button>
                  </form>
                </div>
                <div className="col-md-6">
                  <form onSubmit={handlePasswordChange} className="np-card p-4">
                    <h5 className="fw-bold mb-3 d-flex align-items-center gap-2">
                      <Lock size={17} /> Change Password
                    </h5>
                    <div className="mb-3">
                      <input
                        type="password"
                        className="form-control"
                        placeholder="Current Password"
                        value={pwdForm.currentPassword}
                        onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
                      />
                    </div>
                    <div className="mb-3">
                      <input
                        type="password"
                        minLength={8}
                        required
                        className="form-control"
                        placeholder="New Password (min 8 chars)"
                        value={pwdForm.newPassword}
                        onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                      />
                    </div>
                    <button className="btn btn-dark btn-sm">Change Password</button>
                  </form>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
