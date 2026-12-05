import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ToastContainer } from './components/ToastContainer';
import { MobileBottomNav } from './components/MobileBottomNav';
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
  ResetPasswordPage,
  SeekerRegisterPage,
} from './pages/AuthPages';
import { DocumentationPage } from './pages/DocumentationPage';
import { SeekerDashboard } from './pages/SeekerDashboard';
import { EmployerDashboard } from './pages/EmployerDashboard';
import { AdminDashboard } from './pages/AdminDashboard';
import { InterstitialAdManager } from './components/InterstitialAdManager';
import { UserRole } from './types/database';

const ProtectedWorkspace: React.FC<{
  allowedRole: UserRole;
  children: React.ReactNode;
}> = ({ allowedRole, children }) => {
  const { authLoading, currentUser, navigate, logout } = useApp();

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F3F6F8] flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-slate-200 px-8 py-7 text-center shadow-xs">
          <div className="w-7 h-7 border-2 border-[#08A66A] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm font-semibold text-[#102A43]">Verifying your session...</p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F3F6F8] pb-[calc(62px+env(safe-area-inset-bottom))] md:pb-0">
        <Navbar />
        <main className="flex-1">
          <LoginPage />
        </main>
        <Footer />
        <MobileBottomNav />
      </div>
    );
  }

  if (currentUser.role !== allowedRole) {
    const homeDashboard =
      currentUser.role === 'admin'
        ? '/dashboard/admin'
        : currentUser.role === 'employer'
          ? '/dashboard/employer'
          : '/dashboard/seeker';

    return (
      <div className="min-h-screen flex flex-col bg-[#F3F6F8] pb-[calc(62px+env(safe-area-inset-bottom))] md:pb-0">
        <Navbar />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-4 shadow-xs">
            <ShieldAlert className="w-10 h-10 text-amber-600 mx-auto" />
            <h1 className="font-display text-xl font-bold text-[#102A43]">
              Workspace Access Restricted
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              You are signed in as <strong>{currentUser.email}</strong> ({currentUser.role.replace('_', ' ')}).
              This workspace requires a <strong>{allowedRole.replace('_', ' ')}</strong> account.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 pt-2 justify-center">
              <button
                type="button"
                onClick={() => navigate(homeDashboard)}
                className="px-5 py-2.5 rounded-lg bg-[#08A66A] hover:bg-[#068957] text-white text-sm font-semibold"
              >
                Open My Dashboard
              </button>
              <button
                type="button"
                onClick={() => void logout()}
                className="px-5 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-[#102A43]"
              >
                Sign Out
              </button>
            </div>
          </div>
        </main>
        <Footer />
        <MobileBottomNav />
      </div>
    );
  }

  return <>{children}</>;
};

const AppRouter: React.FC = () => {
  const { currentPath } = useApp();

  // Protected dashboard routes render full-bleed workspace layouts without public Navbar/Footer
  if (currentPath === '/dashboard/seeker') {
    return (
      <ProtectedWorkspace allowedRole="job_seeker">
        <SeekerDashboard />
      </ProtectedWorkspace>
    );
  }
  if (currentPath === '/wishlist') {
    return (
      <ProtectedWorkspace allowedRole="job_seeker">
        <SeekerDashboard initialTab="saved" />
      </ProtectedWorkspace>
    );
  }
  if (currentPath === '/profile') {
    return (
      <ProtectedWorkspace allowedRole="job_seeker">
        <SeekerDashboard initialTab="profile" />
      </ProtectedWorkspace>
    );
  }
  if (currentPath === '/dashboard/employer') {
    return (
      <ProtectedWorkspace allowedRole="employer">
        <EmployerDashboard />
      </ProtectedWorkspace>
    );
  }
  if (currentPath === '/post-job') {
    return (
      <ProtectedWorkspace allowedRole="employer">
        <EmployerDashboard initialTab="post-job" />
      </ProtectedWorkspace>
    );
  }
  if (currentPath === '/dashboard/admin') {
    return (
      <ProtectedWorkspace allowedRole="admin">
        <AdminDashboard />
      </ProtectedWorkspace>
    );
  }

  const renderPublicPage = () => {
    if (currentPath === '/' || currentPath === '') return <HomePage />;
    if (currentPath === '/jobs') return <BrowseJobsPage />;
    if (currentPath.startsWith('/jobs/')) {
      const id = currentPath.replace('/jobs/', '').split('/')[0];
      return <JobDetailsPage jobId={id} />;
    }
    if (currentPath === '/companies') return <BrowseCompaniesPage />;
    if (currentPath.startsWith('/companies/')) {
      const id = currentPath.replace('/companies/', '').split('/')[0];
      return <CompanyProfilePage companyId={id} />;
    }
    if (currentPath === '/career-advice') return <CareerAdvicePage />;
    if (currentPath === '/about') return <AboutUsPage />;
    if (currentPath === '/contact') return <ContactUsPage />;
    if (currentPath === '/login') return <LoginPage />;
    if (currentPath === '/register/seeker') return <SeekerRegisterPage />;
    if (currentPath === '/register/employer') return <EmployerRegisterPage />;
    if (currentPath === '/forgot-password') return <ForgotPasswordPage />;
    if (currentPath === '/reset-password') return <ResetPasswordPage />;
    if (currentPath === '/documentation') return <DocumentationPage />;
    return <HomePage />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F6F8] pb-[calc(62px+env(safe-area-inset-bottom))] md:pb-0">
      <Navbar />
      <main className="flex-1">{renderPublicPage()}</main>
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
