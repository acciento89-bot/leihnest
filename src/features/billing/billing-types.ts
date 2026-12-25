export type SubscriptionSnapshot = {
  status: string;
  currentPeriodEnd: Date | null;
  cancelAtPeriodEnd: boolean;
  consumerConsentId?:string|null;
  consumerMailConfirmedAt?:Date|null;
};

export type PlanInterval = "month" | "year";
