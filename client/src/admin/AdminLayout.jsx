import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  Tag,
  MessageSquare,
  Settings,
  ArrowLeft,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AdminLayout() {
  const { user, logout } = useAuth();

  return (
    <div className="container-fluid">
      <div className="row">
        <aside className="col-lg-2 np-admin-sidebar p-3 d-flex flex-column no-print">
          <div className="d-flex align-items-center gap-2 px-2 py-2 mb-4">
            <span
              className="d-inline-flex align-items-center justify-content-center rounded-3 text-white fw-bold"
              style={{ width: 32, height: 32, backgroundColor: '#2563EB' }}
            >
              YP
            </span>
            <div>
              <div className="fw-bold text-white lh-1">YashPromoter</div>
              <small className="text-secondary" style={{ fontSize: '0.72rem' }}>
                Admin Console
              </small>
            </div>
          </div>

          <nav className="d-flex flex-column gap-1 flex-grow-1">
            <NavLink to="/admin" end className="np-admin-link">
              <LayoutDashboard size={17} /> Dashboard
            </NavLink>
            <NavLink to="/admin/products" className="np-admin-link">
              <Package size={17} /> Products & Categories
            </NavLink>
            <NavLink to="/admin/orders" className="np-admin-link">
              <ShoppingCart size={17} /> Orders & Invoices
            </NavLink>
            <NavLink to="/admin/customers" className="np-admin-link">
              <Users size={17} /> Customers
            </NavLink>
            <NavLink to="/admin/coupons" className="np-admin-link">
              <Tag size={17} /> Coupons
            </NavLink>
            <NavLink to="/admin/reviews" className="np-admin-link">
              <MessageSquare size={17} /> Reviews
            </NavLink>
            <NavLink to="/admin/settings" className="np-admin-link">
              <Settings size={17} /> Store & Audit Logs
            </NavLink>
          </nav>

          <div className="border-top border-secondary border-opacity-25 pt-3 mt-3 d-flex flex-column gap-2">
            <div className="px-2 small text-secondary">Signed in as {user?.name}</div>
            <Link to="/" className="np-admin-link">
              <ArrowLeft size={16} /> Back to Storefront
            </Link>
            <button onClick={logout} className="btn btn-outline-light btn-sm d-flex align-items-center justify-content-center gap-2">
              <LogOut size={15} /> Logout
            </button>
          </div>
        </aside>

        <main className="col-lg-10 bg-light min-vh-100 p-4">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
