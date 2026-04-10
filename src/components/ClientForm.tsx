/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { useFirebase } from '../context/FirebaseContext';
import { doc, getDoc, setDoc, collection } from 'firebase/firestore';
import { Client, FamilyMember } from '../types';
import { Save, X, Plus, Trash2, ChevronRight, ChevronLeft, User, MapPin, Users, GraduationCap, History, ClipboardCheck } from 'lucide-react';
import { cn, calculateAge, generatePCN } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { PH_LOCATIONS, PH_PROVINCES } from '../lib/ph-locations';

interface ClientFormProps {
  mode: 'onsite' | 'survey' | 'update';
}

export default function ClientForm({ mode }: ClientFormProps) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { profile } = useFirebase();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<Partial<Client>>({
    pcnNo: generatePCN(),
    familyMembers: [],
    sectors: {
      isIP: false,
      isFarmer: false,
      isSoloParent: false,
      isPWD: false,
      isSenior: false,
      isDriver: false,
      isBarangayWorker: false,
      isOfficial: false,
      isGovEmployee: false,
      is4Ps: false,
      isOthers: false,
    },
    functionalLiteracy: {
      reading: false,
      writing: false,
      counting: false,
      understanding: false,
      none: false,
    }
  });

  useEffect(() => {
    if (mode === 'update' && id) {
      const fetchClient = async () => {
        try {
          const docRef = doc(db, 'clients', id);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            setFormData({ id: docSnap.id, ...docSnap.data() } as Client);
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `clients/${id}`);
        }
      };
      fetchClient();
    }
  }, [id, mode]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => {
      const newData = { ...prev, [name]: value };
      if (name === 'birthday') {
        newData.age = calculateAge(value);
      }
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

  const handleNestedInputChange = (category: string, field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [category]: { ...((prev as any)[category] || {}), [field]: value }
    }));
  };

  const handleSectorChange = (sector: string, checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      sectors: { ...prev.sectors, [sector]: checked }
    }));
  };

  const addFamilyMember = () => {
    setFormData(prev => ({
      ...prev,
      familyMembers: [
        ...(prev.familyMembers || []),
        { lastName: '', firstName: '', middleName: '', birthday: '', age: 0, contactNumber: '', relationship: '' }
      ]
    }));
  };

  const updateFamilyMember = (index: number, field: keyof FamilyMember, value: any) => {
    setFormData(prev => {
      const members = [...(prev.familyMembers || [])];
      members[index] = { ...members[index], [field]: value };
      if (field === 'birthday') {
        members[index].age = calculateAge(value);
      }
      return { ...prev, familyMembers: members };
    });
  };

  const removeFamilyMember = (index: number) => {
    setFormData(prev => ({
      ...prev,
      familyMembers: prev.familyMembers?.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Basic validation
    if (!formData.firstName || !formData.lastName || !formData.birthday) {
      alert('Please fill out all required fields.');
      return;
    }

    setLoading(true);
    try {
      const clientId = formData.id || Math.random().toString(36).substr(2, 9);
      const finalData = {
        ...formData,
        id: clientId,
        createdAt: formData.createdAt || new Date().toISOString(),
        createdBy: formData.createdBy || profile?.username || 'system',
        updatedAt: new Date().toISOString(),
      } as Client;

      const docRef = doc(db, 'clients', clientId);
      await setDoc(docRef, finalData);
      navigate('/clients');
    } catch (error) {
      handleFirestoreError(error, mode === 'update' ? OperationType.UPDATE : OperationType.CREATE, 'clients');
    } finally {
      setLoading(false);
    }
  };

  const steps = [
    { title: 'Personal Details', icon: User },
    { title: 'Address & Work', icon: MapPin },
    { title: 'Family & Household', icon: Users },
    { title: 'Education & History', icon: GraduationCap },
    { title: 'Survey Details', icon: ClipboardCheck },
  ];

  const currentSteps = mode === 'onsite' ? steps.slice(0, 3) : steps;

  return (
    <div className="max-w-4xl mx-auto">
      {/* Progress Stepper */}
      <div className="mb-12 flex justify-between relative">
        <div className="absolute top-1/2 left-0 w-full h-0.5 bg-slate-200 -translate-y-1/2 z-0"></div>
        {currentSteps.map((s, i) => (
          <div key={s.title} className="relative z-10 flex flex-col items-center gap-2">
            <div 
              className={cn(
                "w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300",
                step > i + 1 ? "bg-emerald-500 text-white" : 
                step === i + 1 ? "bg-primary text-white scale-110 shadow-lg shadow-primary/20" : 
                "bg-white border-2 border-slate-200 text-slate-400"
              )}
            >
              <s.icon size={18} />
            </div>
            <span className={cn(
              "text-[10px] uppercase font-bold tracking-wider",
              step === i + 1 ? "text-primary" : "text-slate-400"
            )}>
              {s.title}
            </span>
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="card space-y-6"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-3">
                  <label className="label">PCN No.</label>
                  <input type="text" name="pcnNo" value={formData.pcnNo} readOnly className="input-field bg-slate-50 font-mono" />
                </div>
                <div>
                  <label className="label">Last Name</label>
                  <input type="text" name="lastName" value={formData.lastName || ''} onChange={handleInputChange} className="input-field" required />
                </div>
                <div>
                  <label className="label">First Name</label>
                  <input type="text" name="firstName" value={formData.firstName || ''} onChange={handleInputChange} className="input-field" required />
                </div>
                <div>
                  <label className="label">Middle Name</label>
                  <input type="text" name="middleName" value={formData.middleName || ''} onChange={handleInputChange} className="input-field" />
                </div>
                <div>
                  <label className="label">Birthday</label>
                  <input type="date" name="birthday" value={formData.birthday || ''} onChange={handleInputChange} className="input-field" required />
                </div>
                <div>
                  <label className="label">Age</label>
                  <input type="number" name="age" value={formData.age || ''} readOnly className="input-field bg-slate-50" />
                </div>
                <div>
                  <label className="label">Sex</label>
                  <select name="sex" value={formData.sex || ''} onChange={handleInputChange} className="input-field" required>
                    <option value="">Select Sex</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
                <div>
                  <label className="label">Contact Number</label>
                  <input type="text" name="contactNumber" value={formData.contactNumber || ''} onChange={handleInputChange} className="input-field" maxLength={11} required />
                </div>
                <div className="md:col-span-2">
                  <label className="label">Email / Facebook</label>
                  <input type="text" name="emailFacebook" value={formData.emailFacebook || ''} onChange={handleInputChange} className="input-field" />
                </div>
                <div>
                  <label className="label">Citizenship</label>
                  <input type="text" name="citizenship" value={formData.citizenship || ''} onChange={handleInputChange} className="input-field" />
                </div>
                <div>
                  <label className="label">Civil Status</label>
                  <select name="civilStatus" value={formData.civilStatus || ''} onChange={handleInputChange} className="input-field">
                    <option value="">Select Status</option>
                    <option value="Single">Single</option>
                    <option value="Married">Married</option>
                    <option value="Widowed">Widowed</option>
                    <option value="Separated">Separated</option>
                    <option value="Solo Parent">Solo Parent</option>
                  </select>
                </div>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="card space-y-6"
            >
              <h3 className="text-lg font-bold text-slate-800 border-b pb-2">Residential Address</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="label">Province</label>
                  <select 
                    name="province" 
                    value={formData.province || ''} 
                    onChange={handleInputChange} 
                    className="input-field" 
                    required
                  >
                    <option value="">Select Province</option>
                    {PH_PROVINCES.map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Municipality</label>
                  <select 
                    name="municipality" 
                    value={formData.municipality || ''} 
                    onChange={handleInputChange} 
                    className="input-field" 
                    required
                    disabled={!formData.province}
                  >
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
                  <select 
                    name="barangay" 
                    value={formData.barangay || ''} 
                    onChange={handleInputChange} 
                    className="input-field" 
                    required
                    disabled={!formData.municipality}
                  >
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
                  <input type="text" name="purokSitio" value={formData.purokSitio || ''} onChange={handleInputChange} className="input-field" required />
                </div>
              </div>

              <h3 className="text-lg font-bold text-slate-800 border-b pb-2 pt-4">Employment Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="label">Occupation / Trabaho</label>
                  <input type="text" name="occupation" value={formData.occupation || ''} onChange={handleInputChange} className="input-field" required />
                </div>
                <div>
                  <label className="label">Monthly Income (Php)</label>
                  <input type="number" name="monthlyIncome" value={formData.monthlyIncome || ''} onChange={handleInputChange} className="input-field" required />
                </div>
                {mode === 'survey' && (
                  <>
                    <div className="md:col-span-2">
                      <label className="label">Work Address (Purok, Brgy, Mun, Prov)</label>
                      <input type="text" name="workAddress" value={`${formData.workPurokSitio || ''} ${formData.workBarangay || ''} ${formData.workMunicipality || ''} ${formData.workProvince || ''}`.trim()} onChange={(e) => {
                        const parts = e.target.value.split(',');
                        setFormData(prev => ({
                          ...prev,
                          workPurokSitio: parts[0]?.trim() || '',
                          workBarangay: parts[1]?.trim() || '',
                          workMunicipality: parts[2]?.trim() || '',
                          workProvince: parts[3]?.trim() || ''
                        }));
                      }} className="input-field" placeholder="Purok, Barangay, Municipality, Province" />
                    </div>
                  </>
                )}
              </div>

              {mode === 'survey' && (
                <>
                  <h3 className="text-lg font-bold text-slate-800 border-b pb-2 pt-4">Other Addresses</h3>
                  <div className="space-y-4">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" checked={formData.permanentAddressSameAsResidential} onChange={(e) => setFormData(prev => ({ ...prev, permanentAddressSameAsResidential: e.target.checked }))} />
                      <span className="text-sm">Permanent Address same as Residential</span>
                    </label>
                    {!formData.permanentAddressSameAsResidential && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <input type="text" placeholder="Permanent Province" value={formData.permProvince || ''} onChange={(e) => handleInputChange(e as any)} name="permProvince" className="input-field" />
                        <input type="text" placeholder="Permanent Municipality" value={formData.permMunicipality || ''} onChange={(e) => handleInputChange(e as any)} name="permMunicipality" className="input-field" />
                      </div>
                    )}
                    
                    <label className="flex items-center gap-2 cursor-pointer pt-2">
                      <input type="checkbox" checked={formData.votingAddressSameAsResidential} onChange={(e) => setFormData(prev => ({ ...prev, votingAddressSameAsResidential: e.target.checked }))} />
                      <span className="text-sm">Voting Address same as Residential</span>
                    </label>
                    {!formData.votingAddressSameAsResidential && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <input type="text" placeholder="Voting Province" value={formData.voteProvince || ''} onChange={(e) => handleInputChange(e as any)} name="voteProvince" className="input-field" />
                        <input type="text" placeholder="Voting Municipality" value={formData.voteMunicipality || ''} onChange={(e) => handleInputChange(e as any)} name="voteMunicipality" className="input-field" />
                      </div>
                    )}
                  </div>
                </>
              )}
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="card">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-lg font-bold text-slate-800">Family Members</h3>
                  <button type="button" onClick={addFamilyMember} className="btn-secondary flex items-center gap-2 text-xs">
                    <Plus size={14} /> Add Member
                  </button>
                </div>
                
                <div className="space-y-4">
                  {formData.familyMembers?.map((member, i) => (
                    <div key={i} className="p-4 bg-slate-50 rounded-xl border border-slate-200 relative group">
                      <button 
                        type="button" 
                        onClick={() => removeFamilyMember(i)}
                        className="absolute top-4 right-4 text-slate-400 hover:text-red-500 transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <input 
                          placeholder="Last Name" 
                          value={member.lastName} 
                          onChange={(e) => updateFamilyMember(i, 'lastName', e.target.value)}
                          className="input-field bg-white"
                        />
                        <input 
                          placeholder="First Name" 
                          value={member.firstName} 
                          onChange={(e) => updateFamilyMember(i, 'firstName', e.target.value)}
                          className="input-field bg-white"
                        />
                        <input 
                          placeholder="Relationship" 
                          value={member.relationship} 
                          onChange={(e) => updateFamilyMember(i, 'relationship', e.target.value)}
                          className="input-field bg-white"
                        />
                        <input 
                          type="date" 
                          value={member.birthday} 
                          onChange={(e) => updateFamilyMember(i, 'birthday', e.target.value)}
                          className="input-field bg-white"
                        />
                        <div className="flex items-center gap-2 px-4 bg-white rounded-lg border border-slate-300 text-sm text-slate-500">
                          Age: <span className="font-bold text-slate-800">{member.age}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                  {(!formData.familyMembers || formData.familyMembers.length === 0) && (
                    <div className="text-center py-8 text-slate-400 italic text-sm">
                      No family members added yet.
                    </div>
                  )}
                </div>
              </div>

              {mode === 'survey' && (
                <div className="card">
                  <h3 className="text-lg font-bold text-slate-800 mb-6">Spouse Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div>
                      <label className="label">Last Name</label>
                      <input type="text" value={formData.spouse?.lastName || ''} onChange={(e) => handleNestedInputChange('spouse', 'lastName', e.target.value)} className="input-field" />
                    </div>
                    <div>
                      <label className="label">First Name</label>
                      <input type="text" value={formData.spouse?.firstName || ''} onChange={(e) => handleNestedInputChange('spouse', 'firstName', e.target.value)} className="input-field" />
                    </div>
                    <div>
                      <label className="label">Middle Name</label>
                      <input type="text" value={formData.spouse?.middleName || ''} onChange={(e) => handleNestedInputChange('spouse', 'middleName', e.target.value)} className="input-field" />
                    </div>
                    <div>
                      <label className="label">Birthday</label>
                      <input type="date" value={formData.spouse?.birthday || ''} onChange={(e) => handleNestedInputChange('spouse', 'birthday', e.target.value)} className="input-field" />
                    </div>
                    <div>
                      <label className="label">Occupation</label>
                      <input type="text" value={formData.spouse?.job || ''} onChange={(e) => handleNestedInputChange('spouse', 'job', e.target.value)} className="input-field" />
                    </div>
                    <div>
                      <label className="label">Monthly Income</label>
                      <input type="number" value={formData.spouse?.monthlyIncome || ''} onChange={(e) => handleNestedInputChange('spouse', 'monthlyIncome', e.target.value)} className="input-field" />
                    </div>
                  </div>
                </div>
              )}

              <div className="card">
                <h3 className="text-lg font-bold text-slate-800 mb-6">Sector / Category</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {Object.entries(formData.sectors || {}).filter(([key]) => key.startsWith('is')).map(([key, val]) => (
                    <label key={key} className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 hover:bg-slate-50 cursor-pointer transition-colors">
                      <input 
                        type="checkbox" 
                        checked={val as boolean} 
                        onChange={(e) => handleSectorChange(key, e.target.checked)}
                        className="w-5 h-5 rounded text-primary focus:ring-primary"
                      />
                      <span className="text-sm font-medium text-slate-700">
                        {key.replace('is', '').replace(/([A-Z])/g, ' $1').trim()}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {step === 4 && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="card">
                <h3 className="text-lg font-bold text-slate-800 mb-6">Educational Attainment</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="label">Elementary</label>
                    <input type="text" value={formData.education?.elementary || ''} onChange={(e) => handleNestedInputChange('education', 'elementary', e.target.value)} className="input-field" />
                  </div>
                  <div>
                    <label className="label">Year Graduated</label>
                    <input type="text" value={formData.education?.elemYear || ''} onChange={(e) => handleNestedInputChange('education', 'elemYear', e.target.value)} className="input-field" />
                  </div>
                  <div>
                    <label className="label">High School</label>
                    <input type="text" value={formData.education?.highSchool || ''} onChange={(e) => handleNestedInputChange('education', 'highSchool', e.target.value)} className="input-field" />
                  </div>
                  <div>
                    <label className="label">Year Graduated</label>
                    <input type="text" value={formData.education?.hsYear || ''} onChange={(e) => handleNestedInputChange('education', 'hsYear', e.target.value)} className="input-field" />
                  </div>
                  <div>
                    <label className="label">College</label>
                    <input type="text" value={formData.education?.college || ''} onChange={(e) => handleNestedInputChange('education', 'college', e.target.value)} className="input-field" />
                  </div>
                  <div>
                    <label className="label">Course</label>
                    <input type="text" value={formData.education?.course || ''} onChange={(e) => handleNestedInputChange('education', 'course', e.target.value)} className="input-field" />
                  </div>
                </div>
              </div>

              <div className="card">
                <h3 className="text-lg font-bold text-slate-800 mb-6">Functional Literacy</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {Object.entries(formData.functionalLiteracy || {}).map(([key, val]) => (
                    <label key={key} className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 hover:bg-slate-50 cursor-pointer transition-colors">
                      <input 
                        type="checkbox" 
                        checked={val as boolean} 
                        onChange={(e) => handleNestedInputChange('functionalLiteracy', key, e.target.checked)}
                        className="w-5 h-5 rounded text-primary focus:ring-primary"
                      />
                      <span className="text-sm font-medium text-slate-700">
                        {key.charAt(0).toUpperCase() + key.slice(1)}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {step === 5 && (
            <motion.div
              key="step5"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="card">
                <h3 className="text-lg font-bold text-slate-800 mb-6">Housing & Sanitation</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="label">Housing Ownership</label>
                    <select value={formData.housing?.ownershipLevel || ''} onChange={(e) => handleNestedInputChange('housing', 'ownershipLevel', e.target.value)} className="input-field">
                      <option value="">Select Option</option>
                      <option value="Owned">Owned</option>
                      <option value="Rented">Rented</option>
                      <option value="Living with Parents">Living with Parents</option>
                    </select>
                  </div>
                  <div>
                    <label className="label">Water Source</label>
                    <select value={formData.waterSanitation?.waterLevel || ''} onChange={(e) => handleNestedInputChange('waterSanitation', 'waterLevel', e.target.value)} className="input-field">
                      <option value="">Select Option</option>
                      <option value="Level 1">Level 1 (Point Source)</option>
                      <option value="Level 2">Level 2 (Communal Faucet)</option>
                      <option value="Level 3">Level 3 (Individual Connection)</option>
                    </select>
                  </div>
                  <div>
                    <label className="label">Toilet Type</label>
                    <select value={formData.waterSanitation?.toiletLevel || ''} onChange={(e) => handleNestedInputChange('waterSanitation', 'toiletLevel', e.target.value)} className="input-field">
                      <option value="">Select Option</option>
                      <option value="Water-sealed">Water-sealed</option>
                      <option value="Pit Latrine">Pit Latrine</option>
                      <option value="None">None</option>
                    </select>
                  </div>
                  <div>
                    <label className="label">Lighting Source</label>
                    <select value={formData.housing?.lightingLevel || ''} onChange={(e) => handleNestedInputChange('housing', 'lightingLevel', e.target.value)} className="input-field">
                      <option value="">Select Option</option>
                      <option value="Electricity">Electricity</option>
                      <option value="Kerosene">Kerosene</option>
                      <option value="Solar">Solar</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="card">
                <h3 className="text-lg font-bold text-slate-800 mb-6">Social Issues Knowledge</h3>
                <div className="grid grid-cols-1 gap-6">
                  <div>
                    <label className="label">Knowledge on Children's Rights</label>
                    <textarea value={formData.socialIssuesKnowledge?.childrenRights || ''} onChange={(e) => handleNestedInputChange('socialIssuesKnowledge', 'childrenRights', e.target.value)} className="input-field" />
                  </div>
                  <div>
                    <label className="label">Knowledge on GBV (Gender-Based Violence)</label>
                    <textarea value={formData.socialIssuesKnowledge?.gbv || ''} onChange={(e) => handleNestedInputChange('socialIssuesKnowledge', 'gbv', e.target.value)} className="input-field" />
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex justify-between pt-8 border-t">
          <button
            type="button"
            onClick={() => step > 1 ? setStep(step - 1) : navigate('/clients')}
            className="btn-secondary flex items-center gap-2"
          >
            <ChevronLeft size={18} /> {step === 1 ? 'Cancel' : 'Back'}
          </button>
          
          {step < currentSteps.length ? (
            <button
              type="button"
              onClick={() => setStep(step + 1)}
              className="btn-primary flex items-center gap-2"
            >
              Next <ChevronRight size={18} />
            </button>
          ) : (
            <button
              type="submit"
              disabled={loading}
              className="btn-primary flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <Save size={18} /> {mode === 'update' ? 'Update Client' : 'Save Client'}
                </>
              )}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
