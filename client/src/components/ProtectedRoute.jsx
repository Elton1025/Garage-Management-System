import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';

function ProtectedRoute({ allowedRoles = ['user'] }) {
  const isAdmin = allowedRoles.includes('admin');
  const token = localStorage.getItem(isAdmin ? 'adminToken' : 'token');
  const user = JSON.parse(localStorage.getItem(isAdmin ? 'admin' : 'user') || 'null');

  if (!token || !user) {
    // Redirect to the appropriate login page
    return <Navigate to={isAdmin ? '/admin/login' : '/login'} />;
  }

  // If we're here, the user is authenticated
  return <Outlet />;
}

export default ProtectedRoute; 