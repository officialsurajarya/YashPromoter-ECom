import { useParams } from 'react-router-dom';
import SEO from '../components/SEO';

const POLICIES = {
  shipping: {
    title: 'Shipping Policy',
    body: 'Orders placed before 2:00 PM IST are dispatched the same business day. Metro cities receive deliveries in 2–3 business days; rest of India in 4–5 business days. Shipping is free on orders ₹999 and above.',
  },
  returns: {
    title: 'Returns & 7-Day Replacement Policy',
    body: 'All YashPromoter electronics are covered by a 7-day replacement guarantee for manufacturing defects, transit damage, or incorrect items received. Products must be returned with original packaging and accessories.',
  },
  warranty: {
    title: '1-Year Manufacturer Warranty',
    body: 'Every smartwatch, audio device, and GaN charger includes a 1-year official YashPromoter India warranty covering hardware and battery defects under normal use.',
  },
  privacy: {
    title: 'Privacy Policy',
    body: 'We collect only the information required to process orders, provide tracking updates, and support your warranty. Payment transactions are processed securely by Razorpay; we never store raw card numbers or CVVs.',
  },
  terms: {
    title: 'Terms of Service',
    body: 'All prices listed on YashPromoter are in Indian Rupees (INR) and inclusive of applicable GST. Coupons are subject to minimum purchase and expiry terms.',
  },
};

export default function PolicyPage() {
  const { type } = useParams();
  const policy = POLICIES[type] || POLICIES.terms;

  return (
    <>
      <SEO title={`${policy.title} | YashPromoter`} />
      <div className="container py-5" style={{ maxWidth: 780 }}>
        <div className="np-card p-4 p-md-5">
          <h1 className="h2 fw-bold mb-3">{policy.title}</h1>
          <p className="text-secondary lh-lg mb-0">{policy.body}</p>
        </div>
      </div>
    </>
  );
}
