import { useState } from 'react';
import {
  Timer,
  Layout,
  Shield,
  ShoppingBag,
  BarChart2,
  Coins,
  Flame,
  Volume2,
  VolumeX,
  Play,
  Square,
  LogIn,
  LogOut
} from 'lucide-react';
import { ambientSound, soundFX } from '../services/soundEngine';

export function Navbar({
  activeTab,
  setActiveTab,
  userCoins = 0,
  userStreak = 0,
  isBlocking = false,
  account = null,
  onSignIn,
  onSignOut
}) {
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioTrack, setAudioTrack] = useState('rain');
  const [volume, setVolume] = useState(0.4);
  const [showAudioMenu, setShowAudioMenu] = useState(false);

  const navItems = [
    { id: 'timer', label: 'Timer', icon: Timer },
    { id: 'dorm', label: 'Workspace', icon: Layout },
    { id: 'shield', label: 'Shield', icon: Shield },
    { id: 'shop', label: 'Shop', icon: ShoppingBag },
    { id: 'analytics', label: 'Analytics', icon: BarChart2 }
  ];

  const handleToggleAudio = () => {
    if (isPlayingAudio) {
      ambientSound.stop();
      setIsPlayingAudio(false);
    } else {
      ambientSound.play(audioTrack);
      setIsPlayingAudio(true);
      soundFX.playClick();
    }
  };

  const handleTrackSelect = (track) => {
    setAudioTrack(track);
    if (isPlayingAudio) {
      ambientSound.play(track);
    }
    soundFX.playClick();
  };

  const handleVolumeChange = (e) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    ambientSound.setVolume(val);
  };

  return (
    <header className="border-b border-slate-700/40 bg-[#1c1124]/95 backdrop-blur-xl sticky top-0 z-50 shadow-lg shadow-black/40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        
        {/* FocusTimer brand */}
        <div className="flex items-center gap-3">
          <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-[#c58ad9] via-[#704080] to-[#ff6b35] p-[2px] shadow-lg shadow-[#c58ad9]/20 flex items-center justify-center">
            <div className="w-full h-full bg-[#24162d] rounded-[10px] flex items-center justify-center">
              <span className="font-mono font-black text-transparent bg-clip-text bg-gradient-to-br from-[#f1c8f6] via-[#f1f5f9] to-[#ff875b] text-lg">
                FT
              </span>
            </div>
            {/* Rivet accent */}
            <div className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-slate-300 border border-slate-600 shadow-sm" />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-base tracking-wider text-slate-100">
                FOCUS<span className="text-[#f1c8f6]">TIMER</span>
              </span>
              <span className="text-[9px] font-semibold bg-[#2d1c37] text-[#ff875b] border border-[#ff6b35]/50 px-2 py-0.5 rounded-full shadow-sm">
                FOCUS STUDIO
              </span>
            </div>
            <p className="text-[10px] text-slate-400 font-medium hidden sm:block">
              A calmer way to do deep work
            </p>
          </div>
        </div>

        {/* Center Navigation Bar */}
        <nav className="hidden lg:flex items-center gap-1 bg-[#261930]/90 p-1.5 rounded-2xl border border-slate-700/50 shadow-inner" aria-label="Primary navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  soundFX.playClick();
                  setActiveTab(item.id);
                }}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold tracking-wide transition-all duration-200 cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-[#c58ad9] via-[#704080] to-[#ff6b35] text-white shadow-md shadow-[#c58ad9]/25 border border-white/20'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
                {item.id === 'shield' && (
                  <span className={`h-1.5 w-1.5 rounded-full ${isBlocking ? 'bg-[#ff875b]' : 'bg-slate-600'}`} />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right HUD: Ambient Audio Player + Currency + Streak */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div
            className={`hidden xl:flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-medium ${
              isBlocking
                ? 'border-[#ff6b35]/40 bg-[#ff6b35]/10 text-[#ff875b]'
                : 'border-slate-700/60 bg-[#2d1c37] text-slate-400'
            }`}
            aria-label={isBlocking ? 'Website blocking is active' : 'Website blocking is on standby'}
          >
            <Shield className="h-3.5 w-3.5" />
            {isBlocking ? 'Shield on' : 'Shield idle'}
          </div>
          
          {/* Ambient Soundscape Controller */}
          <div className="relative">
            <button
              onClick={() => setShowAudioMenu(!showAudioMenu)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-mono transition-all cursor-pointer ${
                isPlayingAudio
                  ? 'bg-[#291833] border-[#ff875b] text-[#ff875b] shadow-sm shadow-[#ff6b35]/30'
                  : 'bg-[#2d1c37] border-slate-700/50 text-slate-400 hover:text-slate-200'
              }`}
              title="Toggle Ambient Focus Soundscapes"
            >
              {isPlayingAudio ? (
                <Volume2 className="w-3.5 h-3.5 animate-pulse text-[#ff875b]" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-slate-500" />
              )}
              <span className="hidden lg:inline text-[11px] capitalize">{audioTrack}</span>
            </button>

            {/* Audio Dropdown Menu */}
            {showAudioMenu && (
              <div className="absolute right-0 mt-2 w-56 bg-[#24162d] border border-slate-700 rounded-2xl p-3 shadow-2xl shadow-black z-50 text-xs">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800">
                  <span className="font-bold text-slate-200 text-[11px] uppercase tracking-wider">
                    Soundscapes
                  </span>
                  <button
                    onClick={handleToggleAudio}
                    className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                      isPlayingAudio ? 'bg-rose-950/80 text-rose-300' : 'bg-[#ff6b35]/30 text-[#ff875b]'
                    }`}
                  >
                    {isPlayingAudio ? <Square className="w-2.5 h-2.5" /> : <Play className="w-2.5 h-2.5" />}
                    {isPlayingAudio ? 'Stop' : 'Start'}
                  </button>
                </div>

                <div className="space-y-1 mb-3">
                  {[
                    { id: 'rain', label: 'Rain on a Window' },
                    { id: 'keyboard', label: 'Mechanical Keyboard' },
                    { id: 'clock', label: 'Soft Clock' },
                    { id: 'binaural', label: 'Alpha Deep Focus' }
                  ].map((track) => (
                    <button
                      key={track.id}
                      onClick={() => handleTrackSelect(track.id)}
                      className={`w-full text-left px-2 py-1.5 rounded-lg text-xs flex items-center justify-between cursor-pointer ${
                        audioTrack === track.id
                          ? 'bg-[#ff6b35]/20 text-[#ff875b] font-semibold'
                          : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                      }`}
                    >
                      {track.label}
                      {audioTrack === track.id && <span className="w-1.5 h-1.5 rounded-full bg-[#ff875b]" />}
                    </button>
                  ))}
                </div>

                <div className="pt-2 border-t border-slate-800">
                  <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                    <span>Volume</span>
                    <span>{Math.round(volume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={volume}
                    onChange={handleVolumeChange}
                    className="w-full accent-[#c58ad9] cursor-pointer h-1.5 bg-slate-800 rounded"
                  />
                </div>
              </div>
            )}
          </div>

          {/* User Rewards Currency HUD */}
          <div className="flex items-center gap-1.5 bg-[#32183c]/70 border border-[#c58ad9]/40 px-3 py-1.5 rounded-xl shadow-inner">
            <Coins className="w-4 h-4 text-[#f1c8f6]" />
            <span className="text-xs font-mono font-bold text-[#f1c8f6]">{userCoins}</span>
          </div>

          {/* User Streak HUD */}
          <div className="flex items-center gap-1.5 bg-[#291833]/70 border border-[#ff6b35]/40 px-3 py-1.5 rounded-xl shadow-inner" title="Focus streak">
            <Flame className="w-4 h-4 text-[#ff875b]" />
            <span className="text-xs font-mono font-bold text-[#ff875b]">{userStreak}d</span>
          </div>

          {account ? (
            <div className="flex items-center gap-2">
              <span className="hidden max-w-28 truncate text-xs font-semibold text-slate-300 xl:block" title={account.name}>
                {account.name}
              </span>
              <button
                aria-label="Sign out"
                className="flex items-center gap-1.5 rounded-xl border border-slate-700/60 bg-[#2d1c37] px-2.5 py-2 text-xs font-semibold text-slate-300 hover:border-[#ff875b]/50 hover:text-white sm:px-3"
                onClick={onSignOut}
                title="Sign out"
                type="button"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </div>
          ) : (
            <button
              className="bronze-gradient-btn flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-bold text-white sm:px-3"
              onClick={onSignIn}
              type="button"
            >
              <LogIn className="h-4 w-4" />
              <span>Sign in</span>
            </button>
          )}

        </div>

      </div>

      {/* Mobile Navigation bar */}
      <nav className="lg:hidden flex items-center justify-around py-2 border-t border-slate-800/80 bg-[#1e1326]" aria-label="Primary navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => {
                soundFX.playClick();
                setActiveTab(item.id);
              }}
              className={`p-2 rounded-lg flex flex-col items-center gap-1 text-[10px] ${
                isActive ? 'text-[#f1c8f6] font-bold' : 'text-slate-500'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
}
