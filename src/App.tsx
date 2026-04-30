/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { AppProvider, useApp } from './context/AppContext';
import { hasSupabaseConfig, configStatus } from './lib/supabase';

// Lazy loading all pages
const LandingPage = lazy(() => import('./pages/Landing/LandingPage'));
const LoginPage = lazy(() => import('./pages/Auth/LoginPage'));
const SignupPage = lazy(() => import('./pages/Auth/SignupPage'));
const TransitaireRegister = lazy(() => import('./pages/Auth/TransitaireRegister'));
const ClientDashboard = lazy(() => import('./pages/Client/Dashboard'));
const TransitaireDashboard = lazy(() => import('./pages/Transitaire/Dashboard'));
const Explorer = lazy(() => import('./pages/Client/Explorer'));
const ClientOrders = lazy(() => import('./pages/Client/Orders'));
const ClientProfile = lazy(() => import('./pages/Client/Profile'));
const Support = lazy(() => import('./pages/Shared/Support'));
const TransitaireReviews = lazy(() => import('./pages/Transitaire/Reviews'));
const TransitaireProfile = lazy(() => import('./pages/Client/TransitaireProfile'));
const CreateOrder = lazy(() => import('./pages/Client/CreateOrder'));
const ReviewOrder = lazy(() => import('./pages/Client/ReviewOrder'));
const ClientMessages = lazy(() => import('./pages/Client/Messages'));
const ClientChat = lazy(() => import('./pages/Client/Chat'));
const OrderTracker = lazy(() => import('./pages/OrderTracker'));
const TransitaireOrders = lazy(() => import('./pages/Transitaire/Orders'));
const TransitaireShipments = lazy(() => import('./pages/Transitaire/Shipments'));
const TransitaireSettings = lazy(() => import('./pages/Transitaire/Settings'));
const TransitairePayment = lazy(() => import('./pages/Transitaire/Payment'));
const AcceptInvitation = lazy(() => import('./pages/Auth/AcceptInvitation'));
const TransitairePaymentStatus = lazy(() => import('./pages/Transitaire/PaymentStatus'));
const TransitaireScannerPage = lazy(() => import('./pages/Transitaire/TransitaireScannerPage'));
const TransitaireMessages = lazy(() => import('./pages/Transitaire/Messages'));
const TransitaireChat = lazy(() => import('./pages/Transitaire/Chat'));
const ShopSettings = lazy(() => import('./pages/Transitaire/ShopSettings'));

// Admin Pages
const AdminLayout = lazy(() => import('./components/Admin/Layout'));
const AdminDashboard = lazy(() => import('./pages/Admin/Dashboard'));
const AdminUsersList = lazy(() => import('./pages/Admin/UsersList'));
const AdminCompaniesList = lazy(() => import('./pages/Admin/CompaniesList'));
const AdminOrdersList = lazy(() => import('./pages/Admin/OrdersList'));
const AdminMessages = lazy(() => import('./pages/Admin/Messages'));
const AdminTickets = lazy(() => import('./pages/Admin/Tickets'));
const AdminSettings = lazy(() => import('./pages/Admin/Settings'));

import RealtimeNotifications from './components/RealtimeNotifications';
import LoadingScreen from './components/LoadingScreen';
import NavigationProgressBar from './components/NavigationProgressBar';

const PageTransition = ({ children }: { children: React.ReactNode }) => (
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -10 }}
    transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
  >
    {children}
  </motion.div>
);

const ProtectedRoute = ({ children, allowedRoles }: { children: React.ReactNode, allowedRoles?: string[] }) => {
  const { user } = useApp();
  if (!user) return <Navigate to="/login" />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/" />;
  return <>{children}</>;
};

