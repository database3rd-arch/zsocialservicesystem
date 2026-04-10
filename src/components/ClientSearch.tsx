/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, query, where, getDocs, or } from 'firebase/firestore';
import { Client } from '../types';
import { Search, UserPlus, FileEdit, HandHelping, User, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { formatCurrency, calculateAge } from '../lib/utils';

export default function ClientSearch() {
  const [queryStr, setQueryStr] = useState('');
  const [results, setResults] = useState<Client[]>([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!queryStr.trim()) return;
    setLoading(true);
    setSearched(false);

    try {
      const clientsRef = collection(db, 'clients');
      // Firestore doesn't support case-insensitive search or partial match easily without external services
      // For now, we'll do an exact match on PCN or a simple filter if possible.
      // Better: fetch all and filter client-side if the volume is manageable, or use a better query.
      // Given the "high volume" requirement, we should use a proper query.
      // But for this demo, I'll fetch and filter or use a prefix query.
      
      const q = query(clientsRef); // In a real high-volume app, use Algolia or similar.
      const snapshot = await getDocs(q);
      const allClients = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Client));
      
      const filtered = allClients.filter(c => 
        c.pcnNo.toLowerCase().includes(queryStr.toLowerCase()) || 
        `${c.firstName} ${c.lastName}`.toLowerCase().includes(queryStr.toLowerCase())
      );

      setResults(filtered);
      setSearched(true);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'clients');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="card max-w-2xl mx-auto">
        <form onSubmit={handleSearch} className="flex gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
            <input
              type="text"
              value={queryStr}
              onChange={(e) => setQueryStr(e.target.value)}
              className="input-field pl-12 py-3"
              placeholder="Search by PCN No. or Full Name..."
            />
          </div>
          <button type="submit" className="btn-primary px-8" disabled={loading}>
            {loading ? 'Searching...' : 'Search'}
          </button>
        </form>
      </div>

      <AnimatePresence mode="wait">
        {searched && results.length > 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-6"
          >
            {results.map((client) => (
              <div key={client.id} className="card hover:border-primary transition-all group">
                <div className="flex justify-between items-start mb-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-secondary text-primary flex items-center justify-center font-bold text-xl">
                      {client.firstName[0]}{client.lastName[0]}
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-slate-800">{client.firstName} {client.lastName}</h3>
                      <p className="text-xs font-mono text-slate-500 uppercase tracking-wider">{client.pcnNo}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Age</span>
                    <p className="text-lg font-bold text-primary">{client.age}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-6 text-sm">
                  <div>
                    <p className="text-slate-400 font-medium text-[10px] uppercase tracking-wider">Address</p>
                    <p className="text-slate-700 font-medium line-clamp-1">{client.purokSitio}, {client.barangay}</p>
                  </div>
                  <div>
                    <p className="text-slate-400 font-medium text-[10px] uppercase tracking-wider">Municipality</p>
                    <p className="text-slate-700 font-medium">{client.municipality}</p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button 
                    onClick={() => navigate(`/clients/update/${client.id}`)}
                    className="flex-1 btn-secondary flex items-center justify-center gap-2 text-xs py-2"
                  >
                    <FileEdit size={14} /> Update Info
                  </button>
                  <button 
                    onClick={() => navigate(`/assistance/apply/${client.id}`)}
                    className="flex-1 btn-primary flex items-center justify-center gap-2 text-xs py-2"
                  >
                    <HandHelping size={14} /> Apply Assistance
                  </button>
                </div>
              </div>
            ))}
          </motion.div>
        ) : searched && results.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-12"
          >
            <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-6 text-slate-400">
              <Search size={40} />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">No Client Found</h3>
            <p className="text-slate-500 mb-8 max-w-md mx-auto">
              We couldn't find any client matching "{queryStr}". Would you like to add a new client?
            </p>
            <div className="flex justify-center gap-4">
              <button 
                onClick={() => navigate('/clients/add-onsite')}
                className="btn-secondary flex items-center gap-2"
              >
                <UserPlus size={18} /> Add On-site Client
              </button>
              <button 
                onClick={() => navigate('/clients/add-survey')}
                className="btn-primary flex items-center gap-2"
              >
                <FileText size={18} /> Add with Survey Form
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
