import { useEffect, useState } from 'react';
import { Trash2, Check, X } from 'lucide-react';
import api, { formatINR } from '../services/api';
import { useStore } from '../context/StoreContext';

export function AdminCustomers() {
  const { showToast } = useStore();
  const [customers, setCustomers] = useState([]);

  const load = () =>
    api.get('/admin/customers').then((res) => setCustomers(res.data.data.customers)).catch(() => {});

  useEffect(() => {
    load();
  }, []);

  const toggleStatus = async (id) => {
    const res = await api.put(`/admin/customers/${id}/toggle-status`);
    showToast(res.data.message);
    load();
  };

  return (
    <div>
      <h2 className="fw-bold mb-4">Customer Management</h2>
      <div className="np-card p-4">
        <div className="table-responsive">
          <table className="table table-hover align-middle small mb-0">
            <thead className="table-light">
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Orders</th>
                <th>Total Spent</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c._id}>
                  <td className="fw-semibold">{c.name}</td>
                  <td>{c.email}</td>
                  <td>{c.orderCount}</td>
                  <td className="fw-bold">{formatINR(c.totalSpent)}</td>
                  <td>
                    <span className={`badge ${c.isActive ? 'bg-success' : 'bg-danger'}`}>
                      {c.isActive ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td>
                    <button className="btn btn-outline-dark btn-sm" onClick={() => toggleStatus(c._id)}>
                      {c.isActive ? 'Suspend' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminCoupons() {
  const { showToast } = useStore();
  const [coupons, setCoupons] = useState([]);
  const [form, setForm] = useState({
    code: '',
    description: '',
    discountType: 'PERCENTAGE',
    discountValue: 10,
    minPurchase: 999,
    maxDiscount: 500,
    expiryDate: new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10),
    usageLimit: 1000,
  });

  const load = () =>
    api.get('/admin/coupons').then((res) => setCoupons(res.data.data.coupons)).catch(() => {});

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/coupons', form);
      showToast('Coupon created');
      setForm({ ...form, code: '', description: '' });
      load();
    } catch (err) {
      showToast(err.userMessage || 'Error creating coupon', 'danger');
    }
  };

  const handleDelete = async (id) => {
    await api.delete(`/admin/coupons/${id}`);
    showToast('Coupon deleted');
    load();
  };

  return (
    <div>
      <h2 className="fw-bold mb-4">Coupon Management</h2>
      <form onSubmit={handleCreate} className="np-card p-4 mb-4">
        <div className="row g-2">
          <div className="col-md-2">
            <input
              required
              className="form-control form-control-sm"
              placeholder="CODE"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
            />
          </div>
          <div className="col-md-3">
            <input
              className="form-control form-control-sm"
              placeholder="Description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div className="col-md-2">
            <select
              className="form-select form-select-sm"
              value={form.discountType}
              onChange={(e) => setForm({ ...form, discountType: e.target.value })}
            >
              <option value="PERCENTAGE">Percentage (%)</option>
              <option value="FIXED">Fixed (₹)</option>
            </select>
          </div>
          <div className="col-md-1">
            <input
              type="number"
              required
              className="form-control form-control-sm"
              placeholder="Val"
              value={form.discountValue}
              onChange={(e) => setForm({ ...form, discountValue: Number(e.target.value) })}
            />
          </div>
          <div className="col-md-2">
            <input
              type="date"
              required
              className="form-control form-control-sm"
              value={form.expiryDate}
              onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
            />
          </div>
          <div className="col-md-2">
            <button className="btn np-btn-primary btn-sm w-100">Create Coupon</button>
          </div>
        </div>
      </form>

      <div className="np-card p-4">
        <table className="table table-hover align-middle small mb-0">
          <thead className="table-light">
            <tr>
              <th>Code</th>
              <th>Discount</th>
              <th>Min Purchase</th>
              <th>Usage</th>
              <th>Expiry</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {coupons.map((c) => (
              <tr key={c._id}>
                <td className="fw-bold text-primary">{c.code}</td>
                <td>{c.discountType === 'PERCENTAGE' ? `${c.discountValue}%` : formatINR(c.discountValue)}</td>
                <td>{formatINR(c.minPurchase)}</td>
                <td>{c.usedCount} / {c.usageLimit}</td>
                <td>{new Date(c.expiryDate).toLocaleDateString('en-IN')}</td>
                <td>
                  <button className="btn btn-link text-danger p-0" onClick={() => handleDelete(c._id)}>
                    <Trash2 size={15} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminReviews() {
  const { showToast } = useStore();
  const [reviews, setReviews] = useState([]);

  const load = () =>
    api.get('/admin/reviews').then((res) => setReviews(res.data.data.reviews)).catch(() => {});

  useEffect(() => {
    load();
  }, []);

  const moderate = async (id, status) => {
    await api.put(`/admin/reviews/${id}`, { status });
    showToast(`Review ${status}`);
    load();
  };

  return (
    <div>
      <h2 className="fw-bold mb-4">Review Moderation</h2>
      <div className="np-card p-4">
        {reviews.length === 0 ? (
          <p className="text-secondary mb-0">No customer reviews submitted yet.</p>
        ) : (
          <table className="table align-middle small mb-0">
            <thead className="table-light">
              <tr>
                <th>Product</th>
                <th>Customer</th>
                <th>Rating & Comment</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {reviews.map((r) => (
                <tr key={r._id}>
                  <td className="fw-semibold">{r.product?.name}</td>
                  <td>{r.user?.name}</td>
                  <td>
                    <div className="text-warning">{'★'.repeat(r.rating)}</div>
                    <div className="fw-semibold">{r.title}</div>
                    <div className="text-secondary">{r.comment}</div>
                  </td>
                  <td><span className="badge bg-light text-dark border">{r.status}</span></td>
                  <td>
                    <div className="d-flex gap-1">
                      <button className="btn btn-success btn-sm" onClick={() => moderate(r._id, 'APPROVED')}>
                        <Check size={14} />
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => moderate(r._id, 'REJECTED')}>
                        <X size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export function AdminSettings() {
  const { settings, showToast } = useStore();
  const [form, setForm] = useState(settings || {});
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    if (settings) setForm(settings);
    api.get('/admin/audit-logs').then((res) => setLogs(res.data.data.logs)).catch(() => {});
  }, [settings]);

  const handleSave = async (e) => {
    e.preventDefault();
    await api.put('/admin/settings', form);
    showToast('Store settings updated');
  };

  return (
    <div>
      <h2 className="fw-bold mb-4">Website Settings & Audit Logs</h2>
      <div className="row g-4">
        <div className="col-lg-6">
          <form onSubmit={handleSave} className="np-card p-4">
            <h5 className="fw-bold mb-3">Store Configuration</h5>
            <div className="mb-2">
              <label className="form-label small fw-semibold">Store Name</label>
              <input
                className="form-control form-control-sm"
                value={form.storeName || ''}
                onChange={(e) => setForm({ ...form, storeName: e.target.value })}
              />
            </div>
            <div className="mb-2">
              <label className="form-label small fw-semibold">Announcement Bar Text</label>
              <input
                className="form-control form-control-sm"
                value={form.announcementText || ''}
                onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
              />
            </div>
            <div className="row g-2 mb-3">
              <div className="col-4">
                <label className="form-label small fw-semibold">Free Ship ₹</label>
                <input
                  type="number"
                  className="form-control form-control-sm"
                  value={form.freeShippingThreshold ?? 999}
                  onChange={(e) => setForm({ ...form, freeShippingThreshold: Number(e.target.value) })}
                />
              </div>
              <div className="col-4">
                <label className="form-label small fw-semibold">Ship Fee ₹</label>
                <input
                  type="number"
                  className="form-control form-control-sm"
                  value={form.defaultShippingCharge ?? 79}
                  onChange={(e) => setForm({ ...form, defaultShippingCharge: Number(e.target.value) })}
                />
              </div>
              <div className="col-4">
                <label className="form-label small fw-semibold">GST %</label>
                <input
                  type="number"
                  className="form-control form-control-sm"
                  value={form.taxRatePercent ?? 18}
                  onChange={(e) => setForm({ ...form, taxRatePercent: Number(e.target.value) })}
                />
              </div>
            </div>
            <button className="btn np-btn-primary btn-sm">Save Settings</button>
          </form>
        </div>

        <div className="col-lg-6">
          <div className="np-card p-4">
            <h5 className="fw-bold mb-3">Recent Admin Audit Logs</h5>
            <div className="d-flex flex-column gap-2 small" style={{ maxHeight: 340, overflowY: 'auto' }}>
              {logs.map((l) => (
                <div key={l._id} className="p-2 bg-light rounded-2 border">
                  <div className="fw-semibold">
                    {l.action} • <span className="text-primary">{l.resourceType}</span>
                  </div>
                  <div className="text-secondary">
                    By {l.admin?.name || 'Admin'} • {new Date(l.createdAt).toLocaleString('en-IN')}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
