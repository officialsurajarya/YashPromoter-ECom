import { useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import api, { formatINR } from '../services/api';
import { useStore } from '../context/StoreContext';

const STATUSES = [
  'Order Placed',
  'Payment Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
  'Return Requested',
  'Refunded',
];

export default function AdminOrders() {
  const { showToast } = useStore();
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const loadOrders = async () => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (statusFilter) params.set('status', statusFilter);
    const res = await api.get(`/admin/orders?${params.toString()}`);
    setOrders(res.data.data.orders);
  };

  useEffect(() => {
    loadOrders().catch(() => {});
  }, [statusFilter]);

  const handleStatusChange = async (orderId, orderStatus) => {
    try {
      await api.put(`/admin/orders/${orderId}`, { orderStatus });
      showToast(`Order status updated to ${orderStatus}`);
      loadOrders();
    } catch (err) {
      showToast(err.userMessage || 'Update failed', 'danger');
    }
  };

  const handleExportCSV = () => {
    const headers = ['OrderNumber,Customer,Email,Total,PaymentMethod,PaymentStatus,OrderStatus,Date'];
    const rows = orders.map(
      (o) =>
        `${o.orderNumber},"${o.shippingAddress?.fullName}",${o.shippingAddress?.email},${o.totalAmount},${o.paymentMethod},${o.paymentStatus},${o.orderStatus},${o.createdAt}`
    );
    const blob = new Blob([headers.concat(rows).join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `yashpromoter-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2 no-print">
        <h2 className="fw-bold mb-0">Order Management</h2>
        <div className="d-flex gap-2">
          <button className="btn btn-outline-dark btn-sm d-inline-flex align-items-center gap-1" onClick={handleExportCSV}>
            <Download size={15} /> Export CSV
          </button>
          <button className="btn btn-outline-dark btn-sm d-inline-flex align-items-center gap-1" onClick={() => window.print()}>
            <Printer size={15} /> Print View
          </button>
        </div>
      </div>

      <div className="np-card p-3 mb-4 no-print">
        <div className="row g-2">
          <div className="col-md-6">
            <div className="input-group input-group-sm">
              <input
                className="form-control"
                placeholder="Search by Order ID, customer name, email, or phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <button className="btn btn-dark" onClick={loadOrders}>
                Search
              </button>
            </div>
          </div>
          <div className="col-md-4">
            <select
              className="form-select form-select-sm"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Order Statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="np-card p-4">
        <div className="table-responsive">
          <table className="table table-hover align-middle small mb-0">
            <thead className="table-light">
              <tr>
                <th>Order ID</th>
                <th>Customer & City</th>
                <th>Items</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o._id}>
                  <td className="fw-bold">{o.orderNumber}</td>
                  <td>
                    <div className="fw-semibold">{o.shippingAddress?.fullName}</div>
                    <div className="text-secondary">
                      {o.shippingAddress?.city}, {o.shippingAddress?.state}
                    </div>
                  </td>
                  <td>{o.items?.length} item(s)</td>
                  <td className="fw-bold">{formatINR(o.totalAmount)}</td>
                  <td>
                    <div>{o.paymentMethod}</div>
                    <span className={`badge ${o.paymentStatus === 'PAID' ? 'bg-success' : 'bg-secondary'}`}>
                      {o.paymentStatus}
                    </span>
                  </td>
                  <td>
                    <select
                      className="form-select form-select-sm"
                      style={{ minWidth: 160 }}
                      value={o.orderStatus}
                      onChange={(e) => handleStatusChange(o._id, e.target.value)}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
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
