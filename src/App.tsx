/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { FirebaseProvider, useAuth } from './components/FirebaseProvider';
import { Dashboard } from './components/Dashboard';
import { Login } from './components/Login';

const AppContent = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#050505] font-mono text-[8px] uppercase tracking-[0.5em] text-white/20">
        <div className="flex flex-col items-center">
          <div className="w-24 h-[1px] bg-white/5 mb-8 overflow-hidden relative">
            <div className="absolute inset-0 bg-indigo-500 w-1/3 animate-[loading_1.5s_ease-in-out_infinite]"></div>
          </div>
          Initializing_Systems...
        </div>
      </div>
    );
  }

  return user ? <Dashboard /> : <Login />;
};

export default function App() {
  return (
    <FirebaseProvider>
      <AppContent />
    </FirebaseProvider>
  );
}
