import { useCallback, useEffect, useState } from 'react';
import {
  BarChart2,
  Award,
  Clock,
  Flame,
  CheckCircle,
  XCircle,
  Coins,
  TrendingUp,
  RefreshCw
} from 'lucide-react';
import { apiService } from '../services/api';

export function Analytics({ totalFocusMins: propFocusMins = 0, streak: propStreak = 0 }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await apiService.getAnalytics();
      setData(result);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(loadAnalytics);
  }, [loadAnalytics]);

  const totalMins = data?.totalFocusMins ?? propFocusMins;
  const streak = data?.streak ?? propStreak;
  const totalHours = Math.floor(totalMins / 60);
  const remainingMins = totalMins % 60;

  const stats = [
    {
      label: 'Total Focus Time',
      value: `${totalHours}h ${remainingMins}m`,
      subtext: `${totalMins} total minutes logged`,
      icon: Clock,
      color: 'text-[#f1c8f6]',
      bg: 'bg-[#32183c]/60',
      border: 'border-[#c58ad9]/40'
    },
    {
      label: 'Current Streak',
      value: `${streak} Days`,
      subtext: 'Daily deep focus consistency',
      icon: Flame,
      color: 'text-[#ff875b]',
      bg: 'bg-[#291833]/60',
      border: 'border-[#ff6b35]/40'
    },
    {
      label: 'Session Completion Rate',
      value: `${data?.completionRate ?? 0}%`,
      subtext: `${data?.completedSessions ?? 0} finished • ${data?.abortedSessions ?? 0} aborted`,
      icon: Award,
      color: 'text-[#f1c8f6]',
      bg: 'bg-[#281b31]/60',
      border: 'border-[#f1c8f6]/40'
    },
    {
      label: 'Total Coins Minted',
      value: `${data?.totalCoinsEarned ?? 0}`,
      subtext: 'Earned from completed blocks',
      icon: Coins,
      color: 'text-[#f1c8f6]',
      bg: 'bg-[#32183c]/60',
      border: 'border-[#c58ad9]/40'
    }
  ];

  const weeklyData = data?.weeklyData || [];

  const maxWeeklyMins = Math.max(...weeklyData.map((d) => d.minutes), 60);

  return (
    <div className="max-w-5xl mx-auto py-10 px-4 sm:px-6">
      
      {/* Title & Refresh Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 pb-6 border-b border-slate-800">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <BarChart2 className="w-6 h-6 text-[#ff875b]" />
            Study Analytics
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Your SQLite history, focus streaks, and daily deep-work progress
          </p>
        </div>

        <button
          onClick={loadAnalytics}
          disabled={loading}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-700 bg-[#24162d] text-slate-300 hover:text-white text-xs font-semibold cursor-pointer transition-all"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh Stats
        </button>
      </div>

      {error && (
        <div className="mb-6 flex items-center justify-between gap-4 rounded-2xl border border-orange-400/30 bg-orange-950/30 px-4 py-3 text-sm text-orange-100" role="alert">
          <span>{error}</span>
          <button onClick={loadAnalytics} className="shrink-0 font-semibold underline">
            Try again
          </button>
        </div>
      )}

      {/* 4 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div key={i} className="silver-card p-5 rounded-2xl flex flex-col justify-between shadow-xl">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10.5px] font-mono uppercase tracking-wider text-slate-400">
                  {stat.label}
                </span>
                <div className={`p-2 rounded-xl border ${stat.bg} ${stat.border} ${stat.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div>
                <p className="text-2xl font-black text-white font-mono tracking-tight">{stat.value}</p>
                <p className="text-[11px] text-slate-500 mt-1">{stat.subtext}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Weekly Focus Distribution Chart */}
      <div className="silver-card p-6 rounded-2xl mb-8 shadow-2xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="font-bold text-white text-sm flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#f1c8f6]" />
              7-Day Focus Distribution (Minutes)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Daily deep work productivity breakdown
            </p>
          </div>
          <span className="text-[11px] font-mono text-[#ff875b] bg-[#291833] px-3 py-1 rounded-lg border border-[#ff6b35]/40">
            Daily Goal: 50 Mins
          </span>
        </div>

        {/* Dynamic Bar Chart */}
        <div className="h-56 flex items-end justify-between gap-3 pt-8 px-2 sm:px-6 border-b border-slate-800">
          {weeklyData.length === 0 && !loading ? (
            <p className="w-full pb-16 text-center text-sm text-slate-500">No focus sessions recorded in the last seven days.</p>
          ) : weeklyData.map((dayData, idx) => {
            const heightPercent = maxWeeklyMins > 0 ? (dayData.minutes / maxWeeklyMins) * 100 : 10;
            const isGoalMet = dayData.minutes >= 50;

            return (
              <div key={idx} className="flex-1 flex flex-col items-center gap-2 group relative">
                {/* Tooltip on Hover */}
                <div className="absolute -top-10 opacity-0 group-hover:opacity-100 transition-opacity bg-[#160d1d] border border-slate-700 text-white text-[10px] font-mono py-1 px-2 rounded-md shadow-lg pointer-events-none whitespace-nowrap z-20">
                  {dayData.minutes} mins • {dayData.date}
                </div>

                {/* Focus time bars */}
                <div className="w-full max-w-[46px] bg-[#1a1021] rounded-t-lg overflow-hidden h-40 flex items-end">
                  <div
                    style={{ height: `${Math.max(8, heightPercent)}%` }}
                    className={`w-full rounded-t-lg transition-all duration-500 shadow-md ${
                      isGoalMet
                        ? 'bg-gradient-to-t from-[#704080] via-[#c58ad9] to-[#ff875b]'
                        : 'bg-gradient-to-t from-slate-800 to-slate-600'
                    }`}
                  />
                </div>

                {/* Day Label */}
                <span className="text-[11px] font-mono text-slate-400 font-semibold mt-1">
                  {dayData.day}
                </span>
                <span className="text-[9.5px] font-mono text-slate-500 hidden sm:block">
                  {dayData.minutes}m
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Focus Session Logs Table */}
      <div className="silver-card rounded-2xl overflow-hidden shadow-2xl">
        <div className="p-4 bg-[#24162d] border-b border-slate-800 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
            Recent Session History
          </span>
          <span className="text-[11px] font-mono text-slate-500">
            Last {data?.recentSessions?.length || 0} Pomodoro Attempts
          </span>
        </div>

        {loading ? (
          <div className="text-center py-12 text-slate-500 font-mono text-xs">Loading Sessions...</div>
        ) : !error && (!data?.recentSessions || data.recentSessions.length === 0) ? (
          <div className="text-center py-12 text-slate-500 text-xs">
            No completed sessions recorded yet. Complete a Pomodoro block to begin logging.
          </div>
        ) : !error && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#180f20] text-slate-400 font-mono text-[10.5px] uppercase tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4">Duration</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Coins</th>
                  <th className="py-3 px-4">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono text-[11.5px]">
                {data.recentSessions.map((session) => {
                  const dateStr = new Date(session.completedAt).toLocaleString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  });

                  return (
                    <tr key={session.id} className="hover:bg-slate-800/20 transition-all">
                      <td className="py-3 px-4 text-slate-300">{dateStr}</td>
                      <td className="py-3 px-4 text-white font-bold">{session.durationMins} mins</td>
                      <td className="py-3 px-4">
                        {session.completed ? (
                          <span className="inline-flex items-center gap-1.5 text-[#ff875b] bg-[#291833] border border-[#ff6b35]/40 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                            <CheckCircle className="w-3 h-3" /> Completed
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-rose-400 bg-rose-950/40 border border-rose-800/40 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                            <XCircle className="w-3 h-3" /> Aborted
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-[#f1c8f6] font-bold">+{session.coinsEarned}</span>
                      </td>
                      <td className="py-3 px-4 text-slate-400 text-[11px] font-sans">
                        {session.abortReason || 'Standard 25m Focus Block'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}
