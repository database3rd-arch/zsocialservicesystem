/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { FirebaseProvider, useFirebase } from './context/FirebaseContext';
import Layout from './components/Layout';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import ClientSearch from './components/ClientSearch';
import ClientForm from './components/ClientForm';
import AssistanceForm from './components/AssistanceForm';
import ApprovalList from './components/ApprovalList';
import Reports from './components/Reports';
import UserManagement from './components/UserManagement';
import UpdatePassword from './components/UpdatePassword';
import ForgotPassword from './components/ForgotPassword';
import PrintMAIP from './components/PrintMAIP';

const ProtectedRoute = ({ children, roles }: { children: React.ReactNode, roles?: string[] }) => {
  const { user, profile, loading, isAuthReady } = useFirebase();

  if (!isAuthReady || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-500 font-medium">Initializing System...</p>
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" />;
  
  if (profile?.isTemporaryPassword && window.location.pathname !== '/update-password') {
    return <Navigate to="/update-password" />;
  }

  if (roles && profile && !roles.includes(profile.role)) {
    return <Navigate to="/" />;
  }

  return <>{children}</>;
};

export default function App() {
  return (
    <FirebaseProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/update-password" element={<ProtectedRoute><UpdatePassword /></ProtectedRoute>} />
          
          <Route path="/" element={
            <ProtectedRoute>
              <Layout title="Dashboard">
                <Dashboard />
              </Layout>
            </ProtectedRoute>
          } />
          {/* ... rest of the routes */}

        <Route path="/clients" element={
          <ProtectedRoute>
            <Layout title="Client Management">
              <ClientSearch />
            </Layout>
          </ProtectedRoute>
        } />

        <Route path="/clients/add-onsite" element={
          <ProtectedRoute>
            <Layout title="Add On-site Client">
              <ClientForm mode="onsite" />
            </Layout>
          </ProtectedRoute>
        } />

        <Route path="/clients/add-survey" element={
          <ProtectedRoute>
            <Layout title="Add Client with Survey Form">
              <ClientForm mode="survey" />
            </Layout>
          </ProtectedRoute>
        } />

        <Route path="/clients/update/:id" element={
          <ProtectedRoute>
            <Layout title="Update Client Information">
              <ClientForm mode="update" />
            </Layout>
          </ProtectedRoute>
        } />

        <Route path="/assistance/apply/:clientId" element={
          <ProtectedRoute>
            <Layout title="Apply for Assistance">
              <AssistanceForm />
            </Layout>
          </ProtectedRoute>
        } />

        <Route path="/approvals" element={
          <ProtectedRoute roles={['SUPER_ADMIN', 'APPROVING_OFFICER']}>
            <Layout title="Assistance Approvals">
              <ApprovalList />
            </Layout>
          </ProtectedRoute>
        } />

        <Route path="/reports" element={
          <ProtectedRoute roles={['SUPER_ADMIN', 'APPROVING_OFFICER']}>
            <Layout title="System Reports">
              <Reports />
            </Layout>
          </ProtectedRoute>
        } />

        <Route path="/users" element={
          <ProtectedRoute roles={['SUPER_ADMIN']}>
            <Layout title="User Management">
              <UserManagement />
            </Layout>
          </ProtectedRoute>
        } />

        <Route path="/print-maip" element={
          <ProtectedRoute>
            <Layout title="Print MAIP Endorsement">
              <PrintMAIP />
            </Layout>
          </ProtectedRoute>
        } />

          <Route path="*" element={<Navigate to="/" />} />
      </Routes>
      </BrowserRouter>
    </FirebaseProvider>
  );
}
