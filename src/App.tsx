import { useState, useEffect } from 'react';
import { LandingPage } from './components/LandingPage';
import { OnboardingFlow } from './components/OnboardingFlow';
import { Dashboard } from './components/Dashboard';
import { JobSearchPage } from './components/JobSearchPage';
import { DocumentGenerator } from './components/DocumentGenerator';
import { AppState, User } from './types';

export default function App() {
  const [view, setView] = useState<AppState | 'job-search' | 'doc-gen'>('landing');
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const origin = event.origin;
      if (!origin.endsWith('.run.app') && !origin.includes('localhost')) {
        return;
      }
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        // In a real app, you'd fetch the user profile here
        const mockUser: User = {
          id: '1',
          email: 'user@example.com',
          fullName: 'New User',
          onboardingCompleted: false, // This would be fetched from DB
          subscriptionTier: 'free',
        };
        
        setUser(mockUser);
        
        if (mockUser.onboardingCompleted) {
          setView('dashboard');
        } else {
          setView('onboarding');
        }
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const handleOnboardingComplete = () => {
    if (user) {
      setUser({ ...user, onboardingCompleted: true });
    }
    setView('dashboard');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      {view === 'landing' && <LandingPage onConnect={() => {}} />}
      {view === 'onboarding' && (
        <OnboardingFlow onComplete={handleOnboardingComplete} />
      )}
      {view === 'dashboard' && <Dashboard user={user} onNavigate={setView} />}
      {view === 'job-search' && (
        <div className="flex h-screen overflow-hidden">
          <Dashboard user={user} onNavigate={setView} isSidebarOnly />
          <div className="flex-1 overflow-y-auto">
            <JobSearchPage />
          </div>
        </div>
      )}
      {view === 'doc-gen' && (
        <div className="flex h-screen overflow-hidden">
          <Dashboard user={user} onNavigate={setView} isSidebarOnly />
          <div className="flex-1 overflow-y-auto">
            <DocumentGenerator />
          </div>
        </div>
      )}
    </div>
  );
}
