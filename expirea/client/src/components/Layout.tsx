import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { FileCheck2, Menu, Moon, Sun, X } from 'lucide-react';
import { en } from '../locales/en';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { useCompare } from '../contexts/CompareContext';
import { useToast } from '../contexts/ToastContext';
import { Button } from './ui/Button';
import { DisclaimerBanner } from './DisclaimerBanner';

export function Layout({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const { slugs } = useCompare();
  const { notify } = useToast();
  const navigate = useNavigate();

  const compareLabel = slugs.length > 0 ? `${en.nav.compare} (${slugs.length})` : en.nav.compare;

  const navItems = [
    { to: '/', label: en.nav.home, end: true },
    { to: '/documents', label: en.nav.documents },
    { to: '/compare', label: compareLabel },
    { to: '/my-documents', label: en.nav.myDocuments },
    { to: '/records', label: en.nav.records },
    { to: '/assistant', label: en.nav.assistant },
    ...(user?.role === 'admin' ? [{ to: '/admin', label: en.nav.admin }] : []),
  ];

  const handleLogout = async () => {
    try {
      await logout();
      setMenuOpen(false);
      notify('Signed out.', 'info');
      navigate('/');
    } catch {
      notify('Could not sign out. Please try again.', 'error');
    }
  };

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        {en.skipToMain}
      </a>

      <header className="app-header">
        <div className="container app-header-inner">
          <Link to="/" className="brand-link" onClick={() => setMenuOpen(false)}>
            <FileCheck2 size={22} aria-hidden="true" />
            <span>{en.appName}</span>
          </Link>

          <nav className="desktop-nav" aria-label="Primary navigation">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="header-actions">
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleTheme}
              aria-label={theme === 'light' ? en.nav.switchToDark : en.nav.switchToLight}
            >
              {theme === 'light' ? (
                <Moon size={18} aria-hidden="true" />
              ) : (
                <Sun size={18} aria-hidden="true" />
              )}
            </Button>

            {user ? (
              <Button variant="secondary" size="sm" onClick={handleLogout} className="desktop-nav">
                {en.nav.logout}
              </Button>
            ) : (
              <Link to="/login" className="btn btn-primary btn-sm desktop-nav">
                {en.nav.login}
              </Link>
            )}

            <Button
              variant="ghost"
              size="sm"
              className="mobile-menu-btn"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={menuOpen ? en.nav.closeMenu : en.nav.openMenu}
            >
              {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
            </Button>
          </div>
        </div>

        {menuOpen && (
          <nav
            id="mobile-nav-drawer"
            className="mobile-drawer"
            aria-label="Mobile navigation"
          >
            <ul className="mobile-nav-list">
              {navItems.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                    onClick={() => setMenuOpen(false)}
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
              <li>
                {user ? (
                  <Button
                    variant="secondary"
                    style={{ width: '100%', marginTop: 'var(--space-2)' }}
                    onClick={handleLogout}
                  >
                    {en.nav.logout} ({user.name})
                  </Button>
                ) : (
                  <Link
                    to="/login"
                    className="btn btn-primary"
                    style={{ width: '100%', marginTop: 'var(--space-2)' }}
                    onClick={() => setMenuOpen(false)}
                  >
                    {en.nav.login}
                  </Link>
                )}
              </li>
            </ul>
          </nav>
        )}
      </header>

      <main id="main-content" className="app-main" tabIndex={-1}>
        <div className="container">{children}</div>
      </main>

      <footer className="app-footer">
        <div className="container footer-grid">
          <DisclaimerBanner />
          <div className="row-between">
            <div>
              <strong>{en.appName}</strong> — {en.footer.tagline}
              <div className="muted">{en.footer.noNumbers}</div>
            </div>
            <div className="footer-links">
              <Link to="/privacy">{en.nav.privacy}</Link>
              <Link to="/styleguide">{en.nav.styleguide}</Link>
              <Link to="/documents">{en.nav.documents}</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
