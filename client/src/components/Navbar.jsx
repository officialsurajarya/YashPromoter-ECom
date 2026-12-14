import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ShoppingBag, User, Truck, ShieldCheck, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { itemCount } = useCart();
  const { settings, categories } = useStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchTerm.trim())}`);
      setMobileOpen(false);
    } else {
      navigate('/products');
    }
  };

  return (
    <header className="sticky-top no-print">
      {settings?.announcementActive && (
        <div className="np-announcement py-2 px-3 text-center">
          <div className="container d-flex align-items-center justify-content-center gap-2">
            <ShieldCheck size={15} className="text-info flex-shrink-0" />
            <span>{settings.announcementText}</span>
          </div>
        </div>
      )}

      <nav className="np-navbar py-2">
        <div className="container">
          <div className="d-flex align-items-center justify-content-between gap-3">
            <Link to="/" className="d-flex align-items-center gap-2 text-decoration-none">
              <span
                className="d-inline-flex align-items-center justify-content-center rounded-3 text-white fw-bold"
                style={{ width: 36, height: 36, backgroundColor: '#2563EB' }}
              >
                YP
              </span>
              <span className="font-display fw-bold fs-4 text-dark">
                {settings?.storeName || 'YashPromoter'}
              </span>
            </Link>

            <form
              onSubmit={handleSearch}
              className="d-none d-lg-flex flex-grow-1 mx-4"
              style={{ maxWidth: 460 }}
            >
              <div className="input-group">
                <input
                  type="search"
                  className="form-control bg-light border-end-0"
                  placeholder="Search smartwatches, ANC earbuds, GaN chargers..."
                  aria-label="Search products"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                <button className="btn btn-light border border-start-0" type="submit" aria-label="Submit search">
                  <Search size={18} className="text-secondary" />
                </button>
              </div>
            </form>

            <div className="d-none d-lg-flex align-items-center gap-3">
              <Link to="/products" className="nav-link fw-medium text-dark px-2">
                Shop All
              </Link>
              <Link
                to="/track-order"
                className="nav-link fw-medium text-secondary d-flex align-items-center gap-1 px-2"
              >
                <Truck size={16} />
                <span>Track Order</span>
              </Link>

              {user ? (
                <div className="dropdown">
                  <button
                    className="btn btn-light btn-sm d-flex align-items-center gap-2 dropdown-toggle rounded-pill px-3"
                    type="button"
                    data-bs-toggle="dropdown"
                    aria-expanded="false"
                  >
                    <User size={16} />
                    <span>{user.name.split(' ')[0]}</span>
                  </button>
                  <ul className="dropdown-menu dropdown-menu-end shadow-sm border">
                    <li>
                      <Link className="dropdown-item" to="/account">
                        My Account & Orders
                      </Link>
                    </li>
                    {user.role === 'admin' && (
                      <li>
                        <Link className="dropdown-item fw-semibold text-primary" to="/admin">
                          Admin Dashboard
                        </Link>
                      </li>
                    )}
                    <li>
                      <hr className="dropdown-divider" />
                    </li>
                    <li>
                      <button className="dropdown-item text-danger" onClick={logout}>
                        Logout
                      </button>
                    </li>
                  </ul>
                </div>
              ) : (
                <Link
                  to="/login"
                  className="btn btn-outline-dark btn-sm rounded-pill px-3 d-flex align-items-center gap-1"
                >
                  <User size={15} />
                  <span>Login</span>
                </Link>
              )}

              <Link
                to="/cart"
                className="btn np-btn-primary btn-sm rounded-pill px-3 d-flex align-items-center gap-2 position-relative"
              >
                <ShoppingBag size={16} />
                <span>Cart</span>
                {itemCount > 0 && (
                  <span className="badge bg-white text-primary rounded-pill">{itemCount}</span>
                )}
              </Link>
            </div>

            <div className="d-flex d-lg-none align-items-center gap-2">
              <Link to="/cart" className="btn btn-light position-relative p-2 rounded-3" aria-label="Cart">
                <ShoppingBag size={20} />
                {itemCount > 0 && (
                  <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-primary">
                    {itemCount}
                  </span>
                )}
              </Link>
              <button
                className="btn btn-light p-2 rounded-3"
                onClick={() => setMobileOpen(!mobileOpen)}
                aria-label="Toggle Menu"
              >
                {mobileOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </div>

          {mobileOpen && (
            <div className="d-lg-none pt-3 pb-2 border-top mt-2">
              <form onSubmit={handleSearch} className="mb-3">
                <div className="input-group">
                  <input
                    type="search"
                    className="form-control bg-light"
                    placeholder="Search products..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                  <button className="btn np-btn-primary" type="submit">
                    <Search size={16} />
                  </button>
                </div>
              </form>
              <div className="d-flex flex-column gap-2">
                <Link to="/products" className="nav-link py-1 fw-medium" onClick={() => setMobileOpen(false)}>
                  All Products
                </Link>
                {categories.slice(0, 5).map((cat) => (
                  <Link
                    key={cat._id}
                    to={`/products?category=${cat.slug}`}
                    className="nav-link py-1 text-secondary"
                    onClick={() => setMobileOpen(false)}
                  >
                    {cat.name}
                  </Link>
                ))}
                <Link to="/track-order" className="nav-link py-1 fw-medium" onClick={() => setMobileOpen(false)}>
                  Track Order
                </Link>
                <Link
                  to={user ? '/account' : '/login'}
                  className="nav-link py-1 fw-medium text-primary"
                  onClick={() => setMobileOpen(false)}
                >
                  {user ? `Account (${user.name})` : 'Login / Register'}
                </Link>
                {user?.role === 'admin' && (
                  <Link to="/admin" className="nav-link py-1 fw-bold text-dark" onClick={() => setMobileOpen(false)}>
                    Admin Dashboard
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}
