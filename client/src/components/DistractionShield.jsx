import { useState, useEffect } from 'react';
import {
  Shield,
  ShieldAlert,
  ShieldCheck,
  Plus,
  Trash2,
  Globe,
  Radio,
  CheckCircle2,
  RefreshCw
} from 'lucide-react';
import { apiService } from '../services/api';
import { soundFX } from '../services/soundEngine';

export function DistractionShield({ isBlockingActive = false }) {
  const [blocklist, setBlocklist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newDomain, setNewDomain] = useState('');
  const [category, setCategory] = useState('Social Media');
  const [statusMsg, setStatusMsg] = useState({ text: '', isError: false });
  const [extensionStatus, setExtensionStatus] = useState({ connectedClients: 0 });
  const [loadError, setLoadError] = useState('');

  const loadData = async () => {
    try {
      const [list, status] = await Promise.all([
        apiService.getBlocklist(),
        apiService.getBlockerStatus()
      ]);
      setBlocklist(list);
      setExtensionStatus(status);
      setLoadError('');
    } catch (error) {
      setLoadError(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.resolve().then(loadData);
    const interval = setInterval(loadData, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleAddDomain = async (e) => {
    e.preventDefault();
    setStatusMsg({ text: '', isError: false });
    if (!newDomain.trim()) return;

    try {
      soundFX.playClick();
      await apiService.addBlocklistDomain(newDomain.trim(), category);
      setNewDomain('');
      setStatusMsg({ text: `Successfully added ${newDomain} to blocklist.`, isError: false });
      loadData();
    } 
    catch (err) {
      setStatusMsg({ text: err.message, isError: true });
    }
  };

  const handleToggle = async (id, currentActive) => {
    soundFX.playClick();
    try {
      await apiService.toggleBlocklistDomain(id, !currentActive);
      loadData();
    } 
    catch (err) {
      setStatusMsg({ text: err.message, isError: true });
    }
  };

  const handleDelete = async (id, domainUrl) => {
    soundFX.playClick();
    try {
      await apiService.deleteBlocklistDomain(id);
      setStatusMsg({ text: `Removed ${domainUrl} from blocklist.`, isError: false });
      loadData();
    } catch (err) {
      setStatusMsg({ text: err.message, isError: true });
    }
  };

  const activeCount = blocklist.filter((b) => b.isActive).length;

  return (
    <div className="max-w-5xl mx-auto py-10 px-4 sm:px-6">
      
      {/* Title & Scope Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 pb-6 border-b border-slate-800">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <Shield className="w-6 h-6 text-[#ff875b]" />
            Distraction Shield
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Manage blocked domains and check your browser extension connection.
          </p>
        </div>

        {loadError && (
          <div className="mb-6 flex items-center justify-between gap-4 rounded-2xl border border-orange-400/30 bg-orange-950/30 px-4 py-3 text-sm text-orange-100" role="alert">
            <span>{loadError}</span>
            <button onClick={loadData} className="shrink-0 font-semibold underline">
              Retry
            </button>
          </div>
        )}

        <button
          onClick={loadData}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-700 bg-[#24162d] text-slate-300 hover:text-white text-xs font-semibold cursor-pointer transition-all"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh Rules
        </button>
      </div>

      {/* Status Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
        
        {/* Metric 1: Enforcement State */}
        <div className="silver-card p-5 rounded-2xl flex items-center gap-4">
          <div className={`p-3 rounded-xl border ${
            isBlockingActive
              ? 'bg-[#291833] border-[#ff6b35] text-[#ff875b]'
              : 'bg-[#2d1c37] border-slate-700 text-slate-400'
          }`}>
            {isBlockingActive ? <ShieldCheck className="w-6 h-6 animate-pulse" /> : <ShieldAlert className="w-6 h-6" />}
          </div>
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Enforcement State</p>
            <p className="text-base font-bold text-white mt-0.5">
              {isBlockingActive ? (
                <span className="text-[#ff875b]">Active (Focusing)</span>
              ) : (
                <span className="text-slate-400">Standby (Timer idle)</span>
              )}
            </p>
          </div>
        </div>

        {/* Metric 2: Active Rules */}
        <div className="silver-card p-5 rounded-2xl flex items-center gap-4">
          <div className="p-3 rounded-xl bg-[#32183c]/60 border border-[#c58ad9]/50 text-[#f1c8f6]">
            <Globe className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Configured Rules</p>
            <p className="text-base font-bold text-white mt-0.5">
              {activeCount} of {blocklist.length} Domains Active
            </p>
          </div>
        </div>

        {/* Metric 3: Extension WebSocket Sync */}
        <div className="silver-card p-5 rounded-2xl flex items-center gap-4">
          <div className={`p-3 rounded-xl border ${
            extensionStatus.connectedClients > 0
              ? 'bg-[#291833] border-[#ff6b35] text-[#ff875b]'
              : 'bg-[#1a1215] border-rose-800/50 text-rose-400'
          }`}>
            <Radio className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Chrome Extension</p>
            <p className="text-base font-bold text-white mt-0.5">
              {extensionStatus.connectedClients > 0 ? (
                <span className="text-[#ff875b]">Paired ({extensionStatus.connectedClients} Client)</span>
              ) : (
                <span className="text-amber-400">Awaiting Extension</span>
              )}
            </p>
          </div>
        </div>

      </div>

      {/* Add Domain Form */}
      <div className="silver-card p-6 rounded-2xl mb-8">
        <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider mb-4 flex items-center gap-2">
          <Plus className="w-4 h-4 text-[#c58ad9]" />
          Add Domain to Distraction Blocklist
        </h3>

        <form onSubmit={handleAddDomain} className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <input
              type="text"
              placeholder="e.g. reddit.com or twitter.com"
              value={newDomain}
              onChange={(e) => setNewDomain(e.target.value)}
              className="w-full py-2.5 px-4 bg-[#1a1021] border border-slate-700/80 rounded-xl text-white text-xs outline-none focus:border-[#ff875b] transition-all"
            />
          </div>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="py-2.5 px-4 bg-[#1a1021] border border-slate-700/80 rounded-xl text-slate-200 text-xs outline-none focus:border-[#ff875b] transition-all cursor-pointer"
          >
            <option value="Social Media">Social Media</option>
            <option value="Streaming">Streaming / Video</option>
            <option value="Gaming">Gaming</option>
            <option value="News">News / Feeds</option>
            <option value="Other">Other Distraction</option>
          </select>

          <button
            type="submit"
            className="py-2.5 px-6 rounded-xl bronze-gradient-btn text-white text-xs font-bold uppercase tracking-wider cursor-pointer shadow-md"
          >
            Add Domain
          </button>
        </form>

        {statusMsg.text && (
          <p className={`mt-3 text-xs font-medium ${statusMsg.isError ? 'text-rose-400' : 'text-[#ff875b]'}`}>
            {statusMsg.text}
          </p>
        )}
      </div>

      {/* Domain Rules List */}
      <div className="silver-card rounded-2xl overflow-hidden shadow-xl">
        <div className="p-4 bg-[#24162d] border-b border-slate-800 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
            Active Block Rules ({blocklist.length} Total)
          </span>
          <span className="text-[11px] font-mono text-slate-500">
            Redirects to 'blocked.html' during focus
          </span>
        </div>

        {loading ? (
          <div className="text-center py-12 text-slate-500 font-mono text-xs">Loading Blocklist...</div>
        ) : loadError ? (
          <div className="text-center py-12 text-slate-400 text-xs">Blocklist data is unavailable.</div>
        ) : blocklist.length === 0 ? (
          <div className="text-center py-12 text-slate-500 text-xs">
            No domains in blocklist. Add domains above to enforce distraction-free sessions.
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {blocklist.map((entry) => (
              <div
                key={entry.id}
                className="p-4 flex items-center justify-between hover:bg-slate-800/30 transition-all"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#2d1c37] border border-slate-700 flex items-center justify-center">
                    <Globe className="w-4 h-4 text-[#f1c8f6]" />
                  </div>
                  <div>
                    <span className="font-semibold text-sm text-slate-100">{entry.domainUrl}</span>
                    <span className="ml-2.5 text-[10px] font-mono uppercase bg-[#2d1c37] text-[#ff875b] border border-[#ff6b35]/40 px-2 py-0.5 rounded-md">
                      {entry.category}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => handleToggle(entry.id, entry.isActive)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                      entry.isActive
                        ? 'bg-[#291833] text-[#ff875b] border border-[#ff6b35]/50'
                        : 'bg-slate-800/60 text-slate-500 border border-slate-700'
                    }`}
                  >
                    {entry.isActive ? 'Active' : 'Disabled'}
                  </button>

                  <button
                    onClick={() => handleDelete(entry.id, entry.domainUrl)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-950/40 transition-all cursor-pointer"
                    title="Remove domain"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
