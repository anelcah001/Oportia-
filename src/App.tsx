import { Navigate, Route, Routes } from "react-router-dom";
import HomePage from "../pages/_index";
import OpportunityPage from "../pages/opportunity.$opportunityId";
import SignInPage from "../pages/sign-in";
import SignUpPage from "../pages/sign-up";
import AuthCallbackPage from "../pages/auth.callback";
import ForgotPasswordPage from "../pages/forgot-password";
import ResetPasswordPage from "../pages/reset-password";
import ProfilePage from "../pages/profile";
import SavedPage from "../pages/saved";
import ApplicationsPage from "../pages/applications";
import NewsPage from "../pages/news";
import HowItWorksPage from "../pages/how-it-works";
import PrivacyPage from "../pages/privacy";
import TermsPage from "../pages/terms";
import AdminPage from "../pages/admin";
import AdminGuidesPage from "../pages/admin.guides";
import AdminNewsPage from "../pages/admin.news";
import AdminReportsPage from "../pages/admin.reports";
import ProviderPage from "../pages/provider";
import AdminProviderSubmissionsPage from "../pages/admin.provider-submissions";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/opportunities" element={<Navigate to="/" replace />} />
      <Route path="/opportunity/:opportunityId" element={<OpportunityPage />} />
      <Route path="/sign-in" element={<SignInPage />} />
      <Route path="/sign-up" element={<SignUpPage />} />
      <Route path="/auth/callback" element={<AuthCallbackPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="/saved" element={<SavedPage />} />
      <Route path="/applications" element={<ApplicationsPage />} />
      <Route path="/news" element={<NewsPage />} />
      <Route path="/how-it-works" element={<HowItWorksPage />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/admin" element={<AdminPage />} />
      <Route path="/admin/sources" element={<Navigate to="/admin#source-directory" replace />} />
      <Route path="/admin/discovery" element={<Navigate to="/admin#discovery" replace />} />
      <Route path="/admin/guides" element={<AdminGuidesPage />} />
      <Route path="/admin/news" element={<AdminNewsPage />} />
      <Route path="/admin/reports" element={<AdminReportsPage />} />
      <Route path="/provider" element={<ProviderPage />} />
      <Route path="/admin/provider-submissions" element={<AdminProviderSubmissionsPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
