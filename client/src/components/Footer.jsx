import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, ShieldCheck, Truck, RefreshCw } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export default function Footer() {
  const { settings, categories } = useStore();

  return (
    <footer className="bg-dark text-light pt-5 pb-4 mt-5 no-print">
      <div className="container">
        <div className="row g-4 pb-4 border-bottom border-secondary border-opacity-25">
          <div className="col-lg-4">
            <div className="d-flex align-items-center gap-2 mb-3">
              <span
                className="d-inline-flex align-items-center justify-content-center rounded-3 text-white fw-bold"
                style={{ width: 34, height: 34, backgroundColor: '#2563EB' }}
              >
                YP
              </span>
              <span className="font-display fw-bold fs-4">{settings?.storeName || 'YashPromoter'}</span>
            </div>
            <p className="text-secondary small mb-3" style={{ maxWidth: 340 }}>
              {settings?.tagline ||
                'Precision smartwatches, ANC audio, GaN chargers, and everyday smart accessories engineered for reliability.'}
            </p>
            <div className="d-flex flex-column gap-2 small text-secondary">
              <div className="d-flex align-items-center gap-2">
                <Mail size={15} className="text-info" />
                <span>{settings?.supportEmail || 'support@yashpromoter.in'}</span>
              </div>
              <div className="d-flex align-items-center gap-2">
                <Phone size={15} className="text-info" />
                <span>{settings?.supportPhone || '+91 80 4568 9200'}</span>
              </div>
              <div className="d-flex align-items-start gap-2">
                <MapPin size={15} className="text-info flex-shrink-0 mt-1" />
                <span>{settings?.businessAddress || 'Bengaluru, Karnataka, India'}</span>
              </div>
            </div>
          </div>

          <div className="col-6 col-lg-2">
            <h6 className="fw-semibold mb-3">Shop</h6>
            <ul className="list-unstyled d-flex flex-column gap-2 small">
              <li>
                <Link to="/products" className="text-secondary text-decoration-none">
                  All Products
                </Link>
              </li>
              {categories.slice(0, 5).map((cat) => (
                <li key={cat._id}>
                  <Link
                    to={`/products?category=${cat.slug}`}
                    className="text-secondary text-decoration-none"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="col-6 col-lg-3">
            <h6 className="fw-semibold mb-3">Customer Care</h6>
            <ul className="list-unstyled d-flex flex-column gap-2 small">
              <li>
                <Link to="/track-order" className="text-secondary text-decoration-none">
                  Track Your Order
                </Link>
              </li>
              <li>
                <Link to="/account" className="text-secondary text-decoration-none">
                  My Account & Wishlist
                </Link>
              </li>
              <li>
                <Link to="/policy/shipping" className="text-secondary text-decoration-none">
                  Shipping Policy
                </Link>
              </li>
              <li>
                <Link to="/policy/returns" className="text-secondary text-decoration-none">
                  Returns & Replacement
                </Link>
              </li>
              <li>
                <Link to="/policy/warranty" className="text-secondary text-decoration-none">
                  Warranty Information
                </Link>
              </li>
            </ul>
          </div>

          <div className="col-lg-3">
            <h6 className="fw-semibold mb-3">Policies & Trust</h6>
            <ul className="list-unstyled d-flex flex-column gap-2 small mb-3">
              <li>
                <Link to="/policy/privacy" className="text-secondary text-decoration-none">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/policy/terms" className="text-secondary text-decoration-none">
                  Terms of Service
                </Link>
              </li>
            </ul>
            <div className="d-flex flex-wrap gap-2 small text-secondary">
              <span className="badge bg-secondary bg-opacity-25 text-light fw-normal py-2 px-2">
                <ShieldCheck size={14} className="me-1" /> Razorpay Secured
              </span>
              <span className="badge bg-secondary bg-opacity-25 text-light fw-normal py-2 px-2">
                <Truck size={14} className="me-1" /> Pan-India Delivery
              </span>
              <span className="badge bg-secondary bg-opacity-25 text-light fw-normal py-2 px-2">
                <RefreshCw size={14} className="me-1" /> 7-Day Replacement
              </span>
            </div>
          </div>
        </div>

        <div className="d-flex flex-column flex-md-row justify-content-between align-items-center pt-3 small text-secondary gap-2">
          <span>© {new Date().getFullYear()} {settings?.storeName || 'YashPromoter'} E-Commerce. All rights reserved.</span>
          <span>Prices inclusive of applicable GST • Authentic hardware & transparent specs</span>
        </div>
      </div>
    </footer>
  );
}
