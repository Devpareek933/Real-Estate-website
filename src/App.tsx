import { Footer } from './components/Footer.tsx';
import { Navbar } from './components/Navbar.tsx';
import { AuthProvider } from './context/AuthContext.tsx';
import { RouterProvider, useRouter } from './context/RouterContext.tsx';
import { AdminPage } from './pages/AdminPage.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { PropertiesPage } from './pages/PropertiesPage.tsx';
import { PropertyDetailPage } from './pages/PropertyDetailPage.tsx';
import { SavedPage } from './pages/SavedPage.tsx';

function AppRoutes() {
  const { pathname, navigate } = useRouter();

  const renderPage = () => {
    if (pathname === '/' || pathname === '') return <HomePage />;
    if (pathname === '/properties') return <PropertiesPage />;
    if (pathname.startsWith('/properties/')) {
      const slug = decodeURIComponent(pathname.slice('/properties/'.length));
      if (slug) return <PropertyDetailPage slug={slug} />;
    }
    if (pathname === '/login') return <AuthPage mode="login" />;
    if (pathname === '/register') return <AuthPage mode="register" />;
    if (pathname === '/saved') return <SavedPage />;
    if (pathname === '/admin') return <AdminPage />;

    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-display text-3xl font-medium text-[#14181F]">Page not found</h1>
        <p className="mt-2 text-sm text-[#525B68]">
          The page you requested does not exist on Sikar Real-Estaters.
        </p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="mt-6 rounded-md bg-[#065F46] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#047857]"
        >
          Back to Home
        </button>
      </div>
    );
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F7F4] text-[#14181F]">
      <Navbar />
      <main className="flex-1">{renderPage()}</main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <RouterProvider>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </RouterProvider>
  );
}
