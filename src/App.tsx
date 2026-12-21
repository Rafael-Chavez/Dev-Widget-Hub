import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import HomePage from './pages/HomePage';
import LogoTickerPage from './pages/LogoTickerPage';
import LogoShowcasePage from './pages/LogoShowcasePage';
import EmailTemplatesPage from './pages/EmailTemplatesPage';
import InstagramFeedPage from './pages/InstagramFeedPage';
import PricingTablePage from './pages/PricingTablePage';
import FAQAccordionPage from './pages/FAQAccordionPage';
import FAQEmbedTestPage from './pages/FAQEmbedTestPage';
import BlogWidgetPage from './pages/BlogWidgetPage';
import GangSheetBuilderPage from './pages/GangSheetBuilderPage';
import AnnouncementBarPage from './pages/AnnouncementBarPage';
import CountdownTimerPage from './pages/CountdownTimerPage';
import GoogleReviewsPage from './pages/GoogleReviewsPage';
import PopupWidgetPage from './pages/PopupWidgetPage';
import LocalPickupTemplatePage from './pages/LocalPickupTemplatePage';
import QuoteSentTemplatePage from './pages/QuoteSentTemplatePage';
import WelcomeEmailTemplatePage from './pages/WelcomeEmailTemplatePage';
import AccountStatementTemplatePage from './pages/AccountStatementTemplatePage';
import ForgotPasswordTemplate from './pages/ForgotPasswordTemplate';
import UserRegistrationTemplate from './pages/UserRegistrationTemplate';
import ProductionWorksheetTemplate from './pages/ProductionWorksheetTemplate';
import SpinningWheelPage from './pages/SpinningWheelPage';
import ColumnPlusPlusWidgetPage from './pages/ColumnPlusPlusWidgetPage';
import ImageHotspotPage from './pages/ImageHotspotPage';
import BeforeAfterSliderPage from './pages/BeforeAfterSliderPage';
import BackToTopPage from './pages/BackToTopPage';
import NumberCounterPage from './pages/NumberCounterPage';
import SalesNotificationPage from './pages/SalesNotificationPage';
import WhatsAppChatPage from './pages/WhatsAppChatPage';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/logo-ticker" element={<LogoTickerPage />} />
        <Route path="/logo-showcase" element={<LogoShowcasePage />} />
        <Route path="/email-templates" element={<EmailTemplatesPage />} />
        <Route path="/instagram-feed" element={<InstagramFeedPage />} />
        <Route path="/pricing-table" element={<PricingTablePage />} />
        <Route path="/faq-accordion" element={<FAQAccordionPage />} />
        <Route path="/faq-accordion/test" element={<FAQEmbedTestPage />} />
        <Route path="/blog-widget" element={<BlogWidgetPage />} />
        <Route path="/gang-sheet-builder" element={<GangSheetBuilderPage />} />
        <Route path="/announcement-bar" element={<AnnouncementBarPage />} />
        <Route path="/countdown-timer" element={<CountdownTimerPage />} />
        <Route path="/google-reviews" element={<GoogleReviewsPage />} />
        <Route path="/popup-widget" element={<PopupWidgetPage />} />
        <Route path="/local-pickup-template" element={<LocalPickupTemplatePage />} />
        <Route path="/quote-sent-template" element={<QuoteSentTemplatePage />} />
        <Route path="/welcome-email-template" element={<WelcomeEmailTemplatePage />} />
        <Route path="/account-statement-template" element={<AccountStatementTemplatePage />} />
        <Route path="/forgot-password-template" element={<ForgotPasswordTemplate />} />
        <Route path="/user-registration-template" element={<UserRegistrationTemplate />} />
        <Route path="/production-worksheet-template" element={<ProductionWorksheetTemplate />} />
        <Route path="/spinning-wheel" element={<SpinningWheelPage />} />
        <Route path="/column-plus-plus" element={<ColumnPlusPlusWidgetPage />} />
        <Route path="/image-hotspot" element={<ImageHotspotPage />} />
        <Route path="/before-after-slider" element={<BeforeAfterSliderPage />} />
        <Route path="/number-counter" element={<NumberCounterPage />} />
        <Route path="/back-to-top" element={<BackToTopPage />} />
        <Route path="/sales-notification" element={<SalesNotificationPage />} />
        <Route path="/whatsapp-chat" element={<WhatsAppChatPage />} />
      </Routes>
    </Router>
  );
}

export default App;
