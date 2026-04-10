/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'SUPER_ADMIN' | 'APPROVING_OFFICER' | 'PERSONNEL';

export interface User {
  id: string;
  username: string;
  fullName: string;
  passwordHash: string; // MD5 as requested
  role: UserRole;
  birthday: string;
  province: string;
  municipality: string;
  barangay: string;
  purokSitio: string;
  dateStarted: string;
  isBlocked: boolean;
  isTemporaryPassword: boolean;
  status: 'Active' | 'Blocked';
  createdAt: string;
  email?: string;
}

export interface ChatMessage {
  id: string;
  text: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  createdAt: string;
}

export type AssistanceType = 
  | 'Hospital bill' 
  | 'Burial Assistance' 
  | 'Educational Assistance' 
  | 'Laboratory' 
  | 'MRI' 
  | 'CT scan' 
  | 'Ultrasound' 
  | 'Surgical Mission' 
  | 'Medical Mission' 
  | 'Others';

export type AssistanceAgency = 'DSWD' | 'DOH-MAIP';

export interface AssistanceApplication {
  id: string;
  clientId: string;
  pcnNo: string;
  fullName: string;
  status: 'PENDING' | 'APPROVED' | 'DISAPPROVED';
  agency: AssistanceAgency;
  type: AssistanceType;
  typeOthers?: string;
  runningBill: number;
  institution: string;
  diagnosis: string;
  referredBy: string;
  relationshipToReferrer: string;
  remarks: string;
  
  // Other agencies
  pswdoAmount: number;
  dswdAmount: number;
  swerteAmount: number;
  mswdoAmount: number;
  pcsoAmount: number;
  
  claimedBy: string;
  relationshipOfClaimant: string;
  
  // Approval details
  approvedAmount?: number;
  disapprovalRemarks?: string;
  approvedBy?: string;
  approvedAt?: string;
  
  createdAt: string;
  createdBy: string;
  municipality: string;
}

export interface FamilyMember {
  lastName: string;
  firstName: string;
  middleName: string;
  birthday: string;
  age: number;
  contactNumber: string;
  relationship: string;
  // For survey form
  isStudent?: boolean;
  isWorking?: boolean;
  job?: string;
  monthlyIncome?: number;
  gradeLevel?: string;
  schoolName?: string;
}

export interface Client {
  id: string;
  pcnNo: string;
  lastName: string;
  firstName: string;
  middleName: string;
  birthday: string;
  age: number;
  contactNumber: string;
  emailFacebook: string;
  sex: 'Male' | 'Female' | string;
  occupation: string;
  monthlyIncome: number;
  
  // Address
  province: string;
  municipality: string;
  barangay: string;
  purokSitio: string;
  
  // Work Address
  workPurokSitio?: string;
  workBarangay?: string;
  workMunicipality?: string;
  workProvince?: string;
  
  // Sector
  sectors: {
    isIP: boolean;
    ipTribe?: string;
    isFarmer: boolean;
    farmerCrop?: string;
    isSoloParent: boolean;
    isPWD: boolean;
    isSenior: boolean;
    isDriver: boolean;
    isBarangayWorker: boolean;
    barangayWorkerDesignation?: string;
    isOfficial: boolean;
    officialDesignation?: string;
    isGovEmployee: boolean;
    govEmployeeContract?: string;
    is4Ps: boolean;
    isOthers: boolean;
    othersSpecify?: string;
  };
  
  familyMembers: FamilyMember[];
  
  // Survey specific
  citizenship?: string;
  civilStatus?: string;
  permanentAddressSameAsResidential?: boolean;
  permProvince?: string;
  permMunicipality?: string;
  permBarangay?: string;
  permPurokSitio?: string;
  
  votingAddressSameAsResidential?: boolean;
  voteProvince?: string;
  voteMunicipality?: string;
  voteBarangay?: string;
  votePurokSitio?: string;
  
  spouse?: {
    lastName: string;
    firstName: string;
    middleName: string;
    birthday: string;
    age: number;
    job: string;
    workAddress: string;
    monthlyIncome: number;
    sectors: any;
  };
  
  education?: {
    elementary: string;
    elemYear: string;
    highSchool: string;
    hsYear: string;
    college: string;
    collegeYear: string;
    course: string;
    vocational: string;
    ncCertificate: string;
    vocYear: string;
  };
  
  functionalLiteracy?: {
    reading: boolean;
    writing: boolean;
    counting: boolean;
    understanding: boolean;
    none: boolean;
  };
  
  assistanceHistory?: any[];
  otherAssistanceNeeded?: string;
  
  // Skills and other survey fields
  skills?: { skill: string; level: string }[];
  householdIncomeSixMonths?: number;
  hasSocialSecurity?: boolean;
  healthStatus?: {
    servicesLevel: string;
    healthLevel: string;
  };
  nutrition?: {
    mealsPerDay: string;
    childrenNutrition: { name: string; age: number; weight: number; level: string }[];
  };
  skillsToLearn?: string[];
  hasFinancialAssets?: boolean;
  financialAssets?: { particulars: string; amount: number }[];
  
  waterSanitation?: {
    waterLevel: string;
    toiletLevel: string;
    wasteLevel: string;
  };
  housing?: {
    roofLevel: string;
    wallLevel: string;
    ownershipLevel: string;
    lightingLevel: string;
  };
  familyDuties?: {
    householdParticipation: string;
    orgParticipation: { name: string; level: string }[];
  };
  socialIssuesKnowledge?: {
    childrenRights: string;
    gbv: string;
    drrm: string;
  };
  
  createdAt: string;
  createdBy: string;
  updatedAt: string;
}
