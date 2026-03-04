import { Rocket, CheckCircle, ArrowRight, Play, Star, X, Search, Globe, Briefcase, GraduationCap, Wifi, Loader2, ExternalLink, Wand2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useState, useEffect } from 'react';
import { GoogleGenAI } from "@google/genai";
import ReactMarkdown from 'react-markdown';

interface LandingPageProps {
  onConnect: () => void;
}

interface SearchResult {
  title: string;
  organization: string;
  location: string;
  link: string;
  type: string;
  deadline?: string;
}

export function LandingPage({ onConnect }: LandingPageProps) {
  const [showDemo, setShowDemo] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchType, setSearchType] = useState<'job' | 'scholarship' | 'remote'>('job');
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [freeGenerations, setFreeGenerations] = useState(3);
  const [showResumeModal, setShowResumeModal] = useState(false);
  const [pastedResume, setPastedResume] = useState('');
  const [selectedJob, setSelectedJob] = useState<SearchResult | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [generatedDocs, setGeneratedDocs] = useState<{ cv: string; cl: string } | null>(null);
  const [successIndex, setSuccessIndex] = useState(0);

  const successStories = [
    { role: 'Software Engineer', co: 'Safaricom' },
    { role: 'Cloud Architect', co: 'Google' },
    { role: 'Product Manager', co: 'Microsoft' },
    { role: 'Data Scientist', co: 'Amazon' },
    { role: 'Frontend Developer', co: 'Meta' }
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setSuccessIndex((prev) => (prev + 1) % successStories.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem('free_generations');
    if (saved !== null) setFreeGenerations(parseInt(saved));
  }, []);

  useEffect(() => {
    localStorage.setItem('free_generations', freeGenerations.toString());
  }, [freeGenerations]);
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowDemo(false);
    };
    if (showDemo) {
      window.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      window.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [showDemo]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    setHasSearched(true);
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const prompt = `Find the latest 10 ${searchType === 'remote' ? 'remote jobs' : searchType} opportunities related to "${searchQuery}". 
      Return the results as a JSON array of objects with the following structure:
      {
        "title": "Position/Scholarship Title",
        "organization": "Company or University Name",
        "location": "Location or 'Remote'",
        "link": "Direct URL to apply",
        "type": "${searchType}",
        "deadline": "Application deadline if available"
      }
      Only return the JSON array, no other text.`;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
          responseMimeType: "application/json"
        },
      });

      const data = JSON.parse(response.text || '[]');
      setResults(data);
    } catch (error) {
      console.error('Search error:', error);
      // Fallback or error state
    } finally {
      setIsSearching(false);
    }
  };

  const handleApplyClick = (job: SearchResult) => {
    if (freeGenerations <= 0) {
      alert("You've used all your free generations! Please sign in for unlimited access.");
      handleConnect();
      return;
    }
    setSelectedJob(job);
    setShowResumeModal(true);
  };

  const handleGenerateDocs = async () => {
    if (!pastedResume.trim() || !selectedJob) return;
    
    setIsGenerating(true);
    try {
      // 1. Scrape JD
      const scrapeRes = await fetch('/api/jobs/process-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: selectedJob.link }),
      });
      const scrapeData = await scrapeRes.json();
      const jd = scrapeData.jobDescription || `Job Title: ${selectedJob.title}\nCompany: ${selectedJob.organization}\nLocation: ${selectedJob.location}`;

      // 2. Generate Docs
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      
      const cvPrompt = `Tailor this resume for the following job description. 
      IMPORTANT: Make the CV comprehensive, detailed, and long (at least 2 pages worth of content). 
      Expand on achievements, quantify results, and use professional storytelling.
      Return ONLY the markdown resume.
      
      RESUME:
      ${pastedResume}
      
      JD:
      ${jd}`;
      
      const clPrompt = `Write a compelling, detailed cover letter for this job based on my resume. 
      Focus on solving the company's specific problems.
      Return ONLY the markdown cover letter.
      
      RESUME:
      ${pastedResume}
      
      JD:
      ${jd}`;

      const [cvRes, clRes] = await Promise.all([
        ai.models.generateContent({ model: "gemini-3-flash-preview", contents: cvPrompt }),
        ai.models.generateContent({ model: "gemini-3-flash-preview", contents: clPrompt })
      ]);

      setGeneratedDocs({
        cv: cvRes.text || '',
        cl: clRes.text || ''
      });
      setFreeGenerations(prev => prev - 1);
      setShowResumeModal(false);
    } catch (error) {
      console.error('Generation error:', error);
      alert('Failed to generate documents. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('/api/parse-cv', {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();
      if (data.success) {
        setPastedResume(data.text);
      } else {
        alert(data.error || 'Failed to parse file');
      }
    } catch (error) {
      console.error('Upload error:', error);
      alert('Error uploading file');
    } finally {
      setIsUploading(false);
    }
  };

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
        <div className="flex items-center gap-2 group cursor-pointer">
          <motion.div 
            whileHover={{ rotate: 360 }}
            transition={{ duration: 0.5 }}
            className="bg-blue-600 p-1.5 rounded-lg shadow-lg shadow-blue-200"
          >
            <Rocket className="w-6 h-6 text-white" />
          </motion.div>
          <span className="text-2xl font-black tracking-tighter text-slate-900 bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600">
            CareerLaunch
          </span>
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
              <button 
                onClick={() => setShowDemo(true)}
                className="border border-slate-200 hover:bg-slate-50 text-slate-900 px-8 py-4 rounded-full text-lg font-bold transition-all flex items-center justify-center gap-2"
              >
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
            <div className="aspect-square bg-blue-50 rounded-3xl overflow-hidden shadow-2xl border border-blue-100 flex items-center justify-center relative group">
              <img 
                src="https://picsum.photos/seed/career/800/800" 
                alt="Career Success" 
                className="object-cover w-full h-full opacity-90 transition-transform duration-700 group-hover:scale-110"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-blue-900/40 to-transparent" />
              
              {/* Animated Success Carousel */}
              <div className="absolute bottom-6 left-6 right-6 h-28">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={successIndex}
                    initial={{ y: 50, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -50, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 100, damping: 15 }}
                    className="bg-white/90 backdrop-blur-md p-6 rounded-2xl border border-white/20 shadow-xl"
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
                        <CheckCircle className="w-6 h-6 text-emerald-600" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">Application Successful!</p>
                        <p className="text-xs text-slate-500">
                          {successStories[successIndex].role} at {successStories[successIndex].co}
                        </p>
                      </div>
                    </div>
                    <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: "100%" }}
                        transition={{ duration: 3.5, ease: "linear" }}
                        className="bg-emerald-500 h-full"
                      />
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Floating Badges */}
              <motion.div 
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 4, repeat: Infinity }}
                className="absolute top-10 -right-4 bg-white p-3 rounded-xl shadow-lg border border-slate-100 hidden md:block"
              >
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-xs font-bold text-slate-700">Live: 1,240 active users</span>
                </div>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Featured Companies Marquee */}
      <div className="bg-white py-12 border-y border-slate-100 overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 mb-8 text-center">
          <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Helping graduates land roles at</p>
        </div>
        <div className="flex whitespace-nowrap">
          <motion.div 
            animate={{ x: [0, -1000] }}
            transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
            className="flex gap-12 items-center"
          >
            {[
              "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c1/Google_\"G\"_Logo.svg/1200px-Google_\"G\"_Logo.svg.png",
              "https://upload.wikimedia.org/wikipedia/commons/thumb/4/44/Microsoft_logo.svg/2048px-Microsoft_logo.svg.png",
              "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/Amazon_logo.svg/1200px-Amazon_logo.svg.png",
              "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7b/Meta_Platforms_Inc._logo.svg/1200px-Meta_Platforms_Inc._logo.svg.png",
              "https://upload.wikimedia.org/wikipedia/commons/thumb/1/15/M-PESA_LOGO-01.svg/1200px-M-PESA_LOGO-01.svg.png",
              "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b1/Tesla_logo.svg/1200px-Tesla_logo.svg.png",
              "https://upload.wikimedia.org/wikipedia/commons/thumb/0/08/Netflix_2015_logo.svg/1200px-Netflix_2015_logo.svg.png",
              "https://upload.wikimedia.org/wikipedia/commons/thumb/5/58/Uber_logo_2018.svg/1200px-Uber_logo_2018.svg.png",
            ].map((logo, i) => (
              <img key={i} src={logo} alt="Company" className="h-8 md:h-12 grayscale opacity-30 hover:grayscale-0 hover:opacity-100 transition-all cursor-pointer" referrerPolicy="no-referrer" />
            ))}
            {/* Duplicate for seamless loop */}
            {[
              "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c1/Google_\"G\"_Logo.svg/1200px-Google_\"G\"_Logo.svg.png",
              "https://upload.wikimedia.org/wikipedia/commons/thumb/4/44/Microsoft_logo.svg/2048px-Microsoft_logo.svg.png",
              "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/Amazon_logo.svg/1200px-Amazon_logo.svg.png",
              "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7b/Meta_Platforms_Inc._logo.svg/1200px-Meta_Platforms_Inc._logo.svg.png",
              "https://upload.wikimedia.org/wikipedia/commons/thumb/1/15/M-PESA_LOGO-01.svg/1200px-M-PESA_LOGO-01.svg.png",
              "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b1/Tesla_logo.svg/1200px-Tesla_logo.svg.png",
              "https://upload.wikimedia.org/wikipedia/commons/thumb/0/08/Netflix_2015_logo.svg/1200px-Netflix_2015_logo.svg.png",
              "https://upload.wikimedia.org/wikipedia/commons/thumb/5/58/Uber_logo_2018.svg/1200px-Uber_logo_2018.svg.png",
            ].map((logo, i) => (
              <img key={`dup-${i}`} src={logo} alt="Company" className="h-8 md:h-12 grayscale opacity-30 hover:grayscale-0 hover:opacity-100 transition-all cursor-pointer" referrerPolicy="no-referrer" />
            ))}
          </motion.div>
        </div>
      </div>

      {/* Search Section */}
      <section className="relative py-24 px-6 bg-blue-600 overflow-hidden">
        {/* Decorative background elements */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
          <div className="absolute -top-24 -left-24 w-96 h-96 bg-blue-400/20 rounded-full blur-3xl" />
          <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-indigo-400/20 rounded-full blur-3xl" />
        </div>

        <div className="max-w-7xl mx-auto relative z-10">
          <div className="text-center mb-12">
            <motion.h2 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              className="text-4xl lg:text-5xl font-bold text-white mb-4 tracking-tight"
            >
              Find Your Next Opportunity
            </motion.h2>
            <p className="text-blue-100 text-lg max-w-2xl mx-auto">
              Real-time search across 50+ global platforms. Jobs, scholarships, and remote roles at your fingertips.
            </p>
          </div>

          {/* Glassmorphism Form */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="max-w-4xl mx-auto mb-16"
          >
            <div className="bg-white/10 backdrop-blur-xl border border-white/20 p-2 rounded-3xl shadow-2xl">
              <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-2">
                <div className="flex-1 relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-blue-200" />
                  <input 
                    type="text" 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="What are you looking for? (e.g. Software Engineer, MSc Data Science)"
                    className="w-full bg-white/10 border-none focus:ring-2 focus:ring-white/30 text-white placeholder:text-blue-200 pl-12 pr-4 py-4 rounded-2xl outline-none transition-all"
                  />
                </div>
                <div className="flex gap-2 p-1">
                  {[
                    { id: 'job', label: 'Jobs', icon: Briefcase },
                    { id: 'scholarship', label: 'Scholarships', icon: GraduationCap },
                    { id: 'remote', label: 'Remote', icon: Wifi },
                  ].map((type) => (
                    <button
                      key={type.id}
                      type="button"
                      onClick={() => setSearchType(type.id as any)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                        searchType === type.id 
                          ? 'bg-white text-blue-600 shadow-lg' 
                          : 'text-white hover:bg-white/10'
                      }`}
                    >
                      <type.icon className="w-4 h-4" />
                      {type.label}
                    </button>
                  ))}
                </div>
                <button 
                  type="submit"
                  disabled={isSearching}
                  className="bg-orange-500 hover:bg-orange-600 disabled:bg-orange-400 text-white px-8 py-4 rounded-2xl font-bold transition-all shadow-lg flex items-center justify-center gap-2 min-w-[140px]"
                >
                  {isSearching ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Search Now'}
                </button>
              </form>
            </div>
          </motion.div>

          {/* Results Table */}
          <AnimatePresence mode="wait">
            {hasSearched && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="max-w-6xl mx-auto"
              >
                {isSearching ? (
                  <div className="flex flex-col items-center justify-center py-20 text-white">
                    <Loader2 className="w-12 h-12 animate-spin mb-4 text-blue-200" />
                    <p className="text-xl font-medium">Scouring the web for opportunities...</p>
                  </div>
                ) : results.length > 0 ? (
                  <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl overflow-hidden shadow-2xl">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-bottom border-white/10">
                            <th className="px-6 py-4 text-sm font-bold text-blue-200 uppercase tracking-wider">Opportunity</th>
                            <th className="px-6 py-4 text-sm font-bold text-blue-200 uppercase tracking-wider">Organization</th>
                            <th className="px-6 py-4 text-sm font-bold text-blue-200 uppercase tracking-wider">Location</th>
                            <th className="px-6 py-4 text-sm font-bold text-blue-200 uppercase tracking-wider">Deadline</th>
                            <th className="px-6 py-4 text-sm font-bold text-blue-200 uppercase tracking-wider text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {results.map((result, idx) => (
                            <motion.tr 
                              key={idx}
                              initial={{ opacity: 0, x: -10 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: idx * 0.05 }}
                              className="hover:bg-white/5 transition-colors group"
                            >
                              <td className="px-6 py-5">
                                <div className="flex flex-col">
                                  <span className="text-white font-bold text-lg">{result.title}</span>
                                  <span className="text-blue-200/60 text-xs uppercase font-semibold tracking-widest mt-1">{result.type}</span>
                                </div>
                              </td>
                              <td className="px-6 py-5 text-blue-100 font-medium">{result.organization}</td>
                              <td className="px-6 py-5">
                                <div className="flex items-center gap-1.5 text-blue-200">
                                  <Globe className="w-4 h-4 opacity-50" />
                                  <span>{result.location}</span>
                                </div>
                              </td>
                              <td className="px-6 py-5 text-blue-200/80">{result.deadline || 'N/A'}</td>
                              <td className="px-6 py-5 text-right">
                                <button 
                                  onClick={() => handleApplyClick(result)}
                                  className="inline-flex items-center gap-2 bg-white/10 hover:bg-white text-white hover:text-blue-600 px-4 py-2 rounded-xl text-sm font-bold transition-all border border-white/10"
                                >
                                  Apply <ExternalLink className="w-4 h-4" />
                                </button>
                              </td>
                            </motion.tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-20 bg-white/5 backdrop-blur-md rounded-3xl border border-white/10">
                    <p className="text-xl text-blue-200">No results found. Try a different search term.</p>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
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

      {/* Resume Upload Modal */}
      <AnimatePresence>
        {showResumeModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/90 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl p-8"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-2xl font-bold text-slate-900">Tailor Your Application</h3>
                <button onClick={() => setShowResumeModal(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                  <X className="w-6 h-6 text-slate-400" />
                </button>
              </div>
              <p className="text-slate-600 mb-6">Attach or paste your current resume below. We'll use AI to tailor it perfectly for the <strong>{selectedJob?.title}</strong> role at <strong>{selectedJob?.organization}</strong>.</p>
              
              <div className="mb-4">
                <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-slate-300 rounded-2xl cursor-pointer bg-slate-50 hover:bg-slate-100 transition-all">
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    {isUploading ? (
                      <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
                    ) : (
                      <>
                        <Globe className="w-8 h-8 text-slate-400 mb-2" />
                        <p className="text-sm text-slate-500"><span className="font-bold">Click to upload</span> or drag and drop</p>
                        <p className="text-xs text-slate-400">PDF, DOCX, or TXT (Max 10MB)</p>
                      </>
                    )}
                  </div>
                  <input type="file" className="hidden" accept=".pdf,.docx,.txt" onChange={handleFileUpload} disabled={isUploading} />
                </label>
              </div>

              <textarea 
                value={pastedResume}
                onChange={(e) => setPastedResume(e.target.value)}
                placeholder="Or paste your resume text here..."
                className="w-full h-48 p-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all resize-none mb-6"
              />

              <div className="flex items-center justify-between">
                <div className="text-sm text-slate-500">
                  <span className="font-bold text-blue-600">{freeGenerations}</span> free generations left
                </div>
                <button 
                  onClick={handleGenerateDocs}
                  disabled={isGenerating || !pastedResume.trim()}
                  className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white px-8 py-3 rounded-xl font-bold transition-all flex items-center gap-2"
                >
                  {isGenerating ? <Loader2 className="w-5 h-5 animate-spin" /> : <>Generate Documents <Wand2 className="w-4 h-4" /></>}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Generated Docs Modal */}
      <AnimatePresence>
        {generatedDocs && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-900/95 backdrop-blur-md"
          >
            <motion.div 
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 50, opacity: 0 }}
              className="bg-white w-full max-w-6xl h-[90vh] rounded-3xl overflow-hidden shadow-2xl flex flex-col"
            >
              <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                <div>
                  <h3 className="text-2xl font-bold text-slate-900">Your Tailored Documents</h3>
                  <p className="text-sm text-slate-500">Ready to apply for {selectedJob?.title}</p>
                </div>
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => {
                      setGeneratedDocs(null);
                      handleConnect();
                    }}
                    className="bg-orange-500 hover:bg-orange-600 text-white px-6 py-2 rounded-xl font-bold transition-all shadow-lg"
                  >
                    Save to Profile & Apply
                  </button>
                  <button onClick={() => setGeneratedDocs(null)} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
                    <X className="w-6 h-6 text-slate-400" />
                  </button>
                </div>
              </div>
              
              <div className="flex-1 overflow-y-auto p-8 grid md:grid-cols-2 gap-8 bg-slate-100">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-slate-900 flex items-center gap-2">
                      <Briefcase className="w-5 h-5 text-blue-600" /> Tailored CV
                    </h4>
                    <button className="text-blue-600 text-sm font-bold hover:underline">Copy Markdown</button>
                  </div>
                  <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 prose prose-slate max-w-none h-[60vh] overflow-y-auto">
                    <ReactMarkdown>{generatedDocs.cv}</ReactMarkdown>
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-slate-900 flex items-center gap-2">
                      <X className="w-5 h-5 text-indigo-600" /> Cover Letter
                    </h4>
                    <button className="text-indigo-600 text-sm font-bold hover:underline">Copy Markdown</button>
                  </div>
                  <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 prose prose-slate max-w-none h-[60vh] overflow-y-auto">
                    <ReactMarkdown>{generatedDocs.cl}</ReactMarkdown>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Video Modal */}
      <AnimatePresence>
        {showDemo && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowDemo(false)}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/90 backdrop-blur-sm cursor-pointer"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-5xl aspect-video bg-black rounded-3xl overflow-hidden shadow-2xl cursor-default"
            >
              <button 
                onClick={() => setShowDemo(false)}
                className="absolute top-4 right-4 z-10 p-2 bg-white/10 hover:bg-white/20 text-white rounded-full transition-all backdrop-blur-md"
              >
                <X className="w-6 h-6" />
              </button>
              <video 
                src="/CareerLaunch__AI_Job_Co-Pilot.mp4" 
                controls 
                autoPlay 
                className="w-full h-full object-contain"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
