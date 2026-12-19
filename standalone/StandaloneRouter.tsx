import { BrowserRouter, Route, Routes } from "react-router-dom";
import { StandaloneProviders } from "./StandaloneProviders";

import HomePage from "../pages/_index";
import AdminPage from "../pages/admin";
import AdminGuidesPage from "../pages/admin.guides";
import AdminNewsPage from "../pages/admin.news";
import AdminReportsPage from "../pages/admin.reports";
import ApplicationsPage from "../pages/applications";
import AuthCallbackPage from "../pages/auth.callback";
import ForgotPasswordPage from "../pages/forgot-password";
import HowItWorksPage from "../pages/how-it-works";
import MemberPage from "../pages/member";
import NewsPage from "../pages/news";
import OpportunityPage from "../pages/opportunity.$opportunityId";
import PrivacyPage from "../pages/privacy";
import ProfilePage from "../pages/profile";
import ResetPasswordPage from "../pages/reset-password";
import SavedPage from "../pages/saved";
import SignInPage from "../pages/sign-in";
import SignUpPage from "../pages/sign-up";
import TermsPage from "../pages/terms";

function NotFoundPage() {
  return (
    <main style={{ maxWidth: 680, margin: "12vh auto", padding: 24 }}>
      <p>Oportia · Discover. Verify. Apply.</p>
      <h1>That page could not be found.</h1>
      <p>The link may be outdated, or the page may have moved.</p>
      <a href="/">Return to discovery</a>
    </main>
  );
}

export function StandaloneRouter() {
  return (
    <BrowserRouter>
      <StandaloneProviders>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/admin/guides" element={<AdminGuidesPage />} />
          <Route path="/admin/news" element={<AdminNewsPage />} />
          <Route path="/admin/reports" element={<AdminReportsPage />} />
          <Route path="/applications" element={<ApplicationsPage />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/member" element={<MemberPage />} />
          <Route path="/news" element={<NewsPage />} />
          <Route path="/opportunity/:opportunityId" element={<OpportunityPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/saved" element={<SavedPage />} />
          <Route path="/sign-in" element={<SignInPage />} />
          <Route path="/sign-up" element={<SignUpPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </StandaloneProviders>
    </BrowserRouter>
  );
}
