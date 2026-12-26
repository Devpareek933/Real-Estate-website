import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { useRouter } from '../context/RouterContext.tsx';

export function Navbar() {
  const { pathname, navigate } = useRouter();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { label: 'Properties', href: '/properties' },
    { label: 'Villas', href: '/properties?propertyType=villa' },
    { label: 'Saved', href: '/saved' },
    { label: 'Admin', href: '/admin' },
  ];

  const handleNav = (href: string) => {
    setMobileOpen(false);
    navigate(href);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E4E5E0] bg-[#F7F7F4]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleNav('/');
          }}
          className="font-display text-xl font-semibold tracking-tight text-[#14181F] whitespace-nowrap shrink-0"
        >
          Sikar Real-Estaters
        </a>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#525B68]"
          aria-label="Primary"
        >
          {navItems.map((item) => {
            const active =
              item.href === '/properties'
                ? pathname === '/properties'
                : pathname === item.href.split('?')[0];
            return (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => {
                  e.preventDefault();
                  handleNav(item.href);
                }}
                className={`whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#14181F] hover:underline underline-offset-4 ${
                  active ? 'text-[#14181F] underline' : ''
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={() => void logout().then(() => handleNav('/'))}
              className="hidden sm:inline-flex items-center justify-center rounded-md bg-[#14181F] px-4 py-2 text-xs font-medium text-white transition-colors duration-150 hover:bg-[#272F3A] whitespace-nowrap shrink-0"
              title={`Signed in as ${user.email}`}
            >
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleNav('/login')}
              className="hidden sm:inline-flex items-center justify-center rounded-md bg-[#065F46] px-4 py-2 text-xs font-medium text-white transition-colors duration-150 hover:bg-[#047857] whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md text-[#14181F] hover:bg-[#E4E5E0]/60 md:hidden"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="border-t border-[#E4E5E0] bg-[#FFFFFF] px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => {
                  e.preventDefault();
                  handleNav(item.href);
                }}
                className="flex min-h-[44px] items-center rounded-md px-3 text-sm font-medium text-[#14181F] hover:bg-[#F7F7F4]"
              >
                {item.label}
              </a>
            ))}
            <div className="mt-2 border-t border-[#E4E5E0] pt-3">
              {user ? (
                <button
                  type="button"
                  onClick={() => void logout().then(() => handleNav('/'))}
                  className="flex min-h-[44px] w-full items-center justify-center rounded-md bg-[#14181F] px-4 text-sm font-medium text-white"
                >
                  Sign Out ({user.name.split(' ')[0]})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleNav('/login')}
                  className="flex min-h-[44px] w-full items-center justify-center rounded-md bg-[#065F46] px-4 text-sm font-medium text-white"
                >
                  Sign In
                </button>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
