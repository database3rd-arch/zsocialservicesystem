/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { auth } from '../firebase';
import { useFirebase } from '../context/FirebaseContext';
import { signOut } from 'firebase/auth';
import { LogOut, User as UserIcon, LayoutDashboard, Users, FileText, CheckCircle, Search, Printer } from 'lucide-react';
import { cn } from '../lib/utils';
import Chat from './Chat';

interface LayoutProps {
  children: React.ReactNode;
  title?: string;
}

export default function Layout({ children, title }: LayoutProps) {
  const navigate = useNavigate();
  const { profile: user } = useFirebase();

  const handleLogout = async () => {
    await signOut(auth);
    navigate('/login');
  };

  const navItems = [
    { label: 'Dashboard', icon: LayoutDashboard, path: '/', roles: ['SUPER_ADMIN', 'APPROVING_OFFICER', 'PERSONNEL'] },
    { label: 'View a Client', icon: Search, path: '/clients', roles: ['SUPER_ADMIN', 'APPROVING_OFFICER', 'PERSONNEL'] },
    { label: 'Approve Assistance', icon: CheckCircle, path: '/approvals', roles: ['SUPER_ADMIN', 'APPROVING_OFFICER'] },
    { label: 'Reports', icon: FileText, path: '/reports', roles: ['SUPER_ADMIN', 'APPROVING_OFFICER'] },
    { label: 'View Users', icon: Users, path: '/users', roles: ['SUPER_ADMIN'] },
    { label: 'Print MAIP', icon: Printer, path: '/print-maip', roles: ['SUPER_ADMIN', 'APPROVING_OFFICER', 'PERSONNEL'] },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Header */}
      <header className="purple-gradient text-white py-4 px-6 shadow-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex flex-col">
            <h1 className="text-xl font-bold tracking-tight">
              Office of Rep. Audrey Kay T. Zubiri Social Services System
            </h1>
            <p className="text-xs opacity-80 uppercase tracking-widest font-medium">
              Empowering Communities Through Service
            </p>
          </div>
          
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-3 bg-white/10 px-4 py-2 rounded-full border border-white/20">
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                <UserIcon size={18} />
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-semibold">{user?.fullName}</span>
                <span className="text-[10px] opacity-70 uppercase font-bold tracking-tighter">{user?.role.replace('_', ' ')}</span>
              </div>
            </div>
            
            <button 
              onClick={handleLogout}
              className="p-2 hover:bg-white/10 rounded-full transition-colors text-white/80 hover:text-white"
              title="Logout"
            >
              <LogOut size={20} />
            </button>
          </div>
        </div>
      </header>

      <div className="flex flex-1 max-w-7xl mx-auto w-full">
        {/* Sidebar */}
        <aside className="w-64 bg-white border-r border-slate-200 py-8 px-4 hidden md:block">
          <nav className="space-y-2">
            {navItems.filter(item => item.roles.includes(user?.role || '')).map((item) => (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all",
                  window.location.pathname === item.path
                    ? "bg-primary text-white shadow-lg shadow-primary/20"
                    : "text-slate-600 hover:bg-secondary hover:text-primary"
                )}
              >
                <item.icon size={18} />
                {item.label}
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-8 bg-slate-50 overflow-y-auto">
          {title && (
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-slate-800">{title}</h2>
              <div className="h-1 w-12 bg-primary mt-2 rounded-full"></div>
            </div>
          )}
          {children}
        </main>
      </div>
      <Chat />
    </div>
  );
}
