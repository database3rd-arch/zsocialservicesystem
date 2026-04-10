import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import md5 from 'md5';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function hashPassword(password: string): string {
  return md5(password);
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
  }).format(amount);
}

export function calculateAge(birthday: string): number {
  const birthDate = new Date(birthday);
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
}

export function generatePCN(): string {
  return 'PCN-' + Math.random().toString(36).substr(2, 9).toUpperCase();
}

export function generateSeriesNumber(): string {
  return Math.floor(1000 + Math.random() * 9000).toString();
}
