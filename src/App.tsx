import { useEffect, useState } from 'react';
import {
  Crosshair,
  Gamepad2,
  Trophy,
  User,
  Wallet as WalletIcon,
} from 'lucide-react';
import { ActionSheetModal } from './components/ActionSheetModal';
import { AdminPanelDrawer } from './components/AdminPanelDrawer';
import { AuthScreen } from './components/AuthScreen';
import { BrandMark } from './components/BrandMark';
import { CoinIcon } from './components/CoinIcon';
import { LegalPage, type LegalPageType } from './components/LegalPage';
import { MatchesView } from './components/MatchesView';
import { MyMatchesView } from './components/MyMatchesView';
import { ProfileView } from './components/ProfileView';
import { RanksView } from './components/RanksView';
import { WalletView } from './components/WalletView';
import { useBattleZoneState } from './hooks/useBattleZoneState';
import type {
  ActiveModal,
  MatchMode,
  MatchStatus,
  NavTab,
  TransactionKind,
} from './types';

const NAV_ITEMS: { id: NavTab; label: string; Icon: typeof Gamepad2 }[] = [
  { id: 'Matches', label: 'Matches', Icon: Gamepad2 },
  { id: 'My Matches', label: 'My Matches', Icon: Crosshair },
  { id: 'Wallet', label: 'Wallet', Icon: WalletIcon },
  { id: 'Ranks', label: 'Ranks', Icon: Trophy },
  { id: 'Profile', label: 'Profile', Icon: User },
];

