import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PackageCheck, Search, Printer } from 'lucide-react';
import api, { formatINR } from '../services/api';
import SEO from '../components/SEO';

const TIMELINE_FLOW = [
  'Order Placed',
  'Payment Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
];

export default function OrderTrackingPage() {
  const [searchParams] = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(searchParams.get('order') || '');
  const [contact, setContact] = useState(searchParams.get('contact') || '');
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const performTrack = async (num, ctc) => {
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/orders/track', { orderNumber: num, contact: ctc });
      setOrder(res.data.data.order);
    } catch (err) {
      setOrder(null);
      setError(err.userMessage || 'Unable to find order');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const o = searchParams.get('order');
    const c = searchParams.get('contact');
    if (o && c) {
      performTrack(o, c);
    }
  }, [searchParams]);

  const handleSubmit = (e) => {
    e.preventDefault();
    performTrack(orderNumber, contact);
  };

  const currentIdx = order ? TIMELINE_FLOW.indexOf(order.orderStatus) : -1;

  return (
    <>
      <SEO title="Track Your Order | YashPromoter" />
      <div className="container py-5" style={{ maxWidth: 860 }}>
        <div className="text-center mb-4">
          <PackageCheck size={40} className="text-primary mb-2" />
          <h1 className="h2 fw-bold">Track Your Order</h1>
          <p className="text-secondary">
            Enter your Order ID and the registered email or mobile number used at checkout.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="np-card p-4 mb-4 no-print">
          <div className="row g-3">
            <div className="col-md-5">
              <input
                type="text"
                required
                className="form-control"
                placeholder="Order ID (e.g. NP-20261215-ABC123)"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
              />
            </div>
            <div className="col-md-5">
              <input
                type="text"
                required
                className="form-control"
                placeholder="Registered Email or Mobile Number"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
              />
            </div>
            <div className="col-md-2">
              <button className="btn np-btn-primary w-100 d-inline-flex align-items-center justify-content-center gap-1" disabled={loading}>
                <Search size={16} />
                <span>Track</span>
              </button>
            </div>
          </div>
          {error && <div className="text-danger small mt-2">{error}</div>}
        </form>

        {order && (
          <div className="np-card p-4">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 pb-3 border-bottom mb-4">
              <div>
                <h5 className="fw-bold mb-1">Order {order.orderNumber}</h5>
                <div className="small text-secondary">
                  Placed on {new Date(order.createdAt).toLocaleString('en-IN')} • {order.paymentMethod} ({order.paymentStatus})
                </div>
              </div>
              <div className="d-flex align-items-center gap-2">
                <span className="badge bg-primary fs-6">{order.orderStatus}</span>
                <button
                  className="btn btn-outline-dark btn-sm no-print d-inline-flex align-items-center gap-1"
                  onClick={() => window.print()}
                >
                  <Printer size={14} /> Invoice
                </button>
              </div>
            </div>

            {/* Visual Timeline */}
            <div className="row g-4">
              <div className="col-md-6">
                <h6 className="fw-bold mb-3">Shipment Timeline</h6>
                {['Cancelled', 'Return Requested', 'Refunded'].includes(order.orderStatus) ? (
                  <div className="alert alert-warning small">
                    Current Status: <strong>{order.orderStatus}</strong>
                  </div>
                ) : (
                  <div>
                    {TIMELINE_FLOW.map((step, idx) => {
                      const done = idx <= currentIdx;
                      const log = order.statusHistory?.find((h) => h.status === step);
                      return (
                        <div key={step} className={`np-timeline-step ${done ? 'completed' : ''}`}>
                          <span className="np-timeline-dot" />
                          <div className={`fw-semibold small ${done ? 'text-dark' : 'text-muted'}`}>
                            {step}
                          </div>
                          {log && (
                            <div className="text-secondary" style={{ fontSize: '0.78rem' }}>
                              {log.note} • {new Date(log.timestamp).toLocaleDateString('en-IN')}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="col-md-6">
                <h6 className="fw-bold mb-3">Items & Delivery Details</h6>
                <div className="d-flex flex-column gap-2 mb-3">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="d-flex justify-content-between small">
                      <span>
                        {item.name} {item.variantLabel ? `(${item.variantLabel})` : ''} × {item.quantity}
                      </span>
                      <span className="fw-semibold">{formatINR(item.price * item.quantity)}</span>
                    </div>
                  ))}
                </div>
                <div className="border-top pt-2 d-flex justify-content-between fw-bold mb-3">
                  <span>Total Paid / Payable</span>
                  <span>{formatINR(order.totalAmount)}</span>
                </div>
                <div className="bg-light p-3 rounded-3 small">
                  <div className="fw-semibold mb-1">Shipping To: {order.shippingAddress.fullName}</div>
                  <div className="text-secondary">
                    {order.shippingAddress.street}, {order.shippingAddress.city},{' '}
                    {order.shippingAddress.state} - {order.shippingAddress.pincode}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
