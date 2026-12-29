import { useCallback, useEffect, useState } from 'react';
import { Navbar } from './components/Navbar';
import { Timer } from './components/Timer';
import { DormCanvas } from './components/Canvas';
import { DistractionShield } from './components/DistractionShield';
import { Shop } from './components/Shop';
import { Analytics } from './components/Analytics';
import { AuthModal } from './components/AuthModal';
import { apiService } from './services/api';

export function App() {
  const [activeTab, setActiveTab] = useState('timer');
  const [userData, setUserData] = useState({ coins: 0, streak: 0, totalFocusMins: 0 });
  const [account, setAccount] = useState(() => (
    apiService.hasAuthToken() ? { name: 'Account' } : null
  ));
  const [showAuth, setShowAuth] = useState(false);
  const [allInventory, setAllInventory] = useState([]);
  const [isBlocking, setIsBlocking] = useState(false);
  const [stateError, setStateError] = useState('');

  const refreshState = useCallback(async () => {
    const results = await Promise.allSettled([
      apiService.getUserProfile(),
      apiService.getShopItems(),
      apiService.getBlockerStatus()
    ]);

    if (results[0].status === 'fulfilled') {
      setUserData(results[0].value);
      setAccount(apiService.hasAuthToken() ? results[0].value : null);
    }
    if (results[1].status === 'fulfilled') setAllInventory(results[1].value);
    if (results[2].status === 'fulfilled') setIsBlocking(Boolean(results[2].value?.blockingActive));

    const errors = results
      .filter((result) => result.status === 'rejected')
      .map((result) => result.reason.message);
    setStateError(errors[0] || '');
  }, []);

  useEffect(() => {
    const handleExpiredSession = () => {
      setAccount(null);
      Promise.resolve().then(refreshState);
    };
    window.addEventListener('focustimer:auth-expired', handleExpiredSession);
    return () => window.removeEventListener('focustimer:auth-expired', handleExpiredSession);
  }, [refreshState]);

  useEffect(() => {
    Promise.resolve().then(refreshState);
    const interval = setInterval(() => {
      apiService.getBlockerStatus()
        .then((status) => setIsBlocking(Boolean(status?.blockingActive)))
        .catch((error) => setStateError(error.message));
    }, 4000);
    return () => clearInterval(interval);
  }, [refreshState]);

  const handleSignOut = async () => {
    let logoutError;
    try {
      await apiService.logout();
    } catch (error) {
      logoutError = error;
    }

    apiService.clearAuthToken();
    setAccount(null);
    await refreshState();
    if (logoutError) {
      setStateError(`Signed out on this device, but the server session could not be revoked: ${logoutError.message}`);
    }
  };

  const handleAuthenticated = async () => {
    setShowAuth(false);
    await refreshState();
  };

  return (
    <div className="app-shell min-h-screen text-slate-100 flex flex-col selection:bg-[#c58ad9]/30 selection:text-white">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        userCoins={userData.coins}
        userStreak={userData.streak}
        isBlocking={isBlocking}
        account={account}
        onSignIn={() => setShowAuth(true)}
        onSignOut={handleSignOut}
      />

      <main className="flex-1 pb-16">
        {stateError && (
          <div className="mx-auto mt-5 flex max-w-7xl items-center justify-between gap-4 rounded-2xl border border-orange-400/30 bg-orange-950/30 px-4 py-3 text-sm text-orange-100" role="alert">
            <span>{stateError}</span>
            <button
              onClick={refreshState}
              className="shrink-0 rounded-lg border border-orange-300/30 px-3 py-1.5 text-xs font-semibold hover:bg-orange-300/10"
            >
              Retry connection
            </button>
          </div>
        )}
        <div hidden={activeTab !== 'timer'}>
          <Timer
            onSessionComplete={refreshState}
            onNavigateToShield={() => setActiveTab('shield')}
          />
        </div>
        {activeTab === 'dorm' && (
          <DormCanvas
            inventory={allInventory}
            onItemsChanged={refreshState}
            userCoins={userData.coins}
          />
        )}
        {activeTab === 'shield' && (
          <DistractionShield isBlockingActive={isBlocking} />
        )}
        {activeTab === 'shop' && (
          <Shop
            userCoins={userData.coins}
            onPurchaseSuccess={refreshState}
          />
        )}
        {activeTab === 'analytics' && (
          <Analytics
            totalFocusMins={userData.totalFocusMins}
            streak={userData.streak}
          />
        )}
      </main>
      {showAuth && (
        <AuthModal
          onAuthenticated={handleAuthenticated}
          onClose={() => setShowAuth(false)}
        />
      )}
    </div>
  );
}

export default App;
