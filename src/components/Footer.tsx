import { useRouter } from '../context/RouterContext.tsx';

export function Footer() {
  const { navigate } = useRouter();

  const go = (href: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    navigate(href);
  };

  return (
    <footer className="border-t border-[#E4E5E0] bg-[#FFFFFF]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <p className="font-display text-xl font-semibold tracking-tight text-[#14181F]">
              Sikar Real-Estaters
            </p>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#525B68]">
              RERA-registered residential and commercial property advisory serving
              Mumbai, Bengaluru, Hyderabad, Pune, Gurugram, and North Goa.
            </p>
            <p className="mt-4 text-xs text-[#525B68]">
              Advisory Desk: +91 22 4890 3100 · hello@sikarrealestaters.example
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#14181F]">Browse</p>
            <ul className="mt-3 space-y-2 text-sm text-[#525B68]">
              <li>
                <a href="/properties" onClick={go('/properties')} className="hover:text-[#14181F]">
                  All Properties
                </a>
              </li>
              <li>
                <a
                  href="/properties?propertyType=apartment"
                  onClick={go('/properties?propertyType=apartment')}
                  className="hover:text-[#14181F]"
                >
                  Apartments
                </a>
              </li>
              <li>
                <a
                  href="/properties?propertyType=villa"
                  onClick={go('/properties?propertyType=villa')}
                  className="hover:text-[#14181F]"
                >
                  Villas
                </a>
              </li>
              <li>
                <a
                  href="/properties?propertyType=plot"
                  onClick={go('/properties?propertyType=plot')}
                  className="hover:text-[#14181F]"
                >
                  Residential Plots
                </a>
              </li>
              <li>
                <a
                  href="/properties?propertyType=commercial"
                  onClick={go('/properties?propertyType=commercial')}
                  className="hover:text-[#14181F]"
                >
                  Commercial Spaces
                </a>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#14181F]">Account</p>
            <ul className="mt-3 space-y-2 text-sm text-[#525B68]">
              <li>
                <a href="/saved" onClick={go('/saved')} className="hover:text-[#14181F]">
                  Saved Properties
                </a>
              </li>
              <li>
                <a href="/login" onClick={go('/login')} className="hover:text-[#14181F]">
                  Sign In
                </a>
              </li>
              <li>
                <a href="/register" onClick={go('/register')} className="hover:text-[#14181F]">
                  Create Account
                </a>
              </li>
              <li>
                <a href="/admin" onClick={go('/admin')} className="hover:text-[#14181F]">
                  Admin Dashboard
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-[#E4E5E0] pt-6 text-xs text-[#525B68] sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Sikar Real-Estaters Private Limited.</p>
          <p>All pricing listed in Indian Rupees (INR). Subject to site verification.</p>
        </div>
      </div>
    </footer>
  );
}
