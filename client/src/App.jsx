import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';

// Pages
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Brands from './pages/Brands';
import BrandDetails from './pages/BrandDetails';
import Renewals from './pages/Renewals';
import RenewalDetails from './pages/RenewalDetails';
import EmailCenter from './pages/EmailCenter';
import Operations from './pages/Operations';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={<Login />} />

        {/* Protected Routes inside Dashboard Layout */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="brands" element={<Brands />} />
          <Route path="brands/:id" element={<BrandDetails />} />
          <Route path="renewals" element={<Renewals />} />
          <Route path="renewals/:id" element={<RenewalDetails />} />
          <Route path="email-center" element={<EmailCenter />} />
          <Route path="operations" element={<Operations />} />
        </Route>

        {/* Catch-all Redirect */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
