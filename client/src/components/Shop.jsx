import { useEffect, useState } from 'react';
import {
  ShoppingBag,
  Check,
  Coins,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { apiService } from '../services/api';
import { soundFX } from '../services/soundEngine';

function ShopArtwork({ item }) {
  const kind = `${item.type || ''} ${item.category || ''}`.toUpperCase();

  return (
    <svg
      viewBox="0 0 240 150"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <rect width="240" height="150" fill="#1a1021" />
      <circle cx="120" cy="68" r="52" fill="#c58ad9" opacity=".08" />
      <path d="M0 126h240" stroke="#c58ad9" opacity=".13" />
      <path d="M0 132h240" stroke="#ff6b35" opacity=".08" />

      {kind.includes('PLANT') || kind.includes('GREENERY') ? (
        <>
          <path d="M120 105V46M120 72 92 48M120 82l28-30M119 91 94 72M121 64l23-18" fill="none" stroke="#70b49b" strokeWidth="4" strokeLinecap="round" />
          <ellipse cx="89" cy="45" rx="14" ry="7" transform="rotate(32 89 45)" fill="#8fc8a8" />
          <ellipse cx="150" cy="48" rx="14" ry="7" transform="rotate(-35 150 48)" fill="#a2d0ad" />
          <ellipse cx="91" cy="71" rx="13" ry="7" transform="rotate(25 91 71)" fill="#5a9c83" />
          <ellipse cx="148" cy="75" rx="14" ry="7" transform="rotate(-28 148 75)" fill="#75b899" />
          <path d="M94 101h52l-7 29h-38z" fill="#79534d" />
          <path d="M91 100h58v7H91z" fill="#c58ad9" />
          <path d="M101 112h38" stroke="#ffb193" opacity=".65" />
        </>
      ) : kind.includes('LAMP') || kind.includes('LIGHTING') ? (
        <>
          <path d="m120 34 31 43h-62z" fill="#8fc8a8" stroke="#d3a76a" strokeWidth="3" strokeLinejoin="round" />
          <path d="M120 77v32M102 111h36M96 124h48" fill="none" stroke="#d3a76a" strokeWidth="5" strokeLinecap="round" />
          <path d="m102 79 18 25 18-25" fill="#ffb75e" opacity=".16" />
          <circle cx="120" cy="33" r="4" fill="#f1c8f6" />
          <path d="M157 47h13M163.5 40.5v13" stroke="#f1c8f6" strokeWidth="2" strokeLinecap="round" opacity=".7" />
        </>
      ) : kind.includes('THEME') || kind.includes('AMBIENCE') ? (
        <>
          <path d="M75 82c0-11 9-19 20-19 4-13 16-21 30-18 10 2 17 10 19 20 12 0 21 8 21 19 0 10-8 17-19 17H94c-11 0-19-8-19-19Z" fill="#463153" stroke="#c58ad9" strokeWidth="2" />
          <path d="M98 108v13m24-13v19m24-19v13" stroke="#ff875b" strokeWidth="3" strokeLinecap="round" />
          <path d="M79 127h82" stroke="#d3a76a" strokeWidth="4" strokeLinecap="round" />
          <circle cx="93" cy="49" r="2" fill="#f1c8f6" />
          <circle cx="158" cy="47" r="1.5" fill="#f1c8f6" />
        </>
      ) : kind.includes('COFFEE') || kind.includes('STATION') ? (
        <>
          <rect x="83" y="51" width="74" height="69" rx="8" fill="#9a654a" stroke="#d3a76a" strokeWidth="3" />
          <rect x="78" y="48" width="84" height="12" rx="4" fill="#c58ad9" />
          <circle cx="120" cy="78" r="15" fill="#281a30" stroke="#f1c8f6" strokeWidth="3" />
          <path d="m120 78 7-7m-7 7-6-4" stroke="#ff875b" strokeWidth="2" strokeLinecap="round" />
          <path d="M95 96h50M98 101v8m44-8v8M92 120h57" stroke="#d3a76a" strokeWidth="3" strokeLinecap="round" />
          <path d="M108 38c-5-7 5-8 0-15m20 15c-5-7 5-8 0-15" fill="none" stroke="#f1c8f6" strokeWidth="2" strokeLinecap="round" opacity=".75" />
        </>
      ) : kind.includes('CLOCK') || kind.includes('TIMEPIECES') ? (
        <>
          <circle cx="120" cy="76" r="42" fill="#674837" stroke="#d3a76a" strokeWidth="6" />
          <circle cx="120" cy="76" r="32" fill="#25182e" stroke="#f1c8f6" strokeWidth="2" />
          <path d="M120 50v5m0 42v5m-26-26h5m42 0h5" stroke="#f1c8f6" strokeWidth="3" strokeLinecap="round" />
          <path d="M120 76V57m0 19 15 10" stroke="#ff875b" strokeWidth="3" strokeLinecap="round" />
          <circle cx="120" cy="76" r="4" fill="#ff875b" />
          <circle cx="143" cy="96" r="8" fill="#bd8f59" stroke="#f1c8f6" strokeWidth="2" />
          <circle cx="143" cy="96" r="2" fill="#25182e" />
        </>
      ) : kind.includes('AUDIO') ? (
        <>
          <rect x="71" y="46" width="40" height="76" rx="7" fill="#65717a" stroke="#c58ad9" strokeWidth="2" />
          <rect x="129" y="46" width="40" height="76" rx="7" fill="#65717a" stroke="#c58ad9" strokeWidth="2" />
          <circle cx="91" cy="67" r="7" fill="#261930" stroke="#f1c8f6" strokeWidth="2" />
          <circle cx="149" cy="67" r="7" fill="#261930" stroke="#f1c8f6" strokeWidth="2" />
          <circle cx="91" cy="98" r="14" fill="#33253b" stroke="#d3a76a" strokeWidth="3" />
          <circle cx="149" cy="98" r="14" fill="#33253b" stroke="#d3a76a" strokeWidth="3" />
          <circle cx="91" cy="98" r="5" fill="#c58ad9" />
          <circle cx="149" cy="98" r="5" fill="#c58ad9" />
        </>
      ) : kind.includes('CHAIR') || kind.includes('ERGONOMICS') ? (
        <>
          <path d="M94 43h49c7 0 12 5 12 12v35H96c-7 0-12-5-12-12V55c0-7 4-12 10-12Z" fill="#9a654a" stroke="#d3a76a" strokeWidth="3" />
          <path d="M94 88h59v15H94z" fill="#b87957" stroke="#d3a76a" strokeWidth="3" />
          <path d="M123 103v19m-24 7h49m-38-7-10 7m38-7 10 7" fill="none" stroke="#bdc3cc" strokeWidth="4" strokeLinecap="round" />
          <circle cx="108" cy="60" r="2" fill="#f1c8f6" />
          <circle cx="132" cy="60" r="2" fill="#f1c8f6" />
          <circle cx="108" cy="73" r="2" fill="#f1c8f6" />
          <circle cx="132" cy="73" r="2" fill="#f1c8f6" />
        </>
      ) : (
        <>
          <path d="M61 49h76c5 0 9 4 9 9v49H61z" fill="#6c7580" stroke="#c58ad9" strokeWidth="3" />
          <path d="M66 54h66v43H66z" fill="#282033" />
          <path d="m74 85 12-11 10 8 15-17 13 12" fill="none" stroke="#70b49b" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M97 107v13m-14 3h42" stroke="#bdc3cc" strokeWidth="4" strokeLinecap="round" />
          <path d="M156 67h31c4 0 7 3 7 7v33h-38z" fill="#5c6671" stroke="#d3a76a" strokeWidth="2" />
          <path d="M160 71h23v29h-23z" fill="#34223d" />
          <path d="M171 107v12m-9 3h18" stroke="#bdc3cc" strokeWidth="3" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

export function Shop({ userCoins = 0, onPurchaseSuccess }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [notice, setNotice] = useState({ text: '', isError: false });
  const [catalogError, setCatalogError] = useState('');

  const loadShop = async () => {
    setLoading(true);
    setCatalogError('');
    try {
      const catalog = await apiService.getShopItems();
      setItems(catalog);
    } catch (error) {
      setCatalogError(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.resolve().then(loadShop);
  }, []);

  const handleBuy = async (item) => {
    if (userCoins < item.price) {
      soundFX.playClick();
      setNotice({
        text: `Insufficient Coins! You need ${item.price - userCoins} more coins. Complete Pomodoro blocks to earn coins.`,
        isError: true
      });
      return;
    }

    try {
      soundFX.playCoin();
      await apiService.purchaseItem(item.id);
      setNotice({ text: `Successfully purchased ${item.name}! Added to your workspace.`, isError: false });
      if (onPurchaseSuccess) onPurchaseSuccess();
      loadShop();
    } catch (err) {
      setNotice({ text: err.message, isError: true });
    }
  };

  const handleToggleEquip = async (item) => {
    soundFX.playClick();
    try {
      await apiService.toggleEquipItem(item.id, !item.equipped);
      if (onPurchaseSuccess) onPurchaseSuccess();
      loadShop();
    } catch (err) {
      setNotice({ text: err.message, isError: true });
    }
  };

  const categories = ['All', 'Lighting', 'Hardware', 'Greenery', 'Timepieces', 'Audio', 'Station', 'Ergonomics', 'Ambience'];

  const filteredItems = selectedCategory === 'All'
    ? items
    : items.filter((i) => i.category === selectedCategory || i.type === selectedCategory.toUpperCase());

  return (
    <div className="max-w-6xl mx-auto py-10 px-4 sm:px-6">
      
      {/* Title & Wallet Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 pb-6 border-b border-slate-800">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <ShoppingBag className="w-6 h-6 text-[#c58ad9]" />
            Workspace Shop
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Redeem earned focus coins for virtual developer decor, soundscapes, and mechanical instruments.
          </p>
        </div>

        {catalogError && (
          <div className="mb-6 flex items-center justify-between gap-4 rounded-2xl border border-orange-400/30 bg-orange-950/30 px-4 py-3 text-sm text-orange-100" role="alert">
            <span>{catalogError}</span>
            <button onClick={loadShop} className="shrink-0 font-semibold underline">
              Retry
            </button>
          </div>
        )}

        {/* Currency Display */}
        <div className="flex items-center gap-2 bg-[#32183c]/80 border border-[#c58ad9]/50 px-4 py-2 rounded-2xl shadow-lg">
          <Coins className="w-5 h-5 text-[#f1c8f6]" />
          <span className="font-mono font-bold text-[#f1c8f6] text-sm">{userCoins} Coins Available</span>
        </div>
      </div>

      {/* Notice Alert Banner */}
      {notice.text && (
        <div className={`mb-6 p-4 rounded-2xl border flex items-center justify-between ${
          notice.isError
            ? 'bg-rose-950/40 border-rose-800/60 text-rose-300'
            : 'bg-[#291833] border-[#ff6b35]/60 text-[#ff875b]'
        }`}>
          <div className="flex items-center gap-2 text-xs font-semibold">
            {notice.isError ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
            {notice.text}
          </div>
          <button
            onClick={() => setNotice({ text: '', isError: false })}
            className="text-xs font-bold underline opacity-80 hover:opacity-100 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Category Pills Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-6">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => {
              soundFX.playClick();
              setSelectedCategory(cat);
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer transition-all ${
              selectedCategory === cat
                ? 'bg-gradient-to-r from-[#c58ad9] to-[#704080] text-white shadow-md shadow-[#c58ad9]/30 border border-white/20'
                : 'bg-[#261930] border border-slate-700/60 text-slate-400 hover:text-slate-200 hover:border-slate-600'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Product Catalog Grid */}
      {loading ? (
        <div className="text-center py-20 text-slate-500 font-mono text-xs">Loading Catalog...</div>
      ) : catalogError ? (
        <div className="silver-card rounded-2xl p-10 text-center text-sm text-slate-400">
          The catalog could not be loaded.
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="text-center py-20 text-slate-500 text-xs">No items found in this category.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className="silver-card silver-card-hover rounded-2xl p-5 flex flex-col justify-between shadow-xl"
            >
              <div>
                {/* Visual Preview Box */}
                <div className="w-full h-36 bg-[#1a1021] rounded-xl mb-4 flex flex-col items-center justify-center border border-slate-800/80 relative overflow-hidden group">
                  <ShopArtwork item={item} />
                  <span className="absolute bottom-2.5 left-1/2 -translate-x-1/2 rounded-full bg-[#1a1021]/85 px-2.5 py-1 text-[9px] font-mono text-slate-300 uppercase tracking-widest shadow-lg">
                    {item.category || item.type}
                  </span>

                  {item.isUnlocked && (
                    <span className="absolute top-2.5 right-2.5 text-[9px] font-mono font-bold bg-[#2d1c37] text-[#ff875b] border border-[#ff6b35]/40 px-2 py-0.5 rounded-md">
                      Owned
                    </span>
                  )}
                </div>

                {/* Name & Flavor Description */}
                <h3 className="font-bold text-white text-sm mb-1.5">{item.name}</h3>
                <p className="text-[11.5px] text-slate-400 line-clamp-2 leading-relaxed">
                  {item.description || 'Customizable developer room gear.'}
                </p>
              </div>

              {/* Price & Action Footer */}
              <div className="flex items-center justify-between mt-6 pt-4 border-t border-slate-800/80">
                <span className="font-mono font-bold text-[#f1c8f6] flex items-center gap-1.5 text-sm">
                  <Coins className="w-4 h-4 text-[#f1c8f6]" /> {item.price}
                </span>

                {item.isUnlocked ? (
                  <button
                    onClick={() => handleToggleEquip(item)}
                    className={`flex items-center gap-1 text-[11px] font-mono font-bold px-3 py-1.5 rounded-lg border cursor-pointer transition-all ${
                      item.equipped
                        ? 'bg-[#291833] text-[#ff875b] border-[#ff6b35]/50'
                        : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:bg-slate-700'
                    }`}
                  >
                    {item.equipped ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Equipped
                      </>
                    ) : (
                      'Stowed • Equip'
                    )}
                  </button>
                ) : (
                  <button
                    onClick={() => handleBuy(item)}
                    className="bronze-gradient-btn text-white text-xs font-bold px-3.5 py-1.5 rounded-lg shadow-md cursor-pointer"
                  >
                    Purchase
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  );
}
