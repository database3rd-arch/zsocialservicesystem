/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, onSnapshot } from 'firebase/firestore';
import { AssistanceApplication } from '../types';
import { FileText, Download, Printer, Filter, Calendar, MapPin } from 'lucide-react';
import { formatCurrency } from '../lib/utils';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';

interface ReportItem {
  name: string;
  amount: number;
  count: number;
}

export default function Reports() {
  const [applications, setApplications] = useState<AssistanceApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({
    agency: 'Both',
    range: 'Month',
    startDate: '',
    endDate: ''
  });
  const [appliedFilter, setAppliedFilter] = useState(filter);

  useEffect(() => {
    const appsRef = collection(db, 'applications');
    const unsubscribe = onSnapshot(appsRef, (snapshot) => {
      const allApps = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AssistanceApplication));
      setApplications(allApps.filter(a => a.status === 'APPROVED'));
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'applications');
    });

    return () => unsubscribe();
  }, []);

  // Calculate report data from real applications
  const filteredApplications = applications.filter(app => {
    // Agency Filter
    if (appliedFilter.agency !== 'Both' && app.agency !== appliedFilter.agency) return false;

    // Date Range Filter
    const appDate = new Date(app.createdAt);
    const now = new Date();

    if (appliedFilter.range === 'Month') {
      return appDate.getMonth() === now.getMonth() && appDate.getFullYear() === now.getFullYear();
    } else if (appliedFilter.range === 'Year') {
      return appDate.getFullYear() === now.getFullYear();
    } else if (appliedFilter.range === 'Custom Range') {
      if (!appliedFilter.startDate || !appliedFilter.endDate) return true;
      const start = new Date(appliedFilter.startDate);
      const end = new Date(appliedFilter.endDate);
      end.setHours(23, 59, 59, 999);
      return appDate >= start && appDate <= end;
    }

    return true;
  });

  const reportMap = filteredApplications.reduce((acc, app) => {
    const type = app.type;
    if (!acc[type]) acc[type] = { name: type, amount: 0, count: 0 };
    acc[type].amount += app.approvedAmount || 0;
    acc[type].count += 1;
    return acc;
  }, {} as Record<string, ReportItem>);

  const reportData: ReportItem[] = Object.values(reportMap);

  const totalAmount = reportData.reduce((acc, curr) => acc + curr.amount, 0);
  const COLORS = ['#5b21b6', '#7c3aed', '#a78bfa', '#c4b5fd'];

  return (
    <div className="space-y-8">
      {/* Filters */}
      <div className="card grid grid-cols-1 md:grid-cols-4 gap-6 items-end">
        <div>
          <label className="label">Agency</label>
          <select className="input-field" value={filter.agency} onChange={(e) => setFilter({...filter, agency: e.target.value})}>
            <option>Both</option>
            <option>DSWD</option>
            <option>DOH-MAIP</option>
          </select>
        </div>
        <div>
          <label className="label">Range</label>
          <select className="input-field" value={filter.range} onChange={(e) => setFilter({...filter, range: e.target.value})}>
            <option>Month</option>
            <option>Year</option>
            <option>Custom Range</option>
          </select>
        </div>
        
        {filter.range === 'Custom Range' ? (
          <>
            <div>
              <label className="label">Start Date</label>
              <input 
                type="date" 
                className="input-field" 
                value={filter.startDate} 
                onChange={(e) => setFilter({...filter, startDate: e.target.value})} 
              />
            </div>
            <div>
              <label className="label">End Date</label>
              <input 
                type="date" 
                className="input-field" 
                value={filter.endDate} 
                onChange={(e) => setFilter({...filter, endDate: e.target.value})} 
              />
            </div>
          </>
        ) : (
          <div className="md:col-span-2"></div>
        )}
        <button 
          onClick={() => setAppliedFilter(filter)}
          className="btn-primary flex items-center justify-center gap-2"
        >
          <Filter size={18} /> Generate Report
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Summary Table */}
        <div className="lg:col-span-2 card">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold text-slate-800">Assistance Summary</h3>
            <div className="flex gap-2">
              <button className="btn-secondary p-2"><Printer size={18} /></button>
              <button className="btn-secondary p-2"><Download size={18} /></button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-[10px] uppercase font-bold text-slate-400 border-b">
                <tr>
                  <th className="pb-3">Type of Assistance</th>
                  <th className="pb-3 text-center">Count</th>
                  <th className="pb-3 text-right">Total Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reportData.map((item) => (
                  <tr key={item.name} className="hover:bg-slate-50 transition-colors">
                    <td className="py-4 font-semibold text-slate-700">{item.name}</td>
                    <td className="py-4 text-center font-mono text-slate-500">{item.count}</td>
                    <td className="py-4 text-right font-bold text-primary">{formatCurrency(item.amount)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-slate-100">
                  <td className="py-4 font-bold text-slate-800 text-lg">Grand Total</td>
                  <td className="py-4"></td>
                  <td className="py-4 text-right font-bold text-primary text-xl">{formatCurrency(totalAmount)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* Distribution Chart */}
        <div className="card">
          <h3 className="text-lg font-bold text-slate-800 mb-6">Amount Distribution</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={reportData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="amount"
                >
                  {reportData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: number) => formatCurrency(value)} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2 mt-4">
            {reportData.map((item, i) => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{backgroundColor: COLORS[i % COLORS.length]}}></div>
                  <span className="text-slate-600 font-medium">{item.name}</span>
                </div>
                <span className="font-bold text-slate-800">{Math.round((item.amount / totalAmount) * 100)}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
