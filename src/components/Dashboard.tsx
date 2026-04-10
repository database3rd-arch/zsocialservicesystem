/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFirebase } from '../context/FirebaseContext';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, onSnapshot, getDocs } from 'firebase/firestore';
import { AssistanceApplication } from '../types';
import { 
  Search, 
  CheckCircle, 
  FileText, 
  Users, 
  Printer, 
  TrendingUp, 
  Users as UsersIcon, 
  HandHelping,
  PieChart as PieChartIcon
} from 'lucide-react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  Tooltip, 
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts';
import { motion } from 'motion/react';

export default function Dashboard() {
  const navigate = useNavigate();
  const { profile } = useFirebase();
  const [applications, setApplications] = useState<AssistanceApplication[]>([]);
  const [clientsCount, setClientsCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const appsRef = collection(db, 'applications');
    const unsubscribeApps = onSnapshot(appsRef, (snapshot) => {
      const apps = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AssistanceApplication));
      setApplications(apps);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'applications');
    });

    const fetchClientsCount = async () => {
      try {
        const clientsRef = collection(db, 'clients');
        const snapshot = await getDocs(clientsRef);
        setClientsCount(snapshot.size);
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, 'clients');
      }
    };
    fetchClientsCount();

    return () => unsubscribeApps();
  }, []);

  const stats = [
    { label: 'Total Clients', value: clientsCount, icon: UsersIcon, color: 'bg-blue-500' },
    { label: 'Pending Approvals', value: applications.filter(a => a.status === 'PENDING').length, icon: TrendingUp, color: 'bg-amber-500' },
    { label: 'Total Assistance', value: applications.filter(a => a.status === 'APPROVED').length, icon: HandHelping, color: 'bg-emerald-500' },
  ];

  // Mock data for charts - in real app would calculate from applications
  const assistanceByType = [
    { name: 'Hospital bill', value: 400 },
    { name: 'Burial', value: 300 },
    { name: 'Educational', value: 300 },
    { name: 'Medical', value: 200 },
  ];

  const assistanceByAgency = [
    { name: 'DOH-MAIP', value: 600 },
    { name: 'DSWD', value: 400 },
  ];

  const COLORS = ['#5b21b6', '#7c3aed', '#a78bfa', '#c4b5fd', '#ddd6fe'];

  const actionButtons = [
    { label: 'View a Client', icon: Search, path: '/clients', roles: ['SUPER_ADMIN', 'APPROVING_OFFICER', 'PERSONNEL'] },
    { label: 'Approve an Assistance', icon: CheckCircle, path: '/approvals', roles: ['SUPER_ADMIN', 'APPROVING_OFFICER'] },
    { label: 'Reports', icon: FileText, path: '/reports', roles: ['SUPER_ADMIN', 'APPROVING_OFFICER'] },
    { label: 'View Users', icon: Users, path: '/users', roles: ['SUPER_ADMIN'] },
    { label: 'Print MAIP Endorsement', icon: Printer, path: '/print-maip', roles: ['SUPER_ADMIN', 'APPROVING_OFFICER', 'PERSONNEL'] },
  ];

  return (
    <div className="space-y-8">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="card flex items-center gap-6"
          >
            <div className={stat.color + " p-4 rounded-2xl text-white shadow-lg"}>
              <stat.icon size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500 uppercase tracking-wider">{stat.label}</p>
              <h3 className="text-3xl font-bold text-slate-800">{stat.value}</h3>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {actionButtons.filter(btn => btn.roles.includes(profile?.role || '')).map((btn, i) => (
          <motion.button
            key={btn.label}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.05 }}
            onClick={() => navigate(btn.path)}
            className="card hover:border-primary hover:shadow-md transition-all flex flex-col items-center justify-center gap-3 p-6 group"
          >
            <div className="w-12 h-12 rounded-xl bg-secondary text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-colors">
              <btn.icon size={24} />
            </div>
            <span className="text-xs font-bold text-center text-slate-700 uppercase tracking-tight">{btn.label}</span>
          </motion.button>
        ))}
      </div>

      {/* Charts Section */}
      {(profile?.role === 'SUPER_ADMIN' || profile?.role === 'APPROVING_OFFICER') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="card">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <PieChartIcon size={20} className="text-primary" />
                Assistance by Type
              </h3>
            </div>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={assistanceByType}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {assistanceByType.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend verticalAlign="bottom" height={36}/>
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <TrendingUp size={20} className="text-primary" />
                Assistance by Agency
              </h3>
            </div>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={assistanceByAgency}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                  <Tooltip cursor={{fill: '#f8fafc'}} />
                  <Bar dataKey="value" fill="#5b21b6" radius={[4, 4, 0, 0]} barSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
