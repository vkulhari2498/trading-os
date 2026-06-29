import type { BaseEntity, Currency, ID } from './common';

export type UserRole = 'USER' | 'ADMIN' | 'COACH';
export type SubscriptionTier = 'FREE' | 'PRO' | 'ENTERPRISE';

export interface User extends BaseEntity {
  email: string;
  name: string;
  role: UserRole;
  subscriptionTier: SubscriptionTier;
  preferences: UserPreferences;
  isActive: boolean;
  lastLoginAt?: Date;
}

export interface UserPreferences {
  defaultCurrency: Currency;
  defaultRiskPercent: number;
  defaultAccountSize: number;
  timezone: string;
  dateFormat: string;
  theme: 'light' | 'dark' | 'system';
}

export interface TraderDNA {
  patternRecognition: number;
  riskDiscipline: number;
  emotionalControl: number;
  consistency: number;
  adaptability: number;
  learningVelocity: number;
  lastUpdated: Date;
}