function AppRoutes() {
  const { loading } = useApp();
  const location = useLocation();

  if (!hasSupabaseConfig) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 font-sans">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-10 border border-slate-100 text-center">
          <div className="w-20 h-20 bg-amber-50 rounded-2xl flex items-center justify-center mx-auto mb-8">
            <svg className="w-10 h-10 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h2 className="text-2xl font-black text-slate-900 mb-4">Configuration Requise</h2>
          <p className="text-slate-500 mb-8 leading-relaxed">
            Pour activer les fonctionnalités de Transify, veuillez configurer votre projet Supabase dans les 
            <strong> Paramètres </strong> de l'application.
          </p>
          <div className="bg-slate-50 rounded-2xl p-6 text-left mb-8">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Variables requises :</p>
            <ul className="space-y-3">
              <li className="flex items-center justify-between text-sm font-medium">
                <div className="flex items-center gap-3 text-slate-600">
                  <div className={`w-2 h-2 rounded-full ${configStatus.url ? 'bg-emerald-500' : 'bg-slate-300'}`} /> 
                  VITE_SUPABASE_URL
                </div>
                {configStatus.url ? (
                  <span className="text-emerald-600 text-[10px] font-black uppercase bg-emerald-50 px-2 py-0.5 rounded">Configuré</span>
                ) : (
                  <span className="text-amber-600 text-[10px] font-black uppercase bg-amber-50 px-2 py-0.5 rounded">Manquant</span>
                )}
              </li>
              <li className="flex items-center justify-between text-sm font-medium">
                <div className="flex items-center gap-3 text-slate-600">
                  <div className={`w-2 h-2 rounded-full ${configStatus.key ? 'bg-emerald-500' : 'bg-slate-300'}`} /> 
                  VITE_SUPABASE_ANON_KEY
                </div>
                {configStatus.key ? (
                  <span className="text-emerald-600 text-[10px] font-black uppercase bg-emerald-50 px-2 py-0.5 rounded">Configuré</span>
                ) : (
                  <span className="text-amber-600 text-[10px] font-black uppercase bg-amber-50 px-2 py-0.5 rounded">Manquant</span>
                )}
              </li>
            </ul>
          </div>
          <p className="text-xs text-slate-400">L'application redémarrera automatiquement après avoir fourni les clés.</p>
        </div>
      </div>
    );
  }

  return (
    <AnimatePresence mode="wait">
      <Suspense fallback={<LoadingScreen />}>
        <Routes location={location}>
          <Route path="/" element={<PageTransition><LandingPage /></PageTransition>} />
          <Route path="/login" element={<PageTransition><LoginPage /></PageTransition>} />
          <Route path="/signup" element={<PageTransition><SignupPage /></PageTransition>} />
          <Route path="/accept-invitation" element={<PageTransition><AcceptInvitation /></PageTransition>} />
          <Route path="/register/transitaire" element={<PageTransition><TransitaireRegister /></PageTransition>} />
          <Route path="/track/:orderId" element={<PageTransition><OrderTracker /></PageTransition>} />
          
          {/* Client Routes */}
          <Route path="/client/*" element={
            loading ? <LoadingScreen /> : (
              <AnimatePresence mode="wait">
                <Routes location={location}>
                  <Route path="dashboard" element={<ProtectedRoute allowedRoles={['client']}><PageTransition><ClientDashboard /></PageTransition></ProtectedRoute>} />
                  <Route path="explorer" element={<ProtectedRoute allowedRoles={['client']}><PageTransition><Explorer /></PageTransition></ProtectedRoute>} />
                  <Route path="orders" element={<ProtectedRoute allowedRoles={['client']}><PageTransition><ClientOrders /></PageTransition></ProtectedRoute>} />
                  <Route path="profile" element={<ProtectedRoute allowedRoles={['client']}><PageTransition><ClientProfile /></PageTransition></ProtectedRoute>} />
                  <Route path="messages" element={<ProtectedRoute allowedRoles={['client']}><PageTransition><ClientMessages /></PageTransition></ProtectedRoute>} />
                  <Route path="chat/:id" element={<ProtectedRoute allowedRoles={['client']}><PageTransition><ClientChat /></PageTransition></ProtectedRoute>} />
                  <Route path="support" element={<ProtectedRoute allowedRoles={['client']}><PageTransition><Support /></PageTransition></ProtectedRoute>} />
                  <Route path="settings" element={<ProtectedRoute allowedRoles={['client']}><Navigate to="/client/profile?tab=settings" replace /></ProtectedRoute>} />
                  <Route path="transitaire/:id" element={<ProtectedRoute allowedRoles={['client', 'transitaire']}><PageTransition><TransitaireProfile /></PageTransition></ProtectedRoute>} />
                  <Route path="order/new/:companyId" element={<ProtectedRoute allowedRoles={['client']}><PageTransition><CreateOrder /></PageTransition></ProtectedRoute>} />
                  <Route path="review/:orderId" element={<ProtectedRoute allowedRoles={['client']}><PageTransition><ReviewOrder /></PageTransition></ProtectedRoute>} />
                </Routes>
              </AnimatePresence>
            )
          } />

          {/* Transitaire Routes */}
          <Route path="/transitaire/*" element={
            loading ? <LoadingScreen /> : (
              <ProtectedRoute allowedRoles={['transitaire']}>
                <AnimatePresence mode="wait">
                  <Routes location={location}>
                    <Route path="dashboard" element={<PageTransition><TransitaireDashboard /></PageTransition>} />
                    <Route path="orders" element={<PageTransition><TransitaireOrders /></PageTransition>} />
                    <Route path="shipments" element={<PageTransition><TransitaireShipments /></PageTransition>} />
                    <Route path="payment" element={<PageTransition><TransitairePayment /></PageTransition>} />
                    <Route path="payment-status" element={<PageTransition><TransitairePaymentStatus /></PageTransition>} />
                    <Route path="scanner" element={<PageTransition><TransitaireScannerPage /></PageTransition>} />
                    <Route path="messages" element={<PageTransition><TransitaireMessages /></PageTransition>} />
                    <Route path="chat/:id" element={<PageTransition><TransitaireChat /></PageTransition>} />
                    <Route path="shop" element={<PageTransition><ShopSettings /></PageTransition>} />
                    <Route path="reviews" element={<PageTransition><TransitaireReviews /></PageTransition>} />
                    <Route path="support" element={<PageTransition><Support /></PageTransition>} />
                    <Route path="settings" element={<PageTransition><TransitaireSettings /></PageTransition>} />
                  </Routes>
                </AnimatePresence>
              </ProtectedRoute>
            )
          } />

          {/* Admin Routes */}
          <Route path="/admin/*" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <Routes>
                <Route element={<AdminLayout />}>
                  <Route index element={<Navigate to="dashboard" replace />} />
                  <Route path="dashboard" element={<PageTransition><AdminDashboard /></PageTransition>} />
                  <Route path="users" element={<PageTransition><AdminUsersList /></PageTransition>} />
                  <Route path="companies" element={<PageTransition><AdminCompaniesList /></PageTransition>} />
                  <Route path="orders" element={<PageTransition><AdminOrdersList /></PageTransition>} />
                  <Route path="messages" element={<PageTransition><AdminMessages /></PageTransition>} />
                  <Route path="support" element={<PageTransition><AdminTickets /></PageTransition>} />
                  <Route path="settings" element={<PageTransition><AdminSettings /></PageTransition>} />
                  <Route path="*" element={<div className="p-8 text-center"><h2 className="text-2xl font-bold">Page en construction</h2></div>} />
                </Route>
              </Routes>
            </ProtectedRoute>
          } />
        </Routes>
      </Suspense>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Router>
        <NavigationProgressBar />
        <AppRoutes />
        <RealtimeNotifications />
      </Router>
    </AppProvider>
  );
}

