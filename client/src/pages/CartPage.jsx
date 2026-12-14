import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Tag, ArrowRight, ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../services/api';
import SEO from '../components/SEO';

export default function CartPage() {
  const { cart, updateItem, removeItem, applyCoupon, removeCoupon, cartLoading } = useCart();
  const { showToast } = useStore();
  const [couponInput, setCouponInput] = useState('');
  const navigate = useNavigate();

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    try {
      const res = await applyCoupon(couponInput.trim());
      showToast(res.message);
      setCouponInput('');
    } catch (err) {
      showToast(err.userMessage || 'Invalid coupon', 'danger');
    }
  };

  return (
    <>
      <SEO title="Shopping Cart | YashPromoter" />
      <div className="container py-5">
        <h1 className="h2 fw-bold mb-4">Your Shopping Cart</h1>

        {cart.items.length === 0 ? (
          <div className="np-card p-5 text-center">
            <ShoppingBag size={42} className="text-secondary mb-3" />
            <h4 className="fw-bold mb-2">Your cart is empty</h4>
            <p className="text-secondary mb-4">
              Explore our smartwatches, ANC audio, and fast-charging accessories.
            </p>
            <Link to="/products" className="btn np-btn-primary">
              Continue Shopping
            </Link>
          </div>
        ) : (
          <div className="row g-4">
            <div className="col-lg-8">
              <div className="d-flex flex-column gap-3">
                {cart.items.map((item) => (
                  <div key={item._id} className="np-card p-3">
                    <div className="row align-items-center g-3">
                      <div className="col-3 col-md-2 text-center bg-light rounded-3 p-2">
                        <img
                          src={item.image || '/images/products/watch-x1.jpg'}
                          alt={item.name}
                          className="img-fluid"
                          style={{ maxHeight: 76 }}
                        />
                      </div>
                      <div className="col-9 col-md-5">
                        <Link
                          to={`/products/${item.slug}`}
                          className="fw-bold text-dark text-decoration-none d-block"
                        >
                          {item.name}
                        </Link>
                        {item.variantLabel && (
                          <div className="small text-secondary">{item.variantLabel}</div>
                        )}
                        <div className="small text-muted">SKU: {item.sku}</div>
                      </div>
                      <div className="col-6 col-md-3">
                        <div className="input-group input-group-sm" style={{ maxWidth: 115 }}>
                          <button
                            className="btn btn-outline-secondary"
                            disabled={cartLoading}
                            onClick={() => updateItem(item._id, { quantity: item.quantity - 1 })}
                          >
                            −
                          </button>
                          <input
                            type="text"
                            readOnly
                            className="form-control text-center fw-semibold"
                            value={item.quantity}
                          />
                          <button
                            className="btn btn-outline-secondary"
                            disabled={cartLoading || item.quantity >= item.availableStock}
                            onClick={() => updateItem(item._id, { quantity: item.quantity + 1 })}
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <div className="col-6 col-md-2 text-end">
                        <div className="fw-bold">{formatINR(item.price * item.quantity)}</div>
                        <button
                          className="btn btn-link btn-sm text-danger p-0 mt-1"
                          onClick={() => removeItem(item._id)}
                          aria-label="Remove item"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-3">
                <Link to="/products" className="text-decoration-none fw-semibold small">
                  ← Continue Shopping
                </Link>
              </div>
            </div>

            <div className="col-lg-4">
              <div className="np-card p-4">
                <h5 className="fw-bold mb-3">Order Summary</h5>

                {/* Coupon Form */}
                {cart.couponCode ? (
                  <div className="alert alert-success py-2 px-3 d-flex justify-content-between align-items-center small">
                    <span>
                      Coupon <strong>{cart.couponCode}</strong> applied
                    </span>
                    <button
                      className="btn btn-link btn-sm text-danger p-0"
                      onClick={removeCoupon}
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyCoupon} className="input-group input-group-sm mb-3">
                    <span className="input-group-text bg-light">
                      <Tag size={14} />
                    </span>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Coupon code (e.g. NEXA10)"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                    />
                    <button className="btn btn-dark" type="submit">
                      Apply
                    </button>
                  </form>
                )}

                <div className="d-flex justify-content-between small mb-2">
                  <span className="text-secondary">Subtotal</span>
                  <span className="fw-semibold">{formatINR(cart.subtotal)}</span>
                </div>
                {cart.discount > 0 && (
                  <div className="d-flex justify-content-between small mb-2 text-success">
                    <span>Coupon Discount</span>
                    <span>−{formatINR(cart.discount)}</span>
                  </div>
                )}
                <div className="d-flex justify-content-between small mb-2">
                  <span className="text-secondary">Shipping</span>
                  <span>
                    {cart.shippingCharge === 0 ? (
                      <span className="text-success fw-semibold">FREE</span>
                    ) : (
                      formatINR(cart.shippingCharge)
                    )}
                  </span>
                </div>
                <div className="d-flex justify-content-between small mb-3">
                  <span className="text-secondary">Included GST ({cart.taxRatePercent || 18}%)</span>
                  <span>{formatINR(cart.taxAmount)}</span>
                </div>

                <hr />
                <div className="d-flex justify-content-between fs-5 fw-bold mb-4">
                  <span>Total</span>
                  <span>{formatINR(cart.totalAmount)}</span>
                </div>

                <button
                  className="btn np-btn-primary w-100 d-flex align-items-center justify-content-center gap-2"
                  onClick={() => navigate('/checkout')}
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight size={17} />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
