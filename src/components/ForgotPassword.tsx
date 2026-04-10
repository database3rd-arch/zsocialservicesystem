/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { sendPasswordResetEmail } from 'firebase/auth';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { Key, Mail, ArrowLeft, AlertCircle, CheckCircle } from 'lucide-react';
import { motion } from 'motion/react';

export default function ForgotPassword() {
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess(false);

    try {
      // 1. Find user in Firestore to get their email
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('username', '==', username));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        setError('Username not found in the system.');
        setLoading(false);
        return;
      }

      const userData = querySnapshot.docs[0].data();
      const email = userData.email || `${username}@zubiri-system.local`;

      // 2. Send reset email
      await sendPasswordResetEmail(auth, email);
      setSuccess(true);
    } catch (err: any) {
      console.error('Reset error:', err);
      if (err.code === 'auth/user-not-found') {
        setError('No authentication record found for this user.');
      } else {
        setError('Failed to send reset email. Please contact the administrator.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen purple-gradient flex items-center justify-center p-6">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden">
          <div className="p-8 text-center">
            <div className="w-20 h-20 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <Key className="text-primary" size={40} />
            </div>
            <h1 className="text-3xl font-bold text-slate-800 mb-2">Reset Password</h1>
            <p className="text-slate-500 font-medium">Enter your username to receive a reset link</p>
          </div>

          <div className="p-8 pt-0 space-y-6">
            {error && (
              <div className="bg-red-50 text-red-600 p-4 rounded-xl text-sm font-medium border border-red-100 flex items-start gap-3">
                <AlertCircle size={18} className="shrink-0 mt-0.5" />
                <p>{error}</p>
              </div>
            )}

            {success ? (
              <div className="space-y-6">
                <div className="bg-emerald-50 text-emerald-600 p-6 rounded-2xl text-center border border-emerald-100">
                  <CheckCircle size={48} className="mx-auto mb-4 opacity-80" />
                  <h3 className="font-bold text-lg mb-2">Reset Link Sent!</h3>
                  <p className="text-sm">
                    If a valid email is associated with your account, you will receive a password reset link shortly.
                  </p>
                </div>
                <Link 
                  to="/login" 
                  className="btn-primary w-full py-4 flex items-center justify-center gap-2"
                >
                  <ArrowLeft size={18} /> Back to Login
                </Link>
              </div>
            ) : (
              <form onSubmit={handleReset} className="space-y-6">
                <div className="space-y-2">
                  <label className="label">Username</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="input-field pl-12"
                      placeholder="Enter your username"
                      required
                    />
                  </div>
                </div>

                <button 
                  type="submit" 
                  className="btn-primary w-full py-4 text-lg flex items-center justify-center gap-2"
                  disabled={loading}
                >
                  {loading ? (
                    <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : 'Send Reset Link'}
                </button>

                <Link 
                  to="/login" 
                  className="flex items-center justify-center gap-2 text-slate-400 hover:text-primary transition-colors text-sm font-bold uppercase tracking-widest"
                >
                  <ArrowLeft size={16} /> Cancel
                </Link>
              </form>
            )}
          </div>

          <div className="p-6 bg-slate-50 text-center border-t border-slate-100">
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em]">
              Secure Access Protocol
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
