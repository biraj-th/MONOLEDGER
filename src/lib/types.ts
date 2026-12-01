export type WorkspaceMode = "Personal" | "Professional" | "Organization";
export const CURRENCY_CODES = ["USD", "EUR", "NPR", "GBP"] as const;
export type CurrencyCode = (typeof CURRENCY_CODES)[number];

export function isCurrencyCode(value: unknown): value is CurrencyCode {
  return CURRENCY_CODES.some((currency) => currency === value);
}
export type ExpenseStatus = "Approved" | "Pending" | "Rejected";
export type BillingCycle = "Monthly" | "Annual" | "Quarterly";
export type SubscriptionStatus = "Active" | "Paused";
export type MemberRole = "Admin" | "Manager" | "Member";
export type PolicyCheck = "Passed" | "Flagged";

export interface User {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}

export interface Workspace {
  id: string;
  name: string;
  mode: WorkspaceMode;
  currency: CurrencyCode;
  storageProvider: string;
  storageContainer: string;
  createdAt: string;
}

export interface WorkspaceMember {
  id: string;
  workspaceId: string;
  userId: string | null;
  name: string;
  email: string;
  role: MemberRole;
  department: string;
  status: "Active" | "Pending";
  createdAt: string;
}

export interface Category {
  id: string;
  workspaceId: string;
  name: string;
  budgetLimit: number;
  createdAt: string;
}

export interface Client {
  id: string;
  workspaceId: string;
  name: string;
  projectName: string;
  hourlyRate: number;
  status: string;
  createdAt: string;
}

export interface Expense {
  id: string;
  workspaceId: string;
  categoryId: string;
  categoryName?: string;
  memberId: string | null;
  memberName?: string | null;
  memberDepartment?: string | null;
  clientId: string | null;
  clientName?: string | null;
  projectName?: string | null;
  merchant: string;
  description: string;
  amount: number;
  date: string;
  status: ExpenseStatus;
  taxDeductible: boolean;
  billable: boolean;
  receiptUrl: string;
  notes: string;
  policyCheck: PolicyCheck;
  createdAt: string;
}

export interface Subscription {
  id: string;
  workspaceId: string;
  categoryId: string;
  categoryName?: string;
  name: string;
  vendor: string;
  amount: number;
  billingCycle: BillingCycle;
  nextBillingDate: string;
  status: SubscriptionStatus;
  autoRenew: boolean;
  createdAt: string;
}
