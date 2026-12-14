import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { ShieldCheck, CreditCard, Banknote, Lock } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import api, { formatINR } from '../services/api';
import SEO from '../components/SEO';

export default function CheckoutPage() {
  const { cart, fetchCart } = useCart();
  const { user } = useAuth();
  const { showToast } = useStore();
  const navigate = useNavigate();

  const [paymentMethod, setPaymentMethod] = useState('RAZORPAY');
  const [sameBilling, setSameBilling] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({
    defaultValues: {
      fullName: user?.name || '',
      email: user?.email || '',
      phone: user?.phone || '',
      country: 'India',
    },
  });

  useEffect(() => {
    if (user) {
      setValue('fullName', user.name || '');
      setValue('email', user.email || '');
      setValue('phone', user.phone || '');
      api
        .get('/addresses')
        .then((res) => {
          const def = res.data.data.addresses?.find((a) => a.isDefault) || res.data.data.addresses?.[0];
          if (def) {
            setValue('street', def.street);
            setValue('landmark', def.landmark || '');
            setValue('city', def.city);
            setValue('state', def.state);
            setValue('pincode', def.pincode);
          }
        })
        .catch(() => {});
    }
  }, [user, setValue]);

  const onSubmit = async (data) => {
    if (cart.items.length === 0) {
      showToast('Your cart is empty', 'warning');
      return;
    }

    setSubmitting(true);
    try {
      const shippingAddress = {
        fullName: data.fullName,
        email: data.email,
        phone: data.phone,
        street: data.street,
        landmark: data.landmark || '',
        city: data.city,
        state: data.state,
        pincode: data.pincode,
        country: 'India',
      };

      const billingAddress = sameBilling
        ? shippingAddress
        : {
            ...shippingAddress,
            street: data.billingStreet || data.street,
            city: data.billingCity || data.city,
            state: data.billingState || data.state,
            pincode: data.billingPincode || data.pincode,
          };

      const res = await api.post('/orders', {
        shippingAddress,
        billingAddress,
        paymentMethod,
        couponCode: cart.couponCode,
      });

      const { order, razorpayOrder, razorpayKeyId } = res.data.data;

      if (paymentMethod === 'COD') {
        await fetchCart();
        showToast(`Order ${order.orderNumber} placed successfully!`);
        navigate(`/track-order?order=${order.orderNumber}&contact=${encodeURIComponent(data.email)}`);
        return;
      }

      // Razorpay Online Checkout Flow
      if (!window.Razorpay || !razorpayOrder || !razorpayKeyId) {
        showToast(
          'Razorpay SDK or test keys are not configured. Please use Cash on Delivery or configure RAZORPAY_KEY_ID.',
          'danger'
        );
        setSubmitting(false);
        return;
      }

      const options = {
        key: razorpayKeyId,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        name: 'YashPromoter E-Commerce',
        description: `Order ${order.orderNumber}`,
        order_id: razorpayOrder.id,
        prefill: {
          name: data.fullName,
          email: data.email,
          contact: data.phone,
        },
        theme: { color: '#2563EB' },
        handler: async (response) => {
          try {
            await api.post('/payments/verify', {
              orderId: order._id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            await fetchCart();
            showToast(`Payment verified! Order ${order.orderNumber} confirmed.`);
            navigate(
              `/track-order?order=${order.orderNumber}&contact=${encodeURIComponent(data.email)}`
            );
          } catch (err) {
            showToast(err.userMessage || 'Payment verification failed', 'danger');
          }
        },
        modal: {
          ondismiss: async () => {
            await api
              .post('/payments/failure', {
                orderId: order._id,
                razorpay_order_id: razorpayOrder.id,
                reason: 'Checkout modal closed by customer',
              })
              .catch(() => {});
            showToast('Payment was cancelled.', 'warning');
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', async (resp) => {
        await api
          .post('/payments/failure', {
            orderId: order._id,
            razorpay_order_id: razorpayOrder.id,
            reason: resp.error?.description || 'Payment failed',
          })
          .catch(() => {});
        showToast(resp.error?.description || 'Payment failed', 'danger');
      });
      rzp.open();
    } catch (err) {
      showToast(err.userMessage || 'Could not place order', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <SEO title="Secure Checkout | YashPromoter" />
      <div className="container py-5">
        <div className="d-flex align-items-center justify-content-between mb-4">
          <h1 className="h2 fw-bold mb-0">Checkout</h1>
          <span className="small text-secondary d-inline-flex align-items-center gap-1">
            <Lock size={15} className="text-success" /> 256-bit Encrypted Checkout
          </span>
        </div>

        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="row g-4">
            <div className="col-lg-7">
              {/* Customer & Shipping */}
              <div className="np-card p-4 mb-4">
                <h5 className="fw-bold mb-3">1. Contact & Shipping Address</h5>
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold">Full Name *</label>
                    <input
                      className={`form-control ${errors.fullName ? 'is-invalid' : ''}`}
                      {...register('fullName', { required: 'Full name is required' })}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold">Mobile Number *</label>
                    <input
                      className={`form-control ${errors.phone ? 'is-invalid' : ''}`}
                      placeholder="10-digit mobile"
                      {...register('phone', {
                        required: 'Mobile number is required',
                        minLength: { value: 10, message: 'Enter valid 10-digit number' },
                      })}
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label small fw-semibold">Email Address *</label>
                    <input
                      type="email"
                      className={`form-control ${errors.email ? 'is-invalid' : ''}`}
                      {...register('email', { required: 'Email is required' })}
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label small fw-semibold">Street Address / House No. *</label>
                    <input
                      className={`form-control ${errors.street ? 'is-invalid' : ''}`}
                      {...register('street', { required: 'Street address is required' })}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold">Landmark (Optional)</label>
                    <input className="form-control" {...register('landmark')} />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold">PIN Code *</label>
                    <input
                      maxLength={6}
                      className={`form-control ${errors.pincode ? 'is-invalid' : ''}`}
                      {...register('pincode', {
                        required: 'PIN code is required',
                        pattern: { value: /^\d{6}$/, message: 'Enter 6-digit PIN' },
                      })}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold">City *</label>
                    <input
                      className={`form-control ${errors.city ? 'is-invalid' : ''}`}
                      {...register('city', { required: 'City is required' })}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold">State *</label>
                    <input
                      className={`form-control ${errors.state ? 'is-invalid' : ''}`}
                      {...register('state', { required: 'State is required' })}
                    />
                  </div>
                </div>

                <div className="form-check mt-3">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    id="sameBilling"
                    checked={sameBilling}
                    onChange={(e) => setSameBilling(e.target.checked)}
                  />
                  <label className="form-check-label small" htmlFor="sameBilling">
                    Billing address is the same as shipping address
                  </label>
                </div>

                {!sameBilling && (
                  <div className="row g-3 mt-2 pt-3 border-top">
                    <div className="col-12">
                      <input
                        className="form-control form-control-sm"
                        placeholder="Billing Street Address"
                        {...register('billingStreet')}
                      />
                    </div>
                    <div className="col-md-4">
                      <input
                        className="form-control form-control-sm"
                        placeholder="Billing City"
                        {...register('billingCity')}
                      />
                    </div>
                    <div className="col-md-4">
                      <input
                        className="form-control form-control-sm"
                        placeholder="Billing State"
                        {...register('billingState')}
                      />
                    </div>
                    <div className="col-md-4">
                      <input
                        className="form-control form-control-sm"
                        placeholder="Billing PIN"
                        {...register('billingPincode')}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Payment Method */}
              <div className="np-card p-4">
                <h5 className="fw-bold mb-3">2. Payment Method</h5>
                <div className="d-flex flex-column gap-3">
                  <label
                    className={`p-3 rounded-3 border d-flex align-items-center gap-3 cursor-pointer ${
                      paymentMethod === 'RAZORPAY' ? 'border-primary bg-primary bg-opacity-10' : ''
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'RAZORPAY'}
                      onChange={() => setPaymentMethod('RAZORPAY')}
                    />
                    <CreditCard size={22} className="text-primary" />
                    <div>
                      <div className="fw-bold">Razorpay Online Payment</div>
                      <div className="small text-secondary">
                        UPI (GPay, PhonePe, Paytm), Credit/Debit Cards, Netbanking
                      </div>
                    </div>
                  </label>

                  <label
                    className={`p-3 rounded-3 border d-flex align-items-center gap-3 cursor-pointer ${
                      paymentMethod === 'COD' ? 'border-primary bg-primary bg-opacity-10' : ''
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'COD'}
                      onChange={() => setPaymentMethod('COD')}
                    />
                    <Banknote size={22} className="text-success" />
                    <div>
                      <div className="fw-bold">Cash on Delivery (COD)</div>
                      <div className="small text-secondary">Pay with cash or UPI at your doorstep</div>
                    </div>
                  </label>
                </div>
              </div>
            </div>

            {/* Order Summary */}
            <div className="col-lg-5">
              <div className="np-card p-4">
                <h5 className="fw-bold mb-3">Order Summary ({cart.items.length} items)</h5>
                <div className="d-flex flex-column gap-2 mb-3">
                  {cart.items.map((item) => (
                    <div key={item._id} className="d-flex justify-content-between small">
                      <span>
                        {item.name} × {item.quantity}
                      </span>
                      <span className="fw-semibold">{formatINR(item.price * item.quantity)}</span>
                    </div>
                  ))}
                </div>
                <hr />
                <div className="d-flex justify-content-between small mb-2">
                  <span className="text-secondary">Subtotal</span>
                  <span>{formatINR(cart.subtotal)}</span>
                </div>
                {cart.discount > 0 && (
                  <div className="d-flex justify-content-between small mb-2 text-success">
                    <span>Discount ({cart.couponCode})</span>
                    <span>−{formatINR(cart.discount)}</span>
                  </div>
                )}
                <div className="d-flex justify-content-between small mb-2">
                  <span className="text-secondary">Shipping</span>
                  <span>{cart.shippingCharge === 0 ? 'FREE' : formatINR(cart.shippingCharge)}</span>
                </div>
                <div className="d-flex justify-content-between small mb-3">
                  <span className="text-secondary">Included GST ({cart.taxRatePercent || 18}%)</span>
                  <span>{formatINR(cart.taxAmount)}</span>
                </div>
                <div className="d-flex justify-content-between fs-5 fw-bold mb-4 pt-2 border-top">
                  <span>Payable Total</span>
                  <span>{formatINR(cart.totalAmount)}</span>
                </div>

                <button
                  type="submit"
                  className="btn np-btn-primary w-100 py-2 fs-6"
                  disabled={submitting || cart.items.length === 0}
                >
                  {submitting
                    ? 'Processing...'
                    : paymentMethod === 'RAZORPAY'
                    ? `Pay ${formatINR(cart.totalAmount)} Securely`
                    : `Place COD Order (${formatINR(cart.totalAmount)})`}
                </button>

                <div className="small text-secondary text-center mt-3 d-flex align-items-center justify-content-center gap-1">
                  <ShieldCheck size={15} className="text-primary" />
                  We never store raw card numbers or CVVs.
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    </>
  );
}
