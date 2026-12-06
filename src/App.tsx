import React, { useEffect, useRef } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ToastContainer } from './components/ToastContainer';
import { MobileBottomNav } from './components/MobileBottomNav';
import { AuthLandingPage } from './pages/AuthLandingPage';
import { HomePage } from './pages/HomePage';
import { BrowseJobsPage } from './pages/BrowseJobsPage';
import { JobDetailsPage } from './pages/JobDetailsPage';
import { BrowseCompaniesPage } from './pages/BrowseCompaniesPage';
import { CompanyProfilePage } from './pages/CompanyProfilePage';
import { CareerAdvicePage } from './pages/CareerAdvicePage';
import { AboutUsPage } from './pages/AboutUsPage';
import { ContactUsPage } from './pages/ContactUsPage';
import {
  EmployerRegisterPage,
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
  ResetPasswordPage,
  SeekerRegisterPage,
} from './pages/AuthPages';
import { DocumentationPage } from './pages/DocumentationPage';
import { SeekerDashboard } from './pages/SeekerDashboard';
import { EmployerDashboard } from './pages/EmployerDashboard';
import { AdminDashboard } from './pages/AdminDashboard';
import { InterstitialAdManager } from './components/InterstitialAdManager';
import { BrandMark, BrandWordmark } from './components/BrandMark';
import { UserRole } from './types/database';

const SessionCheckScreen: React.FC<{ label?: string }> = ({
  label = 'Verifying your session...',
}) => (
  <div className="min-h-screen bg-[#F3F6F8] flex items-center justify-center p-6">
    <div className="bg-white rounded-2xl border border-slate-200 px-8 py-7 text-center shadow-xs space-y-4">
      <div className="inline-flex items-center justify-center gap-2.5">
        <BrandMark className="w-8 h-8 shrink-0" />
        <BrandWordmark variant="dark" className="text-lg" />
      </div>
      <div className="w-7 h-7 border-2 border-[#00E879] border-t-transparent rounded-full animate-spin mx-auto" />
      <p className="text-sm font-medium text-[#00182D]">{label}</p>
    </div>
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

  if (authLoading) {
    return <SessionCheckScreen />;
  }

  if (!currentUser || !isAuthorized) {
    return <SessionCheckScreen label="Redirecting to your workspace..." />;
  }

  return <>{children}</>;
};

const AppRouter: React.FC = () => {
  const { currentPath, authLoading, currentUser } = useApp();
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

  // Standalone SaaS Authentication Routes (no public Navbar/Footer or MobileBottomNav)
  if (cleanPath === '/login') return <LoginPage />;
  if (cleanPath === '/register') return <RegisterPage />;
  if (cleanPath === '/register/seeker') return <SeekerRegisterPage />;
  if (cleanPath === '/register/employer') return <EmployerRegisterPage />;
  if (cleanPath === '/forgot-password') return <ForgotPasswordPage />;
  if (cleanPath === '/reset-password') return <ResetPasswordPage />;

  if (cleanPath === '/' || cleanPath === '') {
    if (authLoading) return <SessionCheckScreen />;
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
    if (cleanPath === '/contact') return <ContactUsPage />;
    if (cleanPath === '/documentation') return <DocumentationPage />;
    return currentUser ? <HomePage /> : <AuthLandingPage />;
  };

  const resolvedPublicPage = renderPublicPage();
  if (!currentUser && resolvedPublicPage.type === AuthLandingPage) {
    return <AuthLandingPage />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F6F8] pb-[calc(68px+env(safe-area-inset-bottom))] md:pb-0">
      <Navbar />
      <main className="flex-1">{resolvedPublicPage}</main>
      <Footer />
      <MobileBottomNav />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppRouter />
      <InterstitialAdManager />
      <ToastContainer />
    </AppProvider>
  );
}
