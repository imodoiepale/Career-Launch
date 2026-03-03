import { User as UserType } from '../types';
import { 
  LayoutDashboard, 
  Search, 
  FileText, 
  MessageSquare, 
  Settings, 
  CreditCard, 
  TrendingUp, 
  Calendar, 
  Bell, 
  LogOut,
  Briefcase,
  Clock,
  CheckCircle2,
  AlertCircle,
  Wand2
} from 'lucide-react';
import { motion } from 'motion/react';

interface DashboardProps {
  user: UserType | null;
  onNavigate: (view: any) => void;
  isSidebarOnly?: boolean;
}

export function Dashboard({ user, onNavigate, isSidebarOnly = false }: DashboardProps) {
  const stats = [
    { label: 'Total Applications', value: '142', trend: '+12%', icon: FileText, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Interview Invites', value: '8', trend: '+2', icon: Calendar, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: 'Response Rate', value: '12.4%', trend: '+1.2%', icon: TrendingUp, color: 'text-orange-600', bg: 'bg-orange-50' },
    { label: 'Days Active', value: '24', trend: 'Streak', icon: Clock, color: 'text-purple-600', bg: 'bg-purple-50' },
  ];

  const activeJobs = [
    { company: 'Safaricom', role: 'Software Engineer', status: 'Applying', progress: 65, logo: 'https://picsum.photos/seed/saf/40/40' },
    { company: 'Andela', role: 'Full Stack Developer', status: 'Applied', progress: 100, logo: 'https://picsum.photos/seed/and/40/40' },
    { company: 'Google', role: 'Cloud Architect', status: 'Pending', progress: 30, logo: 'https://picsum.photos/seed/goo/40/40' },
  ];

  const menuItems = [
    { label: 'Dashboard', icon: LayoutDashboard, view: 'dashboard' },
    { label: 'AI Job Search', icon: Search, view: 'job-search' },
    { label: 'Document Tailoring', icon: Wand2, view: 'doc-gen' },
    { label: 'Applications', icon: FileText, view: 'applications' },
    { label: 'My CVs', icon: FileText, view: 'cvs' },
    { label: 'Messages', icon: MessageSquare, view: 'messages' },
    { label: 'Settings', icon: Settings, view: 'settings' },
  ];

  return (
    <div className={`flex h-screen bg-slate-50 overflow-hidden ${isSidebarOnly ? 'w-64 shrink-0' : 'w-full'}`}>
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col h-full">
        <div className="p-6 flex items-center gap-2 cursor-pointer" onClick={() => onNavigate('dashboard')}>
          <div className="bg-blue-600 p-1 rounded-lg">
            <LayoutDashboard className="w-5 h-5 text-white" />
          </div>
          <span className="text-lg font-bold text-slate-900">CareerLaunch</span>
        </div>

        <nav className="flex-1 px-4 space-y-1">
          {menuItems.map((item, i) => (
            <button 
              key={i}
              onClick={() => onNavigate(item.view)}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                (isSidebarOnly && item.view === 'job-search' && i === 1) || (!isSidebarOnly && item.view === 'dashboard') ? 'bg-blue-50 text-blue-600' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <item.icon className="w-5 h-5" />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-200">
          <div className="flex items-center gap-3 p-2 rounded-xl hover:bg-slate-50 transition-all cursor-pointer">
            <div className="w-10 h-10 rounded-full bg-slate-200 overflow-hidden">
              <img src={`https://ui-avatars.com/api/?name=${user?.fullName || 'User'}`} alt="Avatar" referrerPolicy="no-referrer" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-slate-900 truncate">{user?.fullName || 'User'}</p>
              <p className="text-xs text-slate-500 truncate">{user?.email || 'user@example.com'}</p>
            </div>
            <LogOut className="w-4 h-4 text-slate-400" />
          </div>
        </div>
      </aside>

      {/* Main Content (Only if not sidebar only) */}
      {!isSidebarOnly && (
        <main className="flex-1 overflow-y-auto">
          {/* Header */}
          <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 sticky top-0 z-10">
            <h1 className="text-xl font-bold text-slate-900">Dashboard Overview</h1>
            <div className="flex items-center gap-4">
              <button className="relative p-2 text-slate-400 hover:text-slate-600 transition-all">
                <Bell className="w-5 h-5" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-orange-500 rounded-full border-2 border-white" />
              </button>
              <button 
                onClick={() => onNavigate('job-search')}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2"
              >
                <Search className="w-4 h-4" /> Start New Search
              </button>
            </div>
          </header>

          <div className="p-8 space-y-8">
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {stats.map((stat, i) => (
                <motion.div 
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className={`${stat.bg} ${stat.color} p-3 rounded-xl`}>
                      <stat.icon className="w-6 h-6" />
                    </div>
                    <span className={`text-xs font-bold px-2 py-1 rounded-full ${
                      stat.trend.startsWith('+') ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-50 text-slate-600'
                    }`}>
                      {stat.trend}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-500 mb-1">{stat.label}</p>
                  <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
                </motion.div>
              ))}
            </div>

            <div className="grid lg:grid-cols-3 gap-8">
              {/* Active Jobs */}
              <div className="lg:col-span-2 space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-slate-900">Currently Applying</h2>
                  <button className="text-sm font-bold text-blue-600 hover:text-blue-700">View All</button>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="divide-y divide-slate-100">
                    {activeJobs.map((job, i) => (
                      <div key={i} className="p-6 flex items-center gap-4 hover:bg-slate-50 transition-all">
                        <img src={job.logo} alt={job.company} className="w-10 h-10 rounded-lg border border-slate-100" referrerPolicy="no-referrer" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">{job.role}</p>
                          <p className="text-xs text-slate-500 truncate">{job.company}</p>
                        </div>
                        <div className="text-right space-y-2">
                          <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full ${
                            job.status === 'Applied' ? 'bg-emerald-50 text-emerald-600' : 
                            job.status === 'Applying' ? 'bg-blue-50 text-blue-600' : 'bg-orange-50 text-orange-600'
                          }`}>
                            {job.status}
                          </span>
                          <div className="w-24 bg-slate-100 h-1.5 rounded-full overflow-hidden">
                            <div className={`h-full transition-all duration-1000 ${
                              job.status === 'Applied' ? 'bg-emerald-500' : 
                              job.status === 'Applying' ? 'bg-blue-500' : 'bg-orange-500'
                            }`} style={{ width: `${job.progress}%` }} />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Telegram Integration Section */}
                <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="bg-blue-500 p-2 rounded-xl">
                        <MessageSquare className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h2 className="text-xl font-bold text-slate-900">OpenClaw & Telegram Bot</h2>
                        <p className="text-sm text-slate-500">Connect your desktop automation for 1-click applying.</p>
                      </div>
                    </div>
                    <div className="bg-emerald-50 text-emerald-600 px-3 py-1 rounded-full text-xs font-bold">
                      Ready to Connect
                    </div>
                  </div>
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <p className="text-sm text-slate-600 leading-relaxed">
                        Our Telegram bot acts as a bridge between CareerLaunch and your OpenClaw instance. 
                        It will automatically receive your tailored CV and Cover Letter, open your browser, 
                        and navigate to the job application page to apply on your behalf.
                      </p>
                      <ul className="space-y-2">
                        {[
                          'Automatic CV/CL delivery to bot',
                          'OpenClaw desktop navigation',
                          'Email access for job alerts',
                          'Real-time application status'
                        ].map((text, i) => (
                          <li key={i} className="flex items-center gap-2 text-sm text-slate-700">
                            <CheckCircle2 className="w-4 h-4 text-blue-500" /> {text}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 flex flex-col justify-center items-center text-center space-y-4">
                      <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                        <Settings className="w-6 h-6 text-blue-600" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">Bot Connection Token</p>
                        <p className="text-xs text-slate-500">Use this in your Telegram bot settings</p>
                      </div>
                      <code className="bg-white px-4 py-2 rounded-lg border border-slate-200 text-blue-600 font-mono text-sm">
                        CL-BOT-8829-XJ2
                      </code>
                      <button className="bg-slate-900 text-white px-6 py-2 rounded-xl text-sm font-bold hover:bg-slate-800 transition-all">
                        Connect Bot
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick Actions & Analytics */}
              <div className="space-y-8">
                <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-xl space-y-4">
                  <h3 className="text-lg font-bold">Quick Actions</h3>
                  <div className="grid gap-3">
                    <button 
                      onClick={() => onNavigate('doc-gen')}
                      className="w-full bg-white/10 hover:bg-white/20 text-white py-3 rounded-xl text-sm font-bold transition-all text-left px-4 flex items-center justify-between"
                    >
                      Tailor Documents <Wand2 className="w-4 h-4" />
                    </button>
                    <button className="w-full bg-white/10 hover:bg-white/20 text-white py-3 rounded-xl text-sm font-bold transition-all text-left px-4 flex items-center justify-between">
                      Review Pending Apps <AlertCircle className="w-4 h-4" />
                    </button>
                    <button className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl text-sm font-bold transition-all text-left px-4 flex items-center justify-between">
                      Upgrade to Pro <TrendingUp className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                  <h3 className="text-lg font-bold text-slate-900">n8n Status</h3>
                  <div className="flex items-center justify-between p-3 bg-emerald-50 rounded-xl border border-emerald-100">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                      <span className="text-sm font-bold text-emerald-700">Connected</span>
                    </div>
                    <Settings className="w-4 h-4 text-emerald-600 cursor-pointer" />
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Your automation workflow is running smoothly. 14 new jobs were processed in the last hour.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </main>
      )}
    </div>
  );
}
