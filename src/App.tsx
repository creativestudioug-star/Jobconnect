import React, { Suspense, lazy, useEffect, useRef } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { ThemeProvider } from './context/ThemeContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ToastContainer } from './components/ToastContainer';
import { MobileBottomNav } from './components/MobileBottomNav';
import { OfflineIndicator } from './components/OfflineIndicator';
import { AuthLandingPage } from './pages/AuthLandingPage';
import { HomePage } from './pages/HomePage';
import { InterstitialAdManager } from './components/InterstitialAdManager';
import { UserRole } from './types/database';

const BrowseJobsPage = lazy(() =>
  import('./pages/BrowseJobsPage').then((m) => ({ default: m.BrowseJobsPage }))
);
const JobDetailsPage = lazy(() =>
  import('./pages/JobDetailsPage').then((m) => ({ default: m.JobDetailsPage }))
);
const BrowseCompaniesPage = lazy(() =>
  import('./pages/BrowseCompaniesPage').then((m) => ({ default: m.BrowseCompaniesPage }))
);
const CompanyProfilePage = lazy(() =>
  import('./pages/CompanyProfilePage').then((m) => ({ default: m.CompanyProfilePage }))
);
const CareerAdvicePage = lazy(() =>
  import('./pages/CareerAdvicePage').then((m) => ({ default: m.CareerAdvicePage }))
);
const AboutUsPage = lazy(() =>
  import('./pages/AboutUsPage').then((m) => ({ default: m.AboutUsPage }))
);
const ContactUsPage = lazy(() =>
  import('./pages/ContactUsPage').then((m) => ({ default: m.ContactUsPage }))
);
const DocumentationPage = lazy(() =>
  import('./pages/DocumentationPage').then((m) => ({ default: m.DocumentationPage }))
);
const SeekerDashboard = lazy(() =>
  import('./pages/SeekerDashboard').then((m) => ({ default: m.SeekerDashboard }))
);
const EmployerDashboard = lazy(() =>
  import('./pages/EmployerDashboard').then((m) => ({ default: m.EmployerDashboard }))
);
const AdminDashboard = lazy(() =>
  import('./pages/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);
const LoginPage = lazy(() =>
  import('./pages/AuthPages').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('./pages/AuthPages').then((m) => ({ default: m.RegisterPage }))
);
const SeekerRegisterPage = lazy(() =>
  import('./pages/AuthPages').then((m) => ({ default: m.SeekerRegisterPage }))
);
const EmployerRegisterPage = lazy(() =>
  import('./pages/AuthPages').then((m) => ({ default: m.EmployerRegisterPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('./pages/AuthPages').then((m) => ({ default: m.ForgotPasswordPage }))
);
const ResetPasswordPage = lazy(() =>
  import('./pages/AuthPages').then((m) => ({ default: m.ResetPasswordPage }))
);

const RouteFallback: React.FC = () => (
  <div
    role="status"
    aria-label="Loading page"
    className="min-h-[50dvh] flex items-center justify-center bg-[#F3F6F8] px-4"
  >
    <div className="w-8 h-8 rounded-full border-2 border-slate-300 border-t-[#047857] animate-spin" />
  </div>
);

const ProtectedWorkspace: React.FC<{
  allowedRole: UserRole;
  children: React.ReactNode;
}> = ({ allowedRole, children }) => {
  const { authLoading, currentUser, adminVerified, navigate, pushToast } = useApp();
  const redirectedRef = useRef(false);

  const isAuthorized = Boolean(
    currentUser &&
      (allowedRole === 'admin'
        ? currentUser.role === 'admin' && adminVerified
        : currentUser.role === allowedRole)
  );

  useEffect(() => {
    if (authLoading) return;

    if (!currentUser) {
      if (!redirectedRef.current) {
        redirectedRef.current = true;
        pushToast('Sign in required', 'Select your account type to continue.', 'info');
        navigate('/');
      }
      return;
    }

    if (!isAuthorized) {
      if (!redirectedRef.current) {
        redirectedRef.current = true;
        const homeDashboard =
          currentUser.role === 'admin' && adminVerified
            ? '/dashboard/admin'
            : currentUser.role === 'employer'
              ? '/dashboard/employer'
              : currentUser.role === 'job_seeker'
                ? '/dashboard/seeker'
                : '/';

        pushToast('Access denied', 'Redirecting you to your authorized dashboard.', 'info');
        navigate(homeDashboard);
      }
      return;
    }

    redirectedRef.current = false;
  }, [adminVerified, authLoading, currentUser, isAuthorized, navigate, pushToast]);

  if (authLoading || !currentUser || !isAuthorized) {
    return <div className="min-h-dvh bg-[#F3F6F8]" aria-busy="true" />;
  }

  return <>{children}</>;
};

const AppRouter: React.FC = () => {
  const { currentPath, currentUser } = useApp();
  const cleanPath = currentPath.split('?')[0] || '/';

  // Protected Job Seeker workspace routes
  if (cleanPath === '/dashboard/seeker') {
    return (
      <ProtectedWorkspace allowedRole="job_seeker">
        <SeekerDashboard />
      </ProtectedWorkspace>
    );
  }
  if (cleanPath === '/applications') {
    if (currentUser?.role === 'employer') {
      return (
        <ProtectedWorkspace allowedRole="employer">
          <EmployerDashboard initialTab="my-applications" />
        </ProtectedWorkspace>
      );
    }
    return (
      <ProtectedWorkspace allowedRole="job_seeker">
        <SeekerDashboard initialTab="applications" />
      </ProtectedWorkspace>
    );
  }
  if (cleanPath === '/wishlist') {
    return (
      <ProtectedWorkspace allowedRole="job_seeker">
        <SeekerDashboard initialTab="saved" />
      </ProtectedWorkspace>
    );
  }
  if (cleanPath === '/profile') {
    return (
      <ProtectedWorkspace allowedRole="job_seeker">
        <SeekerDashboard initialTab="profile" />
      </ProtectedWorkspace>
    );
  }

  // Protected Employer workspace routes
  if (cleanPath === '/dashboard/employer') {
    return (
      <ProtectedWorkspace allowedRole="employer">
        <EmployerDashboard initialTab="overview" />
      </ProtectedWorkspace>
    );
  }
  if (cleanPath === '/post-job') {
    return (
      <ProtectedWorkspace allowedRole="employer">
        <EmployerDashboard initialTab="post-job" />
      </ProtectedWorkspace>
    );
  }
  if (cleanPath === '/manage-jobs') {
    return (
      <ProtectedWorkspace allowedRole="employer">
        <EmployerDashboard initialTab="vacancies" />
      </ProtectedWorkspace>
    );
  }
  if (cleanPath === '/applicants') {
    return (
      <ProtectedWorkspace allowedRole="employer">
        <EmployerDashboard initialTab="applicants" />
      </ProtectedWorkspace>
    );
  }
  if (cleanPath === '/company-profile') {
    return (
      <ProtectedWorkspace allowedRole="employer">
        <EmployerDashboard initialTab="company" />
      </ProtectedWorkspace>
    );
  }

  // Protected Admin workspace route
  if (cleanPath === '/dashboard/admin') {
    return (
      <ProtectedWorkspace allowedRole="admin">
        <AdminDashboard />
      </ProtectedWorkspace>
    );
  }

  // Unified Notifications route across authenticated roles
  if (cleanPath === '/notifications') {
    if (currentUser?.role === 'employer') {
      return (
        <ProtectedWorkspace allowedRole="employer">
          <EmployerDashboard initialTab="notifications" />
        </ProtectedWorkspace>
      );
    }
    if (currentUser?.role === 'admin') {
      return (
        <ProtectedWorkspace allowedRole="admin">
          <AdminDashboard initialTab="notifications" />
        </ProtectedWorkspace>
      );
    }
    return (
      <ProtectedWorkspace allowedRole="job_seeker">
        <SeekerDashboard initialTab="notifications" />
      </ProtectedWorkspace>
    );
  }

  // Unified Support route across authenticated roles
  if (cleanPath === '/support') {
    if (currentUser?.role === 'employer') {
      return (
        <ProtectedWorkspace allowedRole="employer">
          <EmployerDashboard initialTab="support" />
        </ProtectedWorkspace>
      );
    }
    if (currentUser?.role === 'admin') {
      return (
        <ProtectedWorkspace allowedRole="admin">
          <AdminDashboard initialTab="support" />
        </ProtectedWorkspace>
      );
    }
    if (currentUser?.role === 'job_seeker') {
      return (
        <ProtectedWorkspace allowedRole="job_seeker">
          <SeekerDashboard initialTab="support" />
        </ProtectedWorkspace>
      );
    }
  }

  // Standalone SaaS Authentication Routes (no public Navbar/Footer or MobileBottomNav)
  if (cleanPath === '/login') return <LoginPage />;
  if (cleanPath === '/register') return <RegisterPage />;
  if (cleanPath === '/register/seeker') return <SeekerRegisterPage />;
  if (cleanPath === '/register/employer') return <EmployerRegisterPage />;
  if (cleanPath === '/forgot-password') return <ForgotPasswordPage />;
  if (cleanPath === '/reset-password') return <ResetPasswordPage />;

  if (cleanPath === '/' || cleanPath === '') {
    if (!currentUser) return <AuthLandingPage />;
  }

  const renderPublicPage = () => {
    if (cleanPath === '/' || cleanPath === '' || cleanPath === '/home') return <HomePage />;
    if (cleanPath === '/jobs') return <BrowseJobsPage />;
    if (cleanPath.startsWith('/jobs/')) {
      const id = cleanPath.replace('/jobs/', '').split('/')[0];
      return <JobDetailsPage jobId={id} />;
    }
    if (cleanPath === '/companies') return <BrowseCompaniesPage />;
    if (cleanPath.startsWith('/companies/')) {
      const id = cleanPath.replace('/companies/', '').split('/')[0];
      return <CompanyProfilePage companyId={id} />;
    }
    if (cleanPath === '/career-advice') return <CareerAdvicePage />;
    if (cleanPath === '/about') return <AboutUsPage />;
    if (cleanPath === '/contact' || cleanPath === '/support') return <ContactUsPage />;
    if (cleanPath === '/documentation') return <DocumentationPage />;
    return currentUser ? <HomePage /> : <AuthLandingPage />;
  };

  const resolvedPublicPage = renderPublicPage();
  if (!currentUser && resolvedPublicPage.type === AuthLandingPage) {
    return <AuthLandingPage />;
  }

  return (
    <>
      <div className="min-h-dvh flex flex-col bg-[#F3F6F8] pb-[calc(68px+env(safe-area-inset-bottom))] md:pb-0 overflow-x-clip">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[80] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#00182D] focus:text-[#00E879] focus:text-sm focus:font-semibold"
        >
          Skip to main content
        </a>
        <Navbar />
        <main id="main-content" tabIndex={-1} className="flex-1 min-w-0 focus:outline-none">
          {resolvedPublicPage}
        </main>
        <Footer />
      </div>
      <MobileBottomNav />
    </>
  );
};

export default function App() {
  return (
    <ThemeProvider>
      <AppProvider>
        <Suspense fallback={<RouteFallback />}>
          <AppRouter />
        </Suspense>
        <InterstitialAdManager />
        <OfflineIndicator />
        <ToastContainer />
      </AppProvider>
    </ThemeProvider>
  );
}