export default function App() {
  const {
    user,
    coins,
    depositCoins,
    winningCoins,
    joinedIds,
    joinedPositions,
    transactions,
    depositRequests,
    matches,
    now,
    toast,
    getFilledSlots,
    login,
    logout,
    updateProfile,
    joinMatch,
    submitDepositRequest,
    approveDepositRequest,
    rejectDepositRequest,
    approveWithdrawalTx,
    rejectWithdrawalTx,
    redeemCoins,
  } = useBattleZoneState();

  const [activeTab, setActiveTab] = useState<NavTab>('Matches');
  const [statusFilter, setStatusFilter] = useState<MatchStatus>('Upcoming');
  const [modeFilter, setModeFilter] = useState<'All' | MatchMode>('All');
  const [txFilter, setTxFilter] = useState<'All' | TransactionKind>('All');
  const [modal, setModal] = useState<ActiveModal>(null);
  const [adminOpen, setAdminOpen] = useState(false);
  const [legalRoute, setLegalRoute] = useState<LegalPageType | null>(() => {
    if (window.location.pathname === '/terms') return 'terms';
    if (window.location.pathname === '/privacy') return 'privacy';
    return null;
  });

  useEffect(() => {
    const syncLegalRoute = () => {
      if (window.location.pathname === '/terms') setLegalRoute('terms');
      else if (window.location.pathname === '/privacy') setLegalRoute('privacy');
      else setLegalRoute(null);
    };
    window.addEventListener('popstate', syncLegalRoute);
    return () => window.removeEventListener('popstate', syncLegalRoute);
  }, []);

  if (!user) {
    return <AuthScreen onDone={login} />;
  }

  if (legalRoute) {
    return (
      <LegalPage
        page={legalRoute}
        onBack={() => {
          setLegalRoute(null);
          window.history.pushState({}, '', '/');
        }}
        onSwitchPage={(page) => {
          setLegalRoute(page);
          window.history.pushState({}, '', page === 'terms' ? '/terms' : '/privacy');
        }}
      />
    );
  }

  const pendingDepositCount = depositRequests.filter((r) => r.status === 'Pending').length;
  const pendingWithdrawalCount = transactions.filter(
    (tx) =>
      tx.kind === 'Debit' &&
      tx.coinBucket === 'Winning' &&
      tx.status === 'Pending' &&
      (tx.text.startsWith('Withdrawal') || tx.text.startsWith('Redeem'))
  ).length;
  const pendingAdminCount = pendingDepositCount + pendingWithdrawalCount;

  return (
    <div className="min-h-screen bg-[#050507] text-white flex flex-col">
      {/* Top Bar: 3-Zone Contract */}
      <header className="sticky top-0 z-30 h-14 bg-[#050507]/90 backdrop-blur-md border-b border-[#261C3B]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('Matches')}
            className="cursor-pointer whitespace-nowrap shrink-0"
            aria-label="Gamer Adda Home"
          >
            <BrandMark size="sm" />
          </button>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6"
          >
            {NAV_ITEMS.map(({ id, label }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`min-h-[40px] px-1 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 border-b-2 ${
                    active
                      ? 'text-white border-[#A855F7]'
                      : 'text-[#A49EBD] border-transparent hover:text-white'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => setActiveTab('Wallet')}
            aria-label="Open Gamer Adda Coins Wallet"
            className="min-h-[40px] px-3.5 rounded-xl bg-[#0D0B14] border border-[#261C3B] hover:border-[#A855F7]/70 transition-colors cursor-pointer whitespace-nowrap shrink-0 font-[family-name:var(--font-mono)] text-xs sm:text-sm font-bold tabular-nums inline-flex items-center gap-2"
          >
            <CoinIcon className="w-5 h-5" />
            <span className="text-[#C084FC]">{coins.toLocaleString('en-IN')}</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 md:pb-12">
        {activeTab === 'Matches' && (
          <MatchesView
            matches={matches}
            now={now}
            statusFilter={statusFilter}
            onStatusChange={setStatusFilter}
            modeFilter={modeFilter}
            onModeChange={setModeFilter}
            joinedIds={joinedIds}
            joinedPositions={joinedPositions}
            getFilledSlots={getFilledSlots}
            onJoinPress={(match) => setModal({ type: 'join', match })}
            onOpenMyMatches={() => setActiveTab('My Matches')}
          />
        )}

        {activeTab === 'My Matches' && (
          <MyMatchesView
            matches={matches}
            joinedIds={joinedIds}
            joinedPositions={joinedPositions}
            now={now}
            onBrowseMatches={() => setActiveTab('Matches')}
          />
        )}

        {activeTab === 'Wallet' && (
          <WalletView
            coins={coins}
            depositCoins={depositCoins}
            winningCoins={winningCoins}
            transactions={transactions}
            txFilter={txFilter}
            onTxFilterChange={setTxFilter}
            onOpenAddCoins={() => setModal({ type: 'addCoins' })}
            onOpenRedeem={() => setModal({ type: 'redeem' })}
          />
        )}

        {activeTab === 'Ranks' && (
          <RanksView
            user={user}
            matches={matches}
            joinedIds={joinedIds}
            transactions={transactions}
            coins={coins}
            winningCoins={winningCoins}
          />
        )}

        {activeTab === 'Profile' && (
          <ProfileView
            user={user}
            pendingAdminCount={pendingAdminCount}
            onEditProfile={() => setModal({ type: 'edit' })}
            onOpenRules={() => setModal({ type: 'rules' })}
            onOpenAdmin={() => setAdminOpen(true)}
            onLogout={() => {
              logout();
              setActiveTab('Matches');
            }}
          />
        )}
      </main>

      {/* Toast Banner */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed left-4 right-4 sm:left-auto sm:right-6 bottom-20 md:bottom-6 sm:max-w-sm z-40 bg-[#0D0B14] border border-[#A855F7]/70 text-white text-sm font-semibold px-4 py-3 rounded-xl shadow-[0_0_24px_rgba(168,85,247,0.28)]"
        >
          {toast}
        </div>
      )}

      {/* Mobile Fixed Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-[#0D0B14]/95 backdrop-blur-md border-t border-[#261C3B]"
      >
        <div className="grid grid-cols-5 h-full">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors cursor-pointer ${
                  active ? 'text-[#C084FC]' : 'text-[#A49EBD] hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span className="text-[10px] font-bold tracking-tight whitespace-nowrap">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Action Sheets / Modals */}
      <ActionSheetModal
        modal={modal}
        user={user}
        coins={coins}
        depositCoins={depositCoins}
        winningCoins={winningCoins}
        getFilledSlots={getFilledSlots}
        onClose={() => setModal(null)}
        onOpenAddCoins={() => setModal({ type: 'addCoins' })}
        onJoinMatch={joinMatch}
        onSubmitDeposit={submitDepositRequest}
        onRedeemCoins={redeemCoins}
        onSaveProfile={updateProfile}
      />

      {/* Admin Verification Panel */}
      <AdminPanelDrawer
        open={adminOpen}
        depositRequests={depositRequests}
        transactions={transactions}
        onClose={() => setAdminOpen(false)}
        onApproveDeposit={approveDepositRequest}
        onRejectDeposit={rejectDepositRequest}
        onApproveWithdrawal={approveWithdrawalTx}
        onRejectWithdrawal={rejectWithdrawalTx}
      />
    </div>
  );
}
