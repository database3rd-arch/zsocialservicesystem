/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { useFirebase } from '../context/FirebaseContext';
import { collection, onSnapshot, doc, setDoc, updateDoc } from 'firebase/firestore';
import { createUserWithEmailAndPassword, getAuth } from 'firebase/auth';
import { initializeApp, deleteApp } from 'firebase/app';
import firebaseConfig from '../../firebase-applet-config.json';
import { User, UserRole } from '../types';
import { Users, UserPlus, Shield, Ban, CheckCircle, Edit2, Trash2, Key, X } from 'lucide-react';
import { hashPassword, cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { PH_LOCATIONS, PH_PROVINCES } from '../lib/ph-locations';

export default function UserManagement() {
  const { profile: currentUser } = useFirebase();
  const [users, setUsers] = useState<User[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    username: '',
    fullName: '',
    email: '',
    password: '',
    role: 'PERSONNEL' as UserRole,
    birthday: '',
    province: '',
    municipality: '',
    barangay: '',
    purokSitio: '',
    dateStarted: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    const usersRef = collection(db, 'users');
    const unsubscribe = onSnapshot(usersRef, (snapshot) => {
      const allUsers = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as User));
      setUsers(allUsers);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'users');
    });

    return () => unsubscribe();
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => {
      const newData = { ...prev, [name]: value };
      if (name === 'province') {
        newData.municipality = '';
        newData.barangay = '';
      }
      if (name === 'municipality') {
        newData.barangay = '';
      }
      return newData;
    });
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      // 1. Create in Firebase Auth using a secondary app instance
      // This prevents the current admin from being signed out
      const secondaryApp = initializeApp(firebaseConfig, 'SecondaryApp');
      const secondaryAuth = getAuth(secondaryApp);
      
      const authEmail = formData.email || `${formData.username}@zubiri-system.local`;
      const userCredential = await createUserWithEmailAndPassword(secondaryAuth, authEmail, formData.password);
      const uid = userCredential.user.uid;

      // 2. Create in Firestore
      const newUser: User = {
        id: uid,
        username: formData.username,
        fullName: formData.fullName,
        email: formData.email,
        passwordHash: hashPassword(formData.password),
        role: formData.role,
        birthday: formData.birthday,
        province: formData.province,
        municipality: formData.municipality,
        barangay: formData.barangay,
        purokSitio: formData.purokSitio,
        dateStarted: formData.dateStarted,
        isBlocked: false,
        isTemporaryPassword: true,
        status: 'Active',
        createdAt: new Date().toISOString(),
      };

      await setDoc(doc(db, 'users', uid), newUser);
      
      // Cleanup secondary app
      await deleteApp(secondaryApp);

      setShowAddModal(false);
      setFormData({
        username: '',
        fullName: '',
        email: '',
        password: '',
        role: 'PERSONNEL',
        birthday: '',
        province: '',
        municipality: '',
        barangay: '',
        purokSitio: '',
        dateStarted: new Date().toISOString().split('T')[0]
      });
      alert('User added successfully. Please provide the temporary password to the personnel.');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'users');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleBlock = async (user: User) => {
    if (user.id === currentUser?.id) return;
    try {
      const docRef = doc(db, 'users', user.id);
      await updateDoc(docRef, {
        isBlocked: !user.isBlocked
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.id}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-bold text-slate-800">System Users ({users.length})</h3>
        <button 
          onClick={() => setShowAddModal(true)}
          className="btn-primary flex items-center gap-2"
        >
          <UserPlus size={18} /> Add Personnel
        </button>
      </div>

      <div className="card overflow-hidden p-0">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-[10px] uppercase font-bold text-slate-400 border-b">
            <tr>
              <th className="px-6 py-4">Full Name</th>
              <th className="px-6 py-4">Username</th>
              <th className="px-6 py-4">Role</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((user) => (
              <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-secondary text-primary flex items-center justify-center font-bold text-xs">
                      {user.fullName[0]}
                    </div>
                    <span className="font-semibold text-slate-700">{user.fullName}</span>
                  </div>
                </td>
                <td className="px-6 py-4 font-mono text-slate-500">{user.username}</td>
                <td className="px-6 py-4">
                  <span className={cn(
                    "px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-tighter",
                    user.role === 'SUPER_ADMIN' ? "bg-purple-100 text-purple-600" :
                    user.role === 'APPROVING_OFFICER' ? "bg-blue-100 text-blue-600" :
                    "bg-slate-100 text-slate-600"
                  )}>
                    {user.role.replace('_', ' ')}
                  </span>
                </td>
                <td className="px-6 py-4">
                  {user.isBlocked ? (
                    <span className="flex items-center gap-1 text-red-500 font-bold text-[10px] uppercase">
                      <Ban size={12} /> Blocked
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-emerald-500 font-bold text-[10px] uppercase">
                      <CheckCircle size={12} /> Active
                    </span>
                  )}
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex justify-end gap-2">
                    <button 
                      onClick={() => toggleBlock(user)}
                      className={cn(
                        "p-2 rounded-lg transition-colors",
                        user.isBlocked ? "bg-emerald-50 text-emerald-600 hover:bg-emerald-100" : "bg-red-50 text-red-600 hover:bg-red-100"
                      )}
                      title={user.isBlocked ? "Unblock" : "Block"}
                    >
                      {user.isBlocked ? <CheckCircle size={16} /> : <Ban size={16} />}
                    </button>
                    <button className="p-2 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200">
                      <Edit2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add User Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddModal(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="purple-gradient p-6 text-white flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <UserPlus size={24} />
                  <h3 className="text-xl font-bold">Add New Personnel</h3>
                </div>
                <button onClick={() => setShowAddModal(false)} className="hover:bg-white/20 p-1 rounded-full transition-colors">
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleAddUser} className="p-8 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="md:col-span-2">
                    <label className="label">Complete Full Name</label>
                    <input type="text" name="fullName" value={formData.fullName} onChange={handleInputChange} className="input-field" required />
                  </div>
                  <div>
                    <label className="label">Username</label>
                    <input type="text" name="username" value={formData.username} onChange={handleInputChange} className="input-field" required />
                  </div>
                  <div>
                    <label className="label">Real Email (for Password Reset)</label>
                    <input type="email" name="email" value={formData.email} onChange={handleInputChange} className="input-field" />
                  </div>
                  <div>
                    <label className="label">Temporary Password</label>
                    <input type="password" name="password" value={formData.password} onChange={handleInputChange} className="input-field" required />
                  </div>
                  <div>
                    <label className="label">Role</label>
                    <select name="role" value={formData.role} onChange={handleInputChange} className="input-field" required>
                      <option value="PERSONNEL">Personnel</option>
                      <option value="APPROVING_OFFICER">Approving Officer</option>
                      <option value="SUPER_ADMIN">Super Admin</option>
                    </select>
                  </div>
                  <div>
                    <label className="label">Birthday</label>
                    <input type="date" name="birthday" value={formData.birthday} onChange={handleInputChange} className="input-field" required />
                  </div>
                  <div>
                    <label className="label">Province</label>
                    <select name="province" value={formData.province} onChange={handleInputChange} className="input-field" required>
                      <option value="">Select Province</option>
                      {PH_PROVINCES.map(p => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label">Municipality</label>
                    <select name="municipality" value={formData.municipality} onChange={handleInputChange} className="input-field" required disabled={!formData.province}>
                      <option value="">Select Municipality</option>
                      {formData.province && PH_LOCATIONS[formData.province] && 
                        Object.keys(PH_LOCATIONS[formData.province]).map(m => (
                          <option key={m} value={m}>{m}</option>
                        ))
                      }
                    </select>
                  </div>
                  <div>
                    <label className="label">Barangay</label>
                    <select name="barangay" value={formData.barangay} onChange={handleInputChange} className="input-field" required disabled={!formData.municipality}>
                      <option value="">Select Barangay</option>
                      {formData.province && formData.municipality && 
                        PH_LOCATIONS[formData.province]?.[formData.municipality]?.map(b => (
                          <option key={b} value={b}>{b}</option>
                        ))
                      }
                    </select>
                  </div>
                  <div>
                    <label className="label">Purok / Sitio</label>
                    <input type="text" name="purokSitio" value={formData.purokSitio} onChange={handleInputChange} className="input-field" required />
                  </div>
                  <div>
                    <label className="label">Date Started</label>
                    <input type="date" name="dateStarted" value={formData.dateStarted} onChange={handleInputChange} className="input-field" required />
                  </div>
                </div>

                <div className="flex gap-4 pt-4">
                  <button 
                    type="submit" 
                    disabled={submitting}
                    className="flex-1 btn-primary py-3 flex items-center justify-center gap-2"
                  >
                    {submitting ? (
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : 'Create Account'}
                  </button>
                  <button type="button" onClick={() => setShowAddModal(false)} className="btn-secondary px-8">Cancel</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
