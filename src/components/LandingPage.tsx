import { Rocket, CheckCircle, ArrowRight, Play, Star } from 'lucide-react';
import { motion } from 'motion/react';

interface LandingPageProps {
  onConnect: () => void;
}

export function LandingPage({ onConnect }: LandingPageProps) {
  const handleConnect = async () => {
    try {
      const response = await fetch('/api/auth/google/url');
      if (!response.ok) throw new Error('Failed to get auth URL');
      const { url } = await response.json();
      
      const authWindow = window.open(url, 'google_oauth_popup', 'width=600,height=700');
      if (!authWindow) {
        alert('Please allow popups for this site to connect your account.');
      }
    } catch (error) {
      console.error('OAuth error:', error);
    }
  };

  return (
    <div className="flex flex-col min-h-screen">
      {/* Header */}
      <header className="px-6 py-4 flex items-center justify-between bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <div className="bg-blue-600 p-1.5 rounded-lg">
            <Rocket className="w-6 h-6 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight text-slate-900">CareerLaunch</span>
        </div>
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
          <a href="#features" className="hover:text-blue-600 transition-colors">Features</a>
          <a href="#pricing" className="hover:text-blue-600 transition-colors">Pricing</a>
          <a href="#how-it-works" className="hover:text-blue-600 transition-colors">How it Works</a>
        </nav>
        <div className="flex items-center gap-4">
          <button className="text-sm font-medium text-slate-600 hover:text-blue-600 transition-colors">Sign In</button>
          <button 
            onClick={handleConnect}
            className="bg-orange-500 hover:bg-orange-600 text-white px-5 py-2 rounded-full text-sm font-semibold transition-all shadow-sm"
          >
            Start Free Trial
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-20 pb-32 px-6 overflow-hidden bg-white">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-12 items-center">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h1 className="text-5xl lg:text-7xl font-bold text-slate-900 leading-[1.1] tracking-tight mb-6">
              Land Your Dream Job <span className="text-blue-600">10x Faster</span> with AI
            </h1>
            <p className="text-xl text-slate-600 mb-10 leading-relaxed max-w-xl">
              Automatically apply to 1,500+ jobs monthly while you focus on interviews. 
              The ultimate career partner for African graduates and remote workers.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <button 
                onClick={handleConnect}
                className="bg-orange-500 hover:bg-orange-600 text-white px-8 py-4 rounded-full text-lg font-bold transition-all shadow-lg flex items-center justify-center gap-2"
              >
                Get Started Free <ArrowRight className="w-5 h-5" />
              </button>
              <button className="border border-slate-200 hover:bg-slate-50 text-slate-900 px-8 py-4 rounded-full text-lg font-bold transition-all flex items-center justify-center gap-2">
                <Play className="w-5 h-5 fill-slate-900" /> Watch Demo
              </button>
            </div>
            <div className="mt-12 flex items-center gap-8">
              <div className="flex flex-col">
                <span className="text-2xl font-bold text-slate-900">500+</span>
                <span className="text-sm text-slate-500">Jobs Applied Daily</span>
              </div>
              <div className="w-px h-10 bg-slate-200" />
              <div className="flex flex-col">
                <span className="text-2xl font-bold text-slate-900">87%</span>
                <span className="text-sm text-slate-500">Success Rate</span>
              </div>
              <div className="w-px h-10 bg-slate-200" />
              <div className="flex flex-col">
                <span className="text-2xl font-bold text-slate-900">1,000+</span>
                <span className="text-sm text-slate-500">Trusted Graduates</span>
              </div>
            </div>
          </motion.div>
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="relative"
          >
            <div className="aspect-square bg-blue-50 rounded-3xl overflow-hidden shadow-2xl border border-blue-100 flex items-center justify-center">
              <img 
                src="https://picsum.photos/seed/career/800/800" 
                alt="Career Success" 
                className="object-cover w-full h-full opacity-90"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-blue-900/40 to-transparent" />
              <div className="absolute bottom-6 left-6 right-6 bg-white/90 backdrop-blur-md p-6 rounded-2xl border border-white/20 shadow-xl">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
                    <CheckCircle className="w-6 h-6 text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">Application Successful!</p>
                    <p className="text-xs text-slate-500">Software Engineer at Safaricom</p>
                  </div>
                </div>
                <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-emerald-500 h-full w-[95%]" />
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Problem Section */}
      <section id="features" className="py-24 px-6 bg-slate-50">
        <div className="max-w-7xl mx-auto text-center mb-16">
          <h2 className="text-3xl lg:text-4xl font-bold text-slate-900 mb-4">Job Hunting Shouldn't Feel Like a Full-Time Job</h2>
          <p className="text-slate-600 max-w-2xl mx-auto">We've automated the tedious parts so you can focus on what matters: your career growth.</p>
        </div>
        <div className="max-w-7xl mx-auto grid md:grid-cols-3 gap-8">
          {[
            { title: "20+ Hours Weekly Wasted", desc: "Manually searching across platforms is exhausting and inefficient.", icon: "🕐" },
            { title: "2-3% Response Rate", desc: "Generic applications get ignored. AI personalizes every single one.", icon: "📊" },
            { title: "Overwhelming Stress", desc: "Tracking 100+ applications manually is a nightmare. We handle it all.", icon: "😰" }
          ].map((item, i) => (
            <div key={i} className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <div className="text-4xl mb-4">{item.icon}</div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">{item.title}</h3>
              <p className="text-slate-600 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-white py-12 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-2">
            <Rocket className="w-6 h-6 text-blue-400" />
            <span className="text-xl font-bold tracking-tight">CareerLaunch</span>
          </div>
          <div className="flex gap-8 text-sm text-slate-400">
            <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-white transition-colors">Contact Us</a>
          </div>
          <div className="flex items-center gap-4">
            <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/1/15/M-PESA_LOGO-01.svg/1200px-M-PESA_LOGO-01.svg.png" alt="M-Pesa" className="h-6 object-contain" referrerPolicy="no-referrer" />
            <div className="w-px h-6 bg-slate-700" />
            <span className="text-xs text-slate-500">© 2026 CareerLaunch. All rights reserved.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
