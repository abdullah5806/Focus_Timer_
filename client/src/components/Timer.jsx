import { useCallback, useEffect, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  ShieldCheck,
  ShieldAlert,
  Zap,
  Award,
  AlertTriangle,
  X
} from 'lucide-react';
import { apiService } from '../services/api';
import { soundFX } from '../services/soundEngine';

export function Timer({ onSessionComplete, onNavigateToShield }) {
  const [mins, setMins] = useState(25);
  const [seconds, setSeconds] = useState(0);
  const [initialDuration, setInitialDuration] = useState(25);
  const [isActive, setIsActive] = useState(false);
  const [sessionType, setSessionType] = useState('focus');
  const [blockerError, setBlockerError] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);
  // Modals
  const [showAbortModal, setShowAbortModal] = useState(false);
  const [abortError, setAbortError] = useState('');
  const [completionReward, setCompletionReward] = useState(null);

  // Sync blocker state with backend WebSocket
  const syncBlocking = useCallback(async (enable) => {
    try {
      const res = await apiService.toggleBlocking(enable);
      setBlockerError('');
      return res;
    } catch (error) {
      setBlockerError(error.message || 'Could not synchronize website blocking.');
      return null;
    }
  }, []);

  // Handle successful session finish
  const handleFinish = useCallback(async () => {
    setIsActive(false);
    await syncBlocking(false);

    if (sessionType === 'focus') {
      try {
        const result = await apiService.completeSession(initialDuration, 'focus');
        soundFX.playVictory();
        setCompletionReward({ coins: result.coinsEarned, duration: initialDuration });
        await onSessionComplete();
      } catch (error) {
        setBlockerError(`Session finished, but could not save it: ${error.message}`);
      }
    } else {
      soundFX.playStartChime();
    }
  }, [initialDuration, onSessionComplete, sessionType, syncBlocking]);

  // Toggle Timer Play/Pause
  const toggleTimer = async () => {
    const nextState = !isActive;

    if (isSyncing) return;
    setIsSyncing(true);
    try {
      if (sessionType === 'focus') {
        const synced = await syncBlocking(nextState);
        if (nextState && !synced) return;
      }

      if (nextState) {
        soundFX.playStartChime();
      } else {
        soundFX.playClick();
      }

      setIsActive(nextState);
    } finally {
      setIsSyncing(false);
    }
  };

  // Reset or Prompt Abort if active focus
  const handleResetClick = () => {
    if (isSyncing) return;
    soundFX.playClick();
    if (isActive && sessionType === 'focus') {
      setAbortError('');
      setShowAbortModal(true);
    } else {
      doReset();
    }
  };

  const doReset = async () => {
    setIsActive(false);
    await syncBlocking(false);
    setMins(initialDuration);
    setSeconds(0);
    setShowAbortModal(false);
  };

  const confirmAbort = async () => {
    const elapsedMins = Math.floor((totalSeconds - remainingSeconds) / 60);
    try {
      await apiService.abortSession(elapsedMins, 'Aborted early by user');
      await doReset();
      await onSessionComplete();
    } catch (error) {
      setAbortError(`Could not save the aborted session: ${error.message}`);
    }
  };

  // Switch session preset mode
  const switchMode = (mode, duration) => {
    if (isActive || isSyncing) return;
    soundFX.playClick();
    setSessionType(mode);
    setInitialDuration(duration);
    setMins(duration);
    setSeconds(0);
  };

  useEffect(() => {
    let interval = null;
    if (isActive) {
      interval = setInterval(() => {
        if (seconds > 0) {
          setSeconds((s) => s - 1);
        } else if (mins > 0) {
          setMins((m) => m - 1);
          setSeconds(59);
        } else {
          clearInterval(interval);
          handleFinish();
        }
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [handleFinish, isActive, mins, seconds]);

  const formatTime = (time) => (time < 10 ? `0${time}` : time);

  // SVG Circular progress calculation
  const totalSeconds = initialDuration * 60;
  const remainingSeconds = mins * 60 + seconds;
  const progressPercent = totalSeconds > 0 ? (totalSeconds - remainingSeconds) / totalSeconds : 0;
  const radius = 120;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - progressPercent * circumference;

  return (
    <div className="flex flex-col items-center justify-center py-10 px-4 relative">
      
      {/* Abort Session Warning Modal (UC-01 compliance) */}
      {showAbortModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-[#2d1c37] border border-amber-600/40 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl text-center relative animate-in fade-in zoom-in-95">
            <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-amber-950/80 border border-amber-500/50 flex items-center justify-center">
              <AlertTriangle className="w-7 h-7 text-amber-400" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Abort Active Session?</h3>
            <p className="text-sm text-slate-300 leading-relaxed mb-6">
              Early termination cancels domain blocking, records an <span className="text-rose-400 font-semibold">incomplete session</span> in your study log, and awards <span className="text-amber-400 font-semibold">0 virtual coins</span>.
            </p>
            {abortError && <p className="mb-4 text-xs text-rose-300" role="alert">{abortError}</p>}
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  setAbortError('');
                  setShowAbortModal(false);
                }}
                className="flex-1 py-3 px-4 rounded-xl border border-slate-700 bg-slate-800/80 text-slate-200 text-xs font-semibold hover:bg-slate-700 transition-all cursor-pointer"
              >
                Keep Focusing
              </button>
              <button
                onClick={confirmAbort}
                className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-rose-700 to-amber-700 hover:from-rose-600 hover:to-amber-600 text-white text-xs font-bold transition-all shadow-lg cursor-pointer"
              >
                Abort (0 Coins)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Session Completed Celebratory Modal */}
      {completionReward && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-[#281a32] border border-[#ff6b35]/50 rounded-3xl p-8 max-w-md w-full shadow-2xl text-center relative animate-in fade-in zoom-in-95">
            <button
              onClick={() => setCompletionReward(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-tr from-[#c58ad9] via-[#d7a6e8] to-[#ff6b35] p-[2px] shadow-xl shadow-[#c58ad9]/30 flex items-center justify-center">
              <div className="w-full h-full bg-[#211329] rounded-[14px] flex items-center justify-center">
                <Award className="w-8 h-8 text-[#f1c8f6]" />
              </div>
            </div>
            <h3 className="text-2xl font-black text-white mb-1">Focus Block Complete!</h3>
            <p className="text-xs text-[#ff875b] font-mono uppercase tracking-widest mb-4">
              {completionReward.duration} Minutes of Pure Flow
            </p>
            <div className="my-6 p-4 rounded-2xl bg-[#32203d] border border-slate-700/60 flex items-center justify-center gap-3">
              <div className="text-3xl font-mono font-black text-[#f1c8f6]">
                +{completionReward.coins}
              </div>
              <div className="text-left">
                <div className="text-xs font-bold text-white uppercase tracking-wider">Focus Coins Awarded</div>
                <div className="text-[11px] text-slate-400">Ready to spend in Virtual Shop</div>
              </div>
            </div>
            <button
              onClick={() => setCompletionReward(null)}
              className="w-full py-3.5 px-6 rounded-xl bronze-gradient-btn text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              Claim Rewards & Continue
            </button>
          </div>
        </div>
      )}

      {/* Main Dial Container */}
      <div className="w-full max-w-lg silver-card rounded-3xl p-6 sm:p-8 flex flex-col items-center text-center relative overflow-hidden">
        
        {/* Metallic Corner Rivets */}
        <div className="absolute top-3 left-4 w-2 h-2 rounded-full bg-slate-400/80 border border-slate-600 shadow-inner pointer-events-none" />
        <div className="absolute top-3 right-4 w-2 h-2 rounded-full bg-slate-400/80 border border-slate-600 shadow-inner pointer-events-none" />
        <div className="absolute bottom-3 left-4 w-2 h-2 rounded-full bg-slate-400/80 border border-slate-600 shadow-inner pointer-events-none" />
        <div className="absolute bottom-3 right-4 w-2 h-2 rounded-full bg-slate-400/80 border border-slate-600 shadow-inner pointer-events-none" />

        {/* Ambient Radial Highlights */}
        <div className="absolute -top-24 -left-24 w-52 h-52 bg-[#c58ad9]/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-52 h-52 bg-[#ff6b35]/15 rounded-full blur-3xl pointer-events-none" />

        {/* Mode Selector Tabs */}
        <div className="flex gap-1.5 p-1.5 bg-[#1a1021] rounded-2xl border border-slate-800 mb-6 w-full z-10 shadow-inner">
          <button
          disabled={isActive || isSyncing}
            onClick={() => switchMode('focus', 25)}
          className={`flex-1 py-2 rounded-xl text-xs font-mono font-bold tracking-wider uppercase transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
              sessionType === 'focus' && initialDuration === 25
                ? 'bg-gradient-to-r from-[#c58ad9] to-[#704080] text-white shadow-md shadow-[#c58ad9]/30 border border-white/20'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Deep Work (25m)
          </button>
          <button
            disabled={isActive || isSyncing}
            onClick={() => switchMode('shortBreak', 5)}
            className={`flex-1 py-2 rounded-xl text-xs font-mono font-bold tracking-wider uppercase transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
              sessionType === 'shortBreak'
                ? 'bg-gradient-to-r from-[#ff6b35] to-[#a34121] text-white shadow-md shadow-[#ff6b35]/30 border border-white/20'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Break (5m)
          </button>
          <button
            disabled={isActive || isSyncing}
            onClick={() => switchMode('longBreak', 15)}
            className={`flex-1 py-2 rounded-xl text-xs font-mono font-bold tracking-wider uppercase transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
              sessionType === 'longBreak'
                ? 'bg-gradient-to-r from-[#ff6b35] to-[#a34121] text-white shadow-md shadow-[#ff6b35]/30 border border-white/20'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Long (15m)
          </button>
        </div>

        {/* Quick Sprint Presets for Developers */}
        <div className="flex items-center gap-2 mb-6 text-[11px] font-mono text-slate-400 z-10">
          <span>Sprint Presets:</span>
          {[25, 45, 50].map((minsPreset) => (
            <button
              key={minsPreset}
              disabled={isActive || isSyncing}
              onClick={() => switchMode('focus', minsPreset)}
              className={`px-2.5 py-0.5 rounded-md border text-[10px] font-bold cursor-pointer transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                initialDuration === minsPreset && sessionType === 'focus'
                  ? 'border-[#c58ad9] text-[#f1c8f6] bg-[#c58ad9]/20'
                  : 'border-slate-800 text-slate-500 hover:border-slate-700 hover:text-slate-300'
              }`}
            >
              {minsPreset}m
            </button>
          ))}
        </div>

        {/* Dial Display with SVG Circular Arc */}
        <div className="relative w-72 h-72 flex items-center justify-center my-2">
          {/* SVG Progress Ring */}
          <svg className="w-full h-full transform -rotate-90">
            {/* Background Track */}
            <circle
              cx="144"
              cy="144"
              r={radius}
              stroke="#141c2c"
              strokeWidth="10"
              fill="transparent"
            />
            {/* Metallic Specular Border */}
            <circle
              cx="144"
              cy="144"
              r={radius + 8}
              stroke="rgba(226, 232, 240, 0.08)"
              strokeWidth="2"
              fill="transparent"
            />
            {/* Progress Arc */}
            <circle
              cx="144"
              cy="144"
              r={radius}
              stroke="url(#dialGradient)"
              strokeWidth="10"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              fill="transparent"
              className="transition-all duration-1000 ease-linear"
            />
            {/* Orchid-to-orange progress accent */}
            <defs>
              <linearGradient id="dialGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#d7a6e8" />
                <stop offset="50%" stopColor="#c58ad9" />
                <stop offset="100%" stopColor="#ff875b" />
              </linearGradient>
            </defs>
          </svg>

          {/* Central Time Core */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div className="flex items-center gap-1.5 mb-1">
              <Zap className={`w-4 h-4 ${isActive ? 'text-[#ff875b] animate-bounce' : 'text-[#c58ad9]'}`} />
              <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
                {sessionType === 'focus' ? 'Deep Work Block' : 'Rest Cycle'}
              </span>
            </div>

            <div className="text-5xl sm:text-6xl font-mono font-black tracking-tight text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.6)]">
              {formatTime(mins)}:{formatTime(seconds)}
            </div>

            <span className="text-[11px] font-mono uppercase text-[#f1c8f6] mt-2 tracking-widest">
              {isActive ? '● Flow In Progress' : 'Ready to Start'}
            </span>
          </div>
        </div>

        {/* Website Blocker Status HUD */}
        <div className="flex items-center justify-center gap-2 mt-6 mb-6 text-xs font-medium z-10">
          {isActive && sessionType === 'focus' ? (
            <button
              onClick={onNavigateToShield}
              className="flex items-center gap-2 text-[#ff875b] bg-[#291833] border border-[#ff6b35]/50 px-4 py-1.5 rounded-full shadow-lg shadow-[#ff6b35]/20 cursor-pointer hover:bg-[#382144] transition-all"
            >
              <ShieldCheck className="w-4 h-4 text-[#ff875b]" />
              <span>Web Shield Active • Intercepting Distractions</span>
            </button>
          ) : (
            <button
              onClick={onNavigateToShield}
              className="flex items-center gap-2 text-slate-400 bg-[#24162d] px-4 py-1.5 rounded-full border border-slate-800 hover:border-slate-700 cursor-pointer transition-all"
            >
              <ShieldAlert className="w-4 h-4 text-[#c58ad9]" />
              <span>Distraction Shield Standby • Configure Rules</span>
            </button>
          )}
        </div>

        {blockerError && (
          <p role="alert" className="mb-4 text-xs text-rose-300">
            {blockerError}
          </p>
        )}

        {/* Action Controls */}
        <div className="flex items-center gap-3 w-full z-10">
          <button
            onClick={toggleTimer}
            disabled={isSyncing}
            className={`flex-1 flex items-center justify-center gap-2 py-4 rounded-2xl text-xs sm:text-sm font-bold tracking-wider uppercase transition-all shadow-xl cursor-pointer ${
              isActive
                ? 'bg-gradient-to-r from-amber-700 to-amber-600 hover:from-amber-600 hover:to-amber-500 text-white shadow-amber-900/40 border border-white/20'
                : 'bronze-gradient-btn text-white'
            }`}
          >
            {isActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {isSyncing ? 'Syncing…' : isActive ? 'Pause Session' : 'Start Focus Session'}
          </button>

          <button
            onClick={handleResetClick}
            className="p-4 bg-[#24162d] border border-slate-700/60 hover:border-amber-600/50 text-slate-400 hover:text-white rounded-2xl transition-all shadow-md cursor-pointer"
            title="Reset or Abort Session"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

      </div>
    </div>
  );
}
