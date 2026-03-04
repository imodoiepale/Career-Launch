import { useState } from 'react';
import { FileText, Wand2, Loader2, Copy, Download, Check, ArrowRight, FileSignature } from 'lucide-react';
import { generateTailoredCV, generateTailoredCoverLetter } from '../services/geminiService';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';

export function DocumentGenerator() {
  const [resume, setResume] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'cv' | 'cover-letter'>('cv');
  const [generatedContent, setGeneratedContent] = useState<{ cv: string; cl: string }>({ cv: '', cl: '' });
  const [copied, setCopied] = useState(false);
  const [sendingToAutomation, setSendingToAutomation] = useState(false);

  const handleSendToAutomation = async () => {
    if (!generatedContent.cv || !generatedContent.cl) return;
    setSendingToAutomation(true);
    try {
      const response = await fetch('/api/automation/trigger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cv: generatedContent.cv,
          coverLetter: generatedContent.cl,
          jobUrl: jobDescription.substring(0, 100), // In a real app, this would be the actual job URL
          companyName: 'Target Company'
        }),
      });
      const data = await response.json();
      if (data.success) {
        alert('Automation triggered! n8n is generating PDFs and OpenClaw is ready to apply.');
      } else {
        alert('Automation failed: ' + data.error);
      }
    } catch (error) {
      console.error('Automation error:', error);
    } finally {
      setSendingToAutomation(false);
    }
  };

  const handleGenerate = async () => {
    if (!resume || !jobDescription) return;
    setLoading(true);
    try {
      const [cv, cl] = await Promise.all([
        generateTailoredCV(resume, jobDescription),
        generateTailoredCoverLetter(resume, jobDescription)
      ]);
      setGeneratedContent({ cv, cl });
      
      // Save to server for Telegram/OpenClaw integration
      await fetch('/api/docs/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cv, coverLetter: cl }),
      });
    } catch (error) {
      console.error('Generation error:', error);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-slate-900">AI Document Tailoring</h1>
          <p className="text-slate-500">Craft the perfect CV and Cover Letter for any job using our elite AI alignment engine.</p>
        </div>
        {generatedContent.cv && (
          <button 
            onClick={handleSendToAutomation}
            disabled={sendingToAutomation}
            className="bg-orange-600 hover:bg-orange-700 disabled:bg-slate-300 text-white px-6 py-3 rounded-xl font-bold transition-all flex items-center gap-2 shadow-lg shadow-orange-200"
          >
            {sendingToAutomation ? <Loader2 className="w-5 h-5 animate-spin" /> : (
              <>Send to OpenClaw <ArrowRight className="w-4 h-4" /></>
            )}
          </button>
        )}
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Input Section */}
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-slate-900 font-bold">
              <FileText className="w-5 h-5 text-blue-600" /> Your Base Resume
            </div>
            <textarea 
              value={resume}
              onChange={(e) => setResume(e.target.value)}
              placeholder="Paste your current resume text here..."
              className="w-full h-64 p-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all resize-none text-sm"
            />
          </div>

          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-slate-900 font-bold">
              <FileSignature className="w-5 h-5 text-orange-600" /> Job Description
            </div>
            <textarea 
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the target job description here..."
              className="w-full h-64 p-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all resize-none text-sm"
            />
          </div>

          <button 
            onClick={handleGenerate}
            disabled={loading || !resume || !jobDescription}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white py-4 rounded-2xl font-bold transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-200"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" /> Tailoring Documents...
              </>
            ) : (
              <>
                <Wand2 className="w-5 h-5" /> Generate Tailored Documents
              </>
            )}
          </button>
        </div>

        {/* Output Section */}
        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-full min-h-[600px]">
            <div className="flex border-b border-slate-100">
              <button 
                onClick={() => setActiveTab('cv')}
                className={`flex-1 py-4 text-sm font-bold transition-all ${activeTab === 'cv' ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/50' : 'text-slate-500 hover:text-slate-900'}`}
              >
                Tailored CV
              </button>
              <button 
                onClick={() => setActiveTab('cover-letter')}
                className={`flex-1 py-4 text-sm font-bold transition-all ${activeTab === 'cover-letter' ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/50' : 'text-slate-500 hover:text-slate-900'}`}
              >
                Cover Letter
              </button>
            </div>

            <div className="flex-1 p-8 overflow-y-auto relative">
              <AnimatePresence mode="wait">
                {generatedContent[activeTab === 'cv' ? 'cv' : 'cl'] ? (
                  <motion.div 
                    key={activeTab}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="prose prose-slate prose-sm max-w-none"
                  >
                    <div className="absolute top-4 right-4 flex gap-2">
                      <button 
                        onClick={() => copyToClipboard(generatedContent[activeTab === 'cv' ? 'cv' : 'cl'])}
                        className="p-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-all shadow-sm"
                        title="Copy to clipboard"
                      >
                        {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-slate-600" />}
                      </button>
                      <button className="p-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-all shadow-sm" title="Download PDF">
                        <Download className="w-4 h-4 text-slate-600" />
                      </button>
                    </div>
                    <ReactMarkdown>{generatedContent[activeTab === 'cv' ? 'cv' : 'cl']}</ReactMarkdown>
                  </motion.div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-50">
                    <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center">
                      <Wand2 className="w-8 h-8 text-slate-400" />
                    </div>
                    <p className="text-slate-500 font-medium">Your tailored document will appear here after generation.</p>
                  </div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
