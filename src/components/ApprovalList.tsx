/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { useFirebase } from '../context/FirebaseContext';
import { collection, onSnapshot, doc, updateDoc, getDoc } from 'firebase/firestore';
import { AssistanceApplication, Client } from '../types';
import { CheckCircle, XCircle, Eye, Search, Filter, Calendar, MapPin, DollarSign } from 'lucide-react';
import { formatCurrency, cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

export default function ApprovalList() {
  const { profile } = useFirebase();
  const [apps, setApps] = useState<AssistanceApplication[]>([]);
  const [selectedApp, setSelectedApp] = useState<AssistanceApplication | null>(null);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [amount, setAmount] = useState('');
  const [remarks, setRemarks] = useState('');
  const [action, setAction] = useState<'APPROVE' | 'DISAPPROVE' | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const appsRef = collection(db, 'applications');
    const unsubscribe = onSnapshot(appsRef, (snapshot) => {
      const allApps = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AssistanceApplication));
      setApps(allApps.filter(a => a.status === 'PENDING'));
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'applications');
    });

    return () => unsubscribe();
  }, []);

  const handleViewDetails = async (app: AssistanceApplication) => {
    setSelectedApp(app);
    try {
      const clientRef = doc(db, 'clients', app.clientId);
      const clientSnap = await getDoc(clientRef);
      if (clientSnap.exists()) {
        setSelectedClient({ id: clientSnap.id, ...clientSnap.data() } as Client);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `clients/${app.clientId}`);
    }
    setAction(null);
    setAmount('');
    setRemarks('');
  };

  const handleAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApp) return;

    try {
      const docRef = doc(db, 'applications', selectedApp.id);
      await updateDoc(docRef, {
        status: action === 'APPROVE' ? 'APPROVED' : 'DISAPPROVED',
        approvedAmount: action === 'APPROVE' ? parseFloat(amount) : undefined,
        disapprovalRemarks: action === 'DISAPPROVE' ? remarks : undefined,
        approvedBy: profile?.username || 'system',
        approvedAt: new Date().toISOString(),
      });
      setSelectedApp(null);
      alert(`Application ${action === 'APPROVE' ? 'Approved' : 'Disapproved'} successfully.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `applications/${selectedApp.id}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* List of Pending Applications */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold text-slate-800">Pending Approvals ({apps.length})</h3>
            <div className="flex gap-2">
              <button className="p-2 bg-white rounded-lg border border-slate-200 text-slate-400 hover:text-primary"><Filter size={18} /></button>
            </div>
          </div>

          <div className="space-y-3">
            {apps.length > 0 ? apps.map((app) => (
              <div key={app.id} className="card p-4 hover:border-primary transition-all cursor-pointer group" onClick={() => handleViewDetails(app)}>
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                      <Calendar size={20} />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-800">{app.fullName}</h4>
                      <p className="text-xs text-slate-500">{app.type} • {app.agency}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-primary">{formatCurrency(app.runningBill)}</p>
                    <p className="text-[10px] text-slate-400 uppercase font-bold">{new Date(app.createdAt).toLocaleDateString()}</p>
                  </div>
                  <button className="ml-4 p-2 bg-slate-50 rounded-lg text-slate-400 group-hover:bg-primary group-hover:text-white transition-all">
                    <Eye size={18} />
                  </button>
                </div>
              </div>
            )) : (
              <div className="card text-center py-12 text-slate-400 italic">
                No pending applications for approval.
              </div>
            )}
          </div>
        </div>

        {/* Detail View & Actions */}
        <div className="lg:col-span-1">
          <AnimatePresence mode="wait">
            {selectedApp ? (
              <motion.div
                key={selectedApp.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="card sticky top-24"
              >
                <div className="flex justify-between items-start mb-6">
                  <h3 className="text-lg font-bold text-slate-800">Application Details</h3>
                  <button onClick={() => setSelectedApp(null)} className="text-slate-400 hover:text-red-500"><XCircle size={20} /></button>
                </div>

                <div className="space-y-6">
                  <div className="p-4 bg-secondary rounded-2xl border border-primary/10">
                    <h4 className="font-bold text-primary mb-1">{selectedApp.fullName}</h4>
                    <p className="text-xs font-mono text-primary/60">{selectedApp.pcnNo}</p>
                  </div>

                  <div className="space-y-3">
                    <DetailRow label="Agency" value={selectedApp.agency} />
                    <DetailRow label="Assistance Type" value={selectedApp.type} />
                    <DetailRow label="Running Bill" value={formatCurrency(selectedApp.runningBill)} />
                    <DetailRow label="Institution" value={selectedApp.institution} />
                    <DetailRow label="Diagnosis" value={selectedApp.diagnosis} />
                  </div>

                  <div className="h-px bg-slate-100"></div>

                  {!action ? (
                    <div className="flex gap-3">
                      <button 
                        onClick={() => setAction('APPROVE')}
                        className="flex-1 btn-primary bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200 flex items-center justify-center gap-2"
                      >
                        <CheckCircle size={18} /> Approve
                      </button>
                      <button 
                        onClick={() => setAction('DISAPPROVE')}
                        className="flex-1 btn-secondary text-red-600 border-red-100 hover:bg-red-50 flex items-center justify-center gap-2"
                      >
                        <XCircle size={18} /> Disapprove
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleAction} className="space-y-4">
                      {action === 'APPROVE' ? (
                        <div className="space-y-2">
                          <label className="label">Approved Amount (Php)</label>
                          <div className="relative">
                            <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                            <input
                              type="number"
                              value={amount}
                              onChange={(e) => setAmount(e.target.value)}
                              className="input-field pl-12"
                              placeholder="0.00"
                              required
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <label className="label">Disapproval Remarks</label>
                          <textarea
                            value={remarks}
                            onChange={(e) => setRemarks(e.target.value)}
                            className="input-field min-h-[100px]"
                            placeholder="Reason for disapproval..."
                            required
                          />
                        </div>
                      )}
                      <div className="flex gap-2">
                        <button type="submit" className="flex-1 btn-primary">Submit Action</button>
                        <button type="button" onClick={() => setAction(null)} className="btn-secondary">Cancel</button>
                      </div>
                    </form>
                  )}
                </div>
              </motion.div>
            ) : (
              <div className="card bg-slate-50 border-dashed border-2 flex flex-col items-center justify-center py-24 text-slate-400">
                <Search size={48} className="mb-4 opacity-20" />
                <p className="text-sm font-medium">Select an application to view details</p>
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function DetailRow({ label, value }: { label: string, value: string }) {
  return (
    <div>
      <p className="text-[10px] uppercase font-bold tracking-widest text-slate-400">{label}</p>
      <p className="text-sm font-semibold text-slate-700">{value}</p>
    </div>
  );
}
