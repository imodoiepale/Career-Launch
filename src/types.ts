export type User = {
  id: string;
  email: string;
  fullName: string;
  onboardingCompleted: boolean;
  subscriptionTier: 'free' | 'starter' | 'professional' | 'premium';
};

export type OnboardingData = {
  fullName: string;
  phone: string;
  whatsappNumber: string;
  linkedinUrl: string;
  desiredRoles: string[];
  preferredLocations: string[];
  minSalary: number;
  n8nWebhookUrl: string;
  n8nApiKey: string;
};

export type AppState = 'landing' | 'onboarding' | 'dashboard';
