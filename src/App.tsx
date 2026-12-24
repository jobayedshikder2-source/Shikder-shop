/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {AnimatePresence, MotionConfig} from 'framer-motion';
import {ShopProvider, useShop} from './context/ShopContext';
import {CartDrawer, MobileBottomNav, ShopFooter, ShopHeader, WhatsAppSupportButton} from './components/ShopChrome';
import {OfflineIndicator} from './components/PWAControls';
import {CompareFloatingBar, QuickViewModal} from './components/QuickViewCompare';
import {AnimatedPage} from './components/motion';
import {HomePage} from './pages/HomePage';
import {CatalogPage, ProductDetailsPage} from './pages/CatalogPages';
import {CartPage, CheckoutPage, WishlistPage} from './pages/CartCheckoutPages';
import {
  AuthPage,
  InfoPage,
  NotificationsPage,
  OrdersPage,
  ProfilePage,
  TrackingPage,
} from './pages/AccountInfoPages';
import {AdminDashboard} from './pages/AdminDashboard';

const ShopRouter: React.FC = () => {
  const {route, routeParam} = useShop();

  const renderPage = () => {
    switch (route) {
      case 'home':
        return <HomePage />;
      case 'products':
        return <CatalogPage mode="products" />;
      case 'categories':
        return <CatalogPage mode="categories" />;
      case 'search':
        return <CatalogPage mode="search" />;
      case 'product':
        return <ProductDetailsPage />;
      case 'cart':
        return <CartPage />;
      case 'wishlist':
        return <WishlistPage />;
      case 'checkout':
        return <CheckoutPage />;
      case 'login':
        return <AuthPage mode="login" />;
      case 'register':
        return <AuthPage mode="register" />;
      case 'forgot-password':
        return <AuthPage mode="forgot-password" />;
      case 'profile':
        return <ProfilePage />;
      case 'orders':
        return <OrdersPage />;
      case 'tracking':
        return <TrackingPage />;
      case 'notifications':
        return <NotificationsPage />;
      case 'contact':
        return <InfoPage kind="contact" />;
      case 'about':
        return <InfoPage kind="about" />;
      case 'faq':
        return <InfoPage kind="faq" />;
      case 'privacy':
        return <InfoPage kind="privacy" />;
      case 'terms':
        return <InfoPage kind="terms" />;
      case 'returns':
        return <InfoPage kind="returns" />;
      case 'admin':
        return <AdminDashboard />;
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col relative text-slate-900 dark:text-slate-100">
      <div className="glass-backdrop" aria-hidden="true" />
      <ShopHeader />
      <main className="flex-1">
        <AnimatePresence mode="wait">
          <AnimatedPage pageKey={`${route}-${routeParam || ''}`}>
            {renderPage()}
          </AnimatedPage>
        </AnimatePresence>
      </main>
      <div className={route === 'product' ? 'pb-24 md:pb-0' : 'pb-20 md:pb-0'}>
        <ShopFooter />
      </div>
      <MobileBottomNav />
      <WhatsAppSupportButton />
      <CartDrawer />
      <QuickViewModal />
      <CompareFloatingBar />
      <OfflineIndicator />
    </div>
  );
};

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ShopProvider>
        <ShopRouter />
      </ShopProvider>
    </MotionConfig>
  );
}
