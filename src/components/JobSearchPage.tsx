import { useState } from 'react';
import { Search, Globe, ExternalLink, Loader2, Briefcase, MapPin, Building2, Link as LinkIcon, Wand2, ArrowRight, X, FileText } from 'lucide-react';
import { searchJobs } from '../services/geminiService';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import { GoogleGenAI } from "@google/genai";

export function JobSearchPage() {
  const [query, setQuery] = useState('');
  const [jobLink, setJobLink] = useState('');
  const [loading, setLoading] = useState(false);
  const [processingLink, setProcessingLink] = useState(false);
  const [results, setResults] = useState<{ text: string | undefined; sources: any[] } | null>(null);
  const [activeMode, setActiveMode] = useState<'search' | 'link'>('search');
  
  // CV Tailoring State
  const [showTailorModal, setShowTailorModal] = useState(false);
  const [pastedResume, setPastedResume] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedDocs, setGeneratedDocs] = useState<{ cv: string; cl: string } | null>(null);
  const [scrapedJD, setScrapedJD] = useState('');

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query) return;
    setLoading(true);
    try {
      const data = await searchJobs(query, 25);
      setResults(data);
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleProcessLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobLink) return;
    setProcessingLink(true);
    try {
      const response = await fetch('/api/jobs/process-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: jobLink }),
      });
      const data = await response.json();
      if (data.success) {
        setScrapedJD(data.jobDescription);
        setResults({ text: `### Scraped Job Description\n\n${data.jobDescription}`, sources: [{ web: { uri: jobLink, title: 'Original Link' } }] });
      }
    } catch (error) {
      console.error('Link processing error:', error);
    } finally {
      setProcessingLink(false);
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

  const handleGenerateDocs = async () => {
    if (!pastedResume.trim() || !scrapedJD) return;
    
    setIsGenerating(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || (window as any).API_KEY || '' });
      
      const cvPrompt = `Tailor this resume for the following job description. 
      IMPORTANT: Make the CV comprehensive, detailed, and long (at least 2 pages worth of content). 
      Expand on achievements, quantify results, and use professional storytelling.
      Return ONLY the markdown resume.
      
      RESUME:
      ${pastedResume}
      
      JD:
      ${scrapedJD}`;
      
      const clPrompt = `Write a compelling, detailed cover letter for this job based on my resume. 
      Focus on solving the company's specific problems.
      Return ONLY the markdown cover letter.
      
      RESUME:
      ${pastedResume}
      
      JD:
      ${scrapedJD}`;

      const [cvRes, clRes] = await Promise.all([
        ai.models.generateContent({ model: "gemini-3-flash-preview", contents: cvPrompt }),
        ai.models.generateContent({ model: "gemini-3-flash-preview", contents: clPrompt })
      ]);

      setGeneratedDocs({
        cv: cvRes.text || '',
        cl: clRes.text || ''
      });
      setShowTailorModal(false);
    } catch (error) {
      console.error('Generation error:', error);
      alert('Failed to generate documents. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-slate-900">AI Job Hunter</h1>
          <p className="text-slate-500">Find jobs or process a specific link to start your automated application.</p>
        </div>
        <div className="flex bg-white p-1 rounded-xl border border-slate-200 shadow-sm">
          <button 
            onClick={() => setActiveMode('search')}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeMode === 'search' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
          >
            Search
          </button>
          <button 
            onClick={() => setActiveMode('link')}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeMode === 'link' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
          >
            Apply via Link
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {activeMode === 'search' ? (
          <motion.form 
            key="search"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            onSubmit={handleSearch} 
            className="relative group"
          >
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-6 h-6 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
            <input 
              type="text" 
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. Remote Senior Software Engineer in Kenya"
              className="w-full pl-12 pr-32 py-4 bg-white border border-slate-200 rounded-2xl shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-lg"
            />
            <button 
              type="submit"
              disabled={loading}
              className="absolute right-2 top-2 bottom-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white px-6 rounded-xl font-bold transition-all flex items-center gap-2"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Search'}
            </button>
          </motion.form>
        ) : (
          <motion.form 
            key="link"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            onSubmit={handleProcessLink} 
            className="relative group"
          >
            <LinkIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-6 h-6 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
            <input 
              type="url" 
              value={jobLink}
              onChange={(e) => setJobLink(e.target.value)}
              placeholder="Paste job application URL here..."
              className="w-full pl-12 pr-40 py-4 bg-white border border-slate-200 rounded-2xl shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-lg"
            />
            <button 
              type="submit"
              disabled={processingLink}
              className="absolute right-2 top-2 bottom-2 bg-orange-500 hover:bg-orange-600 disabled:bg-slate-300 text-white px-6 rounded-xl font-bold transition-all flex items-center gap-2"
            >
              {processingLink ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                <>Process & Apply <ArrowRight className="w-4 h-4" /></>
              )}
            </button>
          </motion.form>
        )}
      </AnimatePresence>

      {loading && (
        <div className="flex flex-col items-center justify-center py-20 space-y-4">
          <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
          <p className="text-slate-500 font-medium animate-pulse">Scanning the web for opportunities...</p>
        </div>
      )}

      {results && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-8"
        >
          <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm prose prose-slate max-w-none">
            <div className="flex justify-between items-start mb-6 not-prose">
              <h2 className="text-xl font-bold text-slate-900">Analysis Results</h2>
              {activeMode === 'link' && (
                <button 
                  onClick={() => setShowTailorModal(true)}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-blue-700 transition-all"
                >
                  <Wand2 className="w-4 h-4" /> Tailor CV for this Job
                </button>
              )}
            </div>
            <ReactMarkdown>{results.text || ''}</ReactMarkdown>
          </div>

          {results.sources.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <Globe className="w-5 h-5 text-blue-600" /> Sources & Links
              </h2>
              <div className="grid md:grid-cols-2 gap-4">
                {results.sources.map((source: any, i: number) => (
                  <a 
                    key={i}
                    href={source.web?.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between p-4 bg-white border border-slate-200 rounded-xl hover:border-blue-500 hover:shadow-md transition-all group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="bg-blue-50 p-2 rounded-lg group-hover:bg-blue-100 transition-colors">
                        <Building2 className="w-5 h-5 text-blue-600" />
                      </div>
                      <span className="font-medium text-slate-900 truncate">{source.web?.title || 'Job Listing'}</span>
                    </div>
                    <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-blue-600 shrink-0" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      )}
      {/* Tailor Modal */}
      <AnimatePresence>
        {showTailorModal && (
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
                <button onClick={() => setShowTailorModal(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                  <X className="w-6 h-6 text-slate-400" />
                </button>
              </div>
              <p className="text-slate-600 mb-6">Attach or paste your current resume below. We'll use AI to tailor it perfectly for the job.</p>
              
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

              <div className="flex items-center justify-end">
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
                  <p className="text-sm text-slate-500">Ready to apply</p>
                </div>
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => setGeneratedDocs(null)}
                    className="bg-orange-500 hover:bg-orange-600 text-white px-6 py-2 rounded-xl font-bold transition-all shadow-lg"
                  >
                    Save & Apply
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
                      <FileText className="w-5 h-5 text-blue-600" /> Tailored CV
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
                      <Briefcase className="w-5 h-5 text-indigo-600" /> Cover Letter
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
    </div>
  );
}
