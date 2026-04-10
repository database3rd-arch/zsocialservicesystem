/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { AssistanceApplication } from '../types';
import { Printer, Search, FileText, Download, CheckCircle, Calendar } from 'lucide-react';
import { formatCurrency, generateSeriesNumber } from '../lib/utils';
import jsPDF from 'jspdf';

export default function PrintMAIP() {
  const [queryStr, setQueryStr] = useState('');
  const [results, setResults] = useState<AssistanceApplication[]>([]);
  const [todayApprovals, setTodayApprovals] = useState<AssistanceApplication[]>([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  useEffect(() => {
    fetchTodayApprovals();
  }, []);

  const fetchTodayApprovals = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const appsRef = collection(db, 'applications');
      // We query all approved MAIP and filter client-side for today's date to avoid complex index requirements for range queries on strings
      const q = query(
        appsRef, 
        where('status', '==', 'APPROVED'), 
        where('agency', '==', 'DOH-MAIP')
      );
      
      const snapshot = await getDocs(q);
      const all = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AssistanceApplication));
      
      const todayOnly = all.filter(a => a.approvedAt?.startsWith(today));
      setTodayApprovals(todayOnly);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'applications');
    } finally {
      setInitialLoading(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const appsRef = collection(db, 'applications');
      const q = query(appsRef, where('status', '==', 'APPROVED'), where('agency', '==', 'DOH-MAIP'));
      const snapshot = await getDocs(q);
      const all = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AssistanceApplication));
      
      const found = all.filter(a => 
        a.fullName.toLowerCase().includes(queryStr.toLowerCase()) || 
        a.pcnNo.toLowerCase().includes(queryStr.toLowerCase())
      );
      setResults(found);
      setSearched(true);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'applications');
    } finally {
      setLoading(false);
    }
  };

  const generatePDF = (app: AssistanceApplication) => {
    const doc = new jsPDF({
      format: 'a4',
      unit: 'mm'
    });

    const today = new Date();
    const formattedDate = today.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });

    const series = generateSeriesNumber();
    const code = `GLZ-${today.getFullYear()}-${(today.getMonth() + 1).toString().padStart(2, '0')}${today.getDate().toString().padStart(2, '0')}-${series}`;

    // Header
    doc.setFont('times', 'normal');
    doc.setFontSize(12);
    doc.text('Republic of the Philippines', 105, 20, { align: 'center' });
    doc.text('Department of Health', 105, 26, { align: 'center' });
    doc.text('Medical Assistance Program', 105, 32, { align: 'center' });

    doc.setFont('times', 'bold');
    doc.setFontSize(16);
    doc.text('ENDORSEMENT LETTER', 105, 50, { align: 'center' });

    doc.setFont('times', 'normal');
    doc.setFontSize(12);
    doc.text(formattedDate, 20, 70);

    const bodyText = `This is to respectfully refer to the ${app.institution} the attached medical assistance request of ${app.fullName} amounting Php ${formatCurrency(app.approvedAmount || 0).replace('PHP', '')}. This request has been approved under the Department of Health – Medical Assistance Program, with code number ${code}.`;

    const splitText = doc.splitTextToSize(bodyText, 170);
    doc.text(splitText, 20, 90);

    // Footer
    doc.setFontSize(8);
    doc.text('Building 1, San Lazaro Compound, Rizal Avenue Sta. Cruz, Manila, Philippines (632) 651-78-00 local 1110, 743-17-86', 105, 270, { align: 'center' });
    doc.text('www.doh.gov.ph; email: map.doh@gmail.com', 105, 275, { align: 'center' });

    doc.save(`MAIP_Endorsement_${app.fullName.replace(' ', '_')}.pdf`);
  };

  return (
    <div className="space-y-6">
      <div className="card max-w-2xl mx-auto">
        <h3 className="text-lg font-bold text-slate-800 mb-4">Print MAIP Endorsement Letter</h3>
        <form onSubmit={handleSearch} className="flex gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
            <input
              type="text"
              value={queryStr}
              onChange={(e) => setQueryStr(e.target.value)}
              className="input-field pl-12"
              placeholder="Search approved MAIP clients..."
            />
          </div>
          <button type="submit" className="btn-primary px-8" disabled={loading}>
            {loading ? 'Searching...' : 'Search'}
          </button>
        </form>
      </div>

      {initialLoading ? (
        <div className="flex flex-col items-center justify-center py-12 gap-4">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-500 font-medium">Loading today's approvals...</p>
        </div>
      ) : (
        <>
          {/* Today's Approvals Section */}
          {!searched && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-slate-800">
                <Calendar size={20} className="text-primary" />
                <h3 className="text-lg font-bold">Today's Approvals ({todayApprovals.length})</h3>
              </div>
              
              {todayApprovals.length === 0 ? (
                <div className="card bg-slate-50 border-dashed border-2 border-slate-200 text-center py-12 text-slate-400 italic">
                  No MAIP applications approved today yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {todayApprovals.map((app) => (
                    <div key={app.id} className="card hover:border-primary transition-all group">
                      <div className="flex items-center gap-4 mb-4">
                        <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
                          <CheckCircle size={20} />
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-800">{app.fullName}</h4>
                          <p className="text-[10px] font-mono text-slate-400">{app.pcnNo}</p>
                        </div>
                      </div>
                      
                      <div className="space-y-2 mb-6">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-400">Institution:</span>
                          <span className="font-bold text-slate-700">{app.institution}</span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-400">Approved Amount:</span>
                          <span className="font-bold text-primary">{formatCurrency(app.approvedAmount || 0)}</span>
                        </div>
                      </div>

                      <button 
                        onClick={() => generatePDF(app)}
                        className="w-full btn-secondary flex items-center justify-center gap-2 text-sm"
                      >
                        <Printer size={16} /> Print Endorsement
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Search Results Section */}
          {searched && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-800">
                  <Search size={20} className="text-primary" />
                  <h3 className="text-lg font-bold">Search Results ({results.length})</h3>
                </div>
                <button 
                  onClick={() => { setSearched(false); setQueryStr(''); }}
                  className="text-xs font-bold text-primary hover:underline uppercase tracking-widest"
                >
                  Clear Search
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {results.map((app) => (
                  <div key={app.id} className="card hover:border-primary transition-all group">
                    <div className="flex items-center gap-4 mb-4">
                      <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
                        <CheckCircle size={20} />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-800">{app.fullName}</h4>
                        <p className="text-[10px] font-mono text-slate-400">{app.pcnNo}</p>
                      </div>
                    </div>
                    
                    <div className="space-y-2 mb-6">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-400">Institution:</span>
                        <span className="font-bold text-slate-700">{app.institution}</span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-400">Approved Amount:</span>
                        <span className="font-bold text-primary">{formatCurrency(app.approvedAmount || 0)}</span>
                      </div>
                    </div>

                    <button 
                      onClick={() => generatePDF(app)}
                      className="w-full btn-secondary flex items-center justify-center gap-2 text-sm"
                    >
                      <Printer size={16} /> Print Endorsement
                    </button>
                  </div>
                ))}
              </div>

              {results.length === 0 && (
                <div className="text-center py-12 text-slate-400 italic">
                  No approved MAIP applications found for "{queryStr}".
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
