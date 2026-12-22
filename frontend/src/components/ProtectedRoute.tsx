import { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Role } from '../types';

export function ProtectedRoute({
  children,
  allowedRole,
}: {
  children: ReactNode;
  allowedRole?: Role;
}) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-purple-200 border-t-purple-600" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const isEmployee = user.role === 'EMPLOYEE' || user.role === 'DEMO_EMPLOYEE';
  const isAllowedRole =
    !allowedRole ||
    user.role === allowedRole ||
    (allowedRole === 'CLIENT' && user.role === 'DEMO_CLIENT') ||
    (allowedRole === 'EMPLOYEE' && user.role === 'DEMO_EMPLOYEE');

  if (!isAllowedRole) {
    return <Navigate to={isEmployee ? '/employee' : '/client'} replace />;
  }

  return <>{children}</>;
}
