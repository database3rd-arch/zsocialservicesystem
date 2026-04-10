/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { useFirebase } from '../context/FirebaseContext';
import { doc, getDoc, setDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { Client, AssistanceApplication, AssistanceType, AssistanceAgency } from '../types';
import { Save, X, Info, History, AlertCircle } from 'lucide-react';
import { formatCurrency, calculateAge, cn } from '../lib/utils';
import { motion } from 'motion/react';

export default function AssistanceForm() {
  const { clientId } = useParams();
  const navigate = useNavigate();
  const { profile } = useFirebase();
  const [client, setClient] = useState<Client | null>(null);
  const [history, setHistory] = useState<AssistanceApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState<Partial<AssistanceApplication>>({
    agency: 'DSWD',
    type: 'Hospital bill',
    runningBill: 0,
    pswdoAmount: 0,
    dswdAmount: 0,
    swerteAmount: 0,
    mswdoAmount: 0,
    pcsoAmount: 0,
  });

  useEffect(() => {
    if (clientId) {
      const fetchData = async () => {
        try {
          const clientRef = doc(db, 'clients', clientId);
          const clientSnap = await getDoc(clientRef);
          if (clientSnap.exists()) {
            setClient({ id: clientSnap.id, ...clientSnap.data() } as Client);
          }

          const appsRef = collection(db, 'applications');
          const q = query(appsRef, where('clientId', '==', clientId));
          const historySnap = await getDocs(q);
          setHistory(historySnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as AssistanceApplication)));
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `clients/${clientId}`);
        } finally {
          setLoading(false);
        }
      };
      fetchData();
    }
  }, [clientId]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client) return;

    if (!window.confirm('Are you sure that the details provided are correct?')) return;

    setSubmitting(true);
    try {
      const appId = Math.random().toString(36).substr(2, 9);
      const newApp: AssistanceApplication = {
        ...formData as any,
        id: appId,
        clientId: client.id,
        pcnNo: client.pcnNo,
        fullName: `${client.firstName} ${client.lastName}`,
        status: 'PENDING',
        createdAt: new Date().toISOString(),
        createdBy: profile?.username || 'system',
        municipality: client.municipality,
      };

      await setDoc(doc(db, 'applications', appId), newApp);
      navigate('/clients');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'applications');
    } finally {
      setSubmitting(false);
    }
  };

  if (!client) return <div className="p-8 text-center">Loading client data...</div>;

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Client Summary Header */}
      <div className="card purple-gradient text-white">
        <div className="flex flex-col md:flex-row justify-between gap-6">
          <div className="flex items-center gap-6">
            <div className="w-20 h-20 rounded-2xl bg-white/20 flex items-center justify-center font-bold text-3xl border border-white/30">
              {client.firstName[0]}{client.lastName[0]}
            </div>
            <div>
              <h2 className="text-2xl font-bold">{client.firstName} {client.lastName}</h2>
              <p className="text-white/70 font-mono tracking-wider">{client.pcnNo}</p>
              <div className="flex gap-4 mt-2 text-sm font-medium">
                <span>{client.age} Years Old</span>
                <span className="opacity-50">|</span>
                <span>{client.sex}</span>
                <span className="opacity-50">|</span>
                <span>{client.municipality}</span>
              </div>
            </div>
          </div>
          <div className="bg-white/10 p-4 rounded-xl border border-white/20 backdrop-blur-sm">
            <p className="text-[10px] uppercase font-bold tracking-widest opacity-70 mb-1">Monthly Income</p>
            <p className="text-2xl font-bold">{formatCurrency(client.monthlyIncome)}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Application Form */}
        <div className="lg:col-span-2 space-y-6">
          <form onSubmit={handleSubmit} className="card space-y-6">
            <div className="flex items-center gap-2 text-primary mb-2">
              <Info size={20} />
              <h3 className="text-lg font-bold">Apply Assistance Details</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="label">Assistance Applying for</label>
                <select name="agency" value={formData.agency} onChange={handleInputChange} className="input-field" required>
                  <option value="DSWD">DSWD</option>
                  <option value="DOH-MAIP">DOH-MAIP</option>
                </select>
              </div>
              <div>
                <label className="label">Type of Assistance</label>
                <select name="type" value={formData.type} onChange={handleInputChange} className="input-field" required>
                  <option value="Hospital bill">Hospital bill</option>
                  <option value="Burial Assistance">Burial Assistance</option>
                  <option value="Educational Assistance">Educational Assistance</option>
                  <option value="Laboratory">Laboratory</option>
                  <option value="MRI">MRI</option>
                  <option value="CT scan">CT scan</option>
                  <option value="Ultrasound">Ultrasound</option>
                  <option value="Surgical Mission">Surgical Mission</option>
                  <option value="Medical Mission">Medical Mission</option>
                  <option value="Others">Others</option>
                </select>
              </div>
              {formData.type === 'Others' && (
                <div className="md:col-span-2">
                  <label className="label">Specify Other Type</label>
                  <input type="text" name="typeOthers" value={formData.typeOthers || ''} onChange={handleInputChange} className="input-field" required />
                </div>
              )}
              <div>
                <label className="label">Running Bill (Php)</label>
                <input type="number" name="runningBill" value={formData.runningBill} onChange={handleInputChange} className="input-field" required />
              </div>
              <div>
                <label className="label">Name of Institution</label>
                <input type="text" name="institution" value={formData.institution || ''} onChange={handleInputChange} className="input-field" required />
              </div>
              <div className="md:col-span-2">
                <label className="label">Final Diagnosis</label>
                <textarea name="diagnosis" value={formData.diagnosis || ''} onChange={handleInputChange} className="input-field min-h-[80px]" required />
              </div>
              <div>
                <label className="label">Referred / Walk-in</label>
                <input type="text" name="referredBy" value={formData.referredBy || ''} onChange={handleInputChange} className="input-field" required />
              </div>
              <div>
                <label className="label">Relationship to Referrer</label>
                <input type="text" name="relationshipToReferrer" value={formData.relationshipToReferrer || ''} onChange={handleInputChange} className="input-field" required />
              </div>
            </div>

            <div className="h-px bg-slate-100 my-6"></div>
            
            <h4 className="font-bold text-slate-800 mb-4">Other Agencies Assistance Acquired</h4>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <label className="label text-[10px]">PSWDO (Php)</label>
                <input type="number" name="pswdoAmount" value={formData.pswdoAmount} onChange={handleInputChange} className="input-field py-1 text-sm" />
              </div>
              <div>
                <label className="label text-[10px]">DSWD (Php)</label>
                <input type="number" name="dswdAmount" value={formData.dswdAmount} onChange={handleInputChange} className="input-field py-1 text-sm" />
              </div>
              <div>
                <label className="label text-[10px]">SWERTE (Php)</label>
                <input type="number" name="swerteAmount" value={formData.swerteAmount} onChange={handleInputChange} className="input-field py-1 text-sm" />
              </div>
              <div>
                <label className="label text-[10px]">MSWDO (Php)</label>
                <input type="number" name="mswdoAmount" value={formData.mswdoAmount} onChange={handleInputChange} className="input-field py-1 text-sm" />
              </div>
              <div>
                <label className="label text-[10px]">PCSO (Php)</label>
                <input type="number" name="pcsoAmount" value={formData.pcsoAmount} onChange={handleInputChange} className="input-field py-1 text-sm" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
              <div>
                <label className="label">Claimed By</label>
                <input type="text" name="claimedBy" value={formData.claimedBy || ''} onChange={handleInputChange} className="input-field" required />
              </div>
              <div>
                <label className="label">Relationship of Claimant</label>
                <input type="text" name="relationshipOfClaimant" value={formData.relationshipOfClaimant || ''} onChange={handleInputChange} className="input-field" required />
              </div>
            </div>

            <div className="flex gap-4 pt-6">
              <button 
                type="submit" 
                disabled={submitting}
                className="flex-1 btn-primary py-4 flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : 'Apply for Assistance'}
              </button>
              <button type="button" onClick={() => navigate('/clients')} className="btn-secondary px-8">Cancel</button>
            </div>
          </form>
        </div>

        {/* History Sidebar */}
        <div className="space-y-6">
          <div className="card">
            <div className="flex items-center gap-2 text-slate-800 mb-6">
              <History size={20} className="text-primary" />
              <h3 className="text-lg font-bold">Assistance History</h3>
            </div>
            
            <div className="space-y-4">
              {history.length > 0 ? history.map((app) => (
                <div key={app.id} className="p-3 rounded-xl border border-slate-100 bg-slate-50 text-xs">
                  <div className="flex justify-between mb-1">
                    <span className="font-bold text-primary">{app.agency}</span>
                    <span className={cn(
                      "px-2 py-0.5 rounded-full font-bold uppercase tracking-tighter",
                      app.status === 'APPROVED' ? "bg-emerald-100 text-emerald-600" :
                      app.status === 'DISAPPROVED' ? "bg-red-100 text-red-600" :
                      "bg-amber-100 text-amber-600"
                    )}>
                      {app.status}
                    </span>
                  </div>
                  <p className="font-medium text-slate-700">{app.type}</p>
                  <div className="flex justify-between mt-2 text-slate-400">
                    <span>{new Date(app.createdAt).toLocaleDateString()}</span>
                    {app.approvedAmount && <span className="font-bold text-slate-800">{formatCurrency(app.approvedAmount)}</span>}
                  </div>
                </div>
              )) : (
                <div className="text-center py-8 text-slate-400 italic text-sm">
                  No previous assistance records.
                </div>
              )}
            </div>
          </div>

          <div className="card bg-amber-50 border-amber-100">
            <div className="flex gap-3">
              <AlertCircle className="text-amber-500 shrink-0" size={20} />
              <div>
                <h4 className="text-sm font-bold text-amber-800 mb-1">Important Note</h4>
                <p className="text-xs text-amber-700 leading-relaxed">
                  Ensure all information is verified against original documents before submitting. Approved assistance will be recorded permanently in the system.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
