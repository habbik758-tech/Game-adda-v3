import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Hash,
  Lock,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { formatMatchTime } from '../data/tournaments';
import type { DepositRequest, DepositRequestStatus, WalletTransaction } from '../types';
import { CoinIcon } from './CoinIcon';

interface AdminPanelDrawerProps {
  open: boolean;
  onClose: () => void;
  onStateMutated: () => void;
}

type AdminSection = 'deposits' | 'withdrawals';
type DepositFilter = 'All' | DepositRequestStatus;

const DEPOSIT_FILTERS: DepositFilter[] = ['Pending', 'Approved', 'Rejected', 'All'];

export function AdminPanelDrawer({
  open,
  onClose,
  onStateMutated,
}: AdminPanelDrawerProps) {
  // Admin session token held strictly in memory (never localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminConfigured, setAdminConfigured] = useState<boolean | null>(null);
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [depositRequests, setDepositRequests] = useState<DepositRequest[]>([]);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');

  const [section, setSection] = useState<AdminSection>('deposits');
  const [depositFilter, setDepositFilter] = useState<DepositFilter>('Pending');

  const fetchAdminStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/status', { cache: 'no-store' });
      const data = (await res.json()) as { configured?: boolean };
      setAdminConfigured(Boolean(data.configured));
    } catch {
      setAdminConfigured(true);
    }
  }, []);

  const fetchAdminOverview = useCallback(async (token: string) => {
    try {
      const res = await fetch('/api/admin/overview', {
        cache: 'no-store',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        setAdminToken(null);
        setAuthError('Admin session expired. Please sign in again.');
        return;
      }
      if (!res.ok) return;
      const data = (await res.json()) as {
        depositRequests?: DepositRequest[];
        transactions?: WalletTransaction[];
      };
      setDepositRequests(Array.isArray(data.depositRequests) ? data.depositRequests : []);
      setTransactions(Array.isArray(data.transactions) ? data.transactions : []);
    } catch {
      setActionError('Unable to load admin requests.');
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setAuthError('');
    setActionError('');
    if (!adminToken) {
      void fetchAdminStatus();
    } else {
      void fetchAdminOverview(adminToken);
    }
  }, [open, adminToken, fetchAdminStatus, fetchAdminOverview]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  const handleAdminAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');

    if (!adminConfigured) {
      if (passcode.length < 8) {
        setAuthError('Password must be at least 8 characters.');
        return;
      }
      if (passcode !== confirmPasscode) {
        setAuthError('Passwords do not match.');
        return;
      }
    } else if (!passcode) {
      setAuthError('Please enter the admin password.');
      return;
    }

    setAuthBusy(true);
    try {
      const endpoint = adminConfigured ? '/api/admin/login' : '/api/admin/setup';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        adminToken?: string;
      };
      if (!res.ok || !data.adminToken) {
        setAuthError(data.error || 'Admin authentication failed.');
        if (res.status === 409) void fetchAdminStatus();
        return;
      }
      setPasscode('');
      setConfirmPasscode('');
      setAdminConfigured(true);
      setAdminToken(data.adminToken);
    } catch {
      setAuthError('Unable to reach server.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleAdminLogout = () => {
    const token = adminToken;
    setAdminToken(null);
    setDepositRequests([]);
    setTransactions([]);
    setPasscode('');
    setConfirmPasscode('');
    if (token) {
      void fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
  };

  const runAdminAction = async (path: string, id: string) => {
    if (!adminToken) return;
    setActionBusyId(id);
    setActionError('');
    try {
      const res = await fetch(path, {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401) {
        setAdminToken(null);
        setAuthError('Admin session expired. Please sign in again.');
        return;
      }
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setActionError(data.error || 'Action failed.');
        return;
      }
      await fetchAdminOverview(adminToken);
      onStateMutated();
    } catch {
      setActionError('Unable to reach server.');
    } finally {
      setActionBusyId(null);
    }
  };

  const pendingDepositCount = depositRequests.filter((r) => r.status === 'Pending').length;
  const pendingWithdrawalCount = transactions.filter((tx) => tx.status === 'Pending').length;

  const filteredDeposits = depositRequests.filter(
    (r) => depositFilter === 'All' || r.status === depositFilter
  );

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="admin-panel-drawer"
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          role="dialog"
          aria-modal="true"
          aria-label="Admin Verification Panel"
          className="fixed inset-0 z-50 bg-[#050507] text-white flex flex-col"
        >
          {/* Sticky Header */}
          <header className="sticky top-0 z-10 h-14 bg-[#050507]/95 backdrop-blur-md border-b border-[#261C3B]">
            <div className="max-w-4xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] px-2 -ml-2 inline-flex items-center gap-2 text-sm font-bold text-white hover:text-[#C084FC] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" aria-hidden="true" />
                <span>Back</span>
              </button>

              <div className="inline-flex items-center gap-2 min-w-0">
                <ShieldCheck className="w-5 h-5 text-[#C084FC] shrink-0" aria-hidden="true" />
                <h2 className="font-[family-name:var(--font-display)] text-lg sm:text-xl font-extrabold tracking-tight truncate">
                  Admin Panel
                </h2>
              </div>

              {adminToken ? (
                <button
                  type="button"
                  onClick={handleAdminLogout}
                  className="min-h-[36px] px-2.5 rounded-lg border border-[#261C3B] hover:border-[#A855F7]/70 text-xs font-bold text-[#A49EBD] hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Lock</span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#A49EBD] shrink-0">
                  <Lock className="w-3.5 h-3.5 text-[#C084FC]" aria-hidden="true" />
                  <span>Locked</span>
                </span>
              )}
            </div>
          </header>

          {/* Unauthenticated Admin Gate */}
          {!adminToken ? (
            <div className="flex-1 overflow-y-auto flex items-center justify-center px-4 py-10">
              <form
                onSubmit={handleAdminAuthSubmit}
                className="w-full max-w-sm bg-[#0D0B14] border border-[#261C3B] border-t-2 border-t-[#A855F7] rounded-2xl p-6 space-y-4 shadow-[0_24px_60px_rgba(0,0,0,0.75)]"
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#9333EA]/15 border border-[#A855F7]/40 flex items-center justify-center shrink-0">
                    <Lock className="w-5 h-5 text-[#C084FC]" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-white">
                      {adminConfigured === false ? 'Set Admin Password' : 'Admin Sign In'}
                    </h3>
                    <p className="text-xs text-[#A49EBD] mt-0.5 leading-relaxed">
                      {adminConfigured === false
                        ? 'First-time setup: create a strong admin password (min 8 chars) to lock this panel.'
                        : 'Enter your server-verified admin password to manage deposits and withdrawals.'}
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <label htmlFor="admin-passcode" className="block text-xs font-semibold text-[#A49EBD]">
                      {adminConfigured === false ? 'New Admin Password' : 'Admin Password'}
                    </label>
                    <input
                      id="admin-passcode"
                      type="password"
                      autoComplete={adminConfigured === false ? 'new-password' : 'current-password'}
                      value={passcode}
                      onChange={(e) => {
                        setPasscode(e.target.value);
                        if (authError) setAuthError('');
                      }}
                      placeholder="••••••••"
                      className="w-full min-h-[44px] bg-[#07060B] border border-[#261C3B] focus:border-[#A855F7] rounded-xl px-3.5 text-sm text-white placeholder-[#A49EBD]/45 transition-colors"
                    />
                  </div>

                  {adminConfigured === false && (
                    <div className="space-y-1.5">
                      <label htmlFor="admin-passcode-confirm" className="block text-xs font-semibold text-[#A49EBD]">
                        Confirm Password
                      </label>
                      <input
                        id="admin-passcode-confirm"
                        type="password"
                        autoComplete="new-password"
                        value={confirmPasscode}
                        onChange={(e) => {
                          setConfirmPasscode(e.target.value);
                          if (authError) setAuthError('');
                        }}
                        placeholder="••••••••"
                        className="w-full min-h-[44px] bg-[#07060B] border border-[#261C3B] focus:border-[#A855F7] rounded-xl px-3.5 text-sm text-white placeholder-[#A49EBD]/45 transition-colors"
                      />
                    </div>
                  )}
                </div>

                {authError && (
                  <p
                    role="alert"
                    className="text-xs font-semibold text-[#F0ABFC] bg-[#9333EA]/15 border border-[#A855F7]/40 rounded-lg px-3 py-2"
                  >
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authBusy || adminConfigured === null}
                  className="w-full min-h-[46px] rounded-xl bg-[#9333EA] hover:bg-[#A855F7] disabled:opacity-60 text-white font-bold text-sm transition-colors cursor-pointer"
                >
                  {authBusy
                    ? 'Verifying...'
                    : adminConfigured === false
                    ? 'Set Password & Unlock'
                    : 'Unlock Admin Panel'}
                </button>
              </form>
            </div>
          ) : (
            /* Authenticated Admin Body */
            <div className="flex-1 overflow-y-auto">
              <div className="max-w-4xl mx-auto px-4 sm:px-6 py-5 space-y-5">
                {actionError && (
                  <p
                    role="alert"
                    className="text-xs font-semibold text-[#F0ABFC] bg-[#9333EA]/15 border border-[#A855F7]/40 rounded-lg px-3 py-2"
                  >
                    {actionError}
                  </p>
                )}

                {/* Section Switcher */}
                <div className="grid grid-cols-2 gap-2 p-1 bg-[#0D0B14] border border-[#261C3B] rounded-xl">
                  <button
                    type="button"
                    onClick={() => setSection('deposits')}
                    className={`min-h-[42px] px-3 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      section === 'deposits'
                        ? 'bg-[#9333EA] text-white'
                        : 'text-[#A49EBD] hover:text-white'
                    }`}
                  >
                    Deposit UTR ({pendingDepositCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSection('withdrawals')}
                    className={`min-h-[42px] px-3 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      section === 'withdrawals'
                        ? 'bg-[#9333EA] text-white'
                        : 'text-[#A49EBD] hover:text-white'
                    }`}
                  >
                    Withdrawals ({pendingWithdrawalCount})
                  </button>
                </div>

                {section === 'deposits' && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 overflow-x-auto pb-1">
                      {DEPOSIT_FILTERS.map((filter) => {
                        const active = depositFilter === filter;
                        return (
                          <button
                            key={filter}
                            type="button"
                            onClick={() => setDepositFilter(filter)}
                            className={`min-h-[34px] px-3.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                              active
                                ? 'bg-[#9333EA]/25 border-[#A855F7] text-white'
                                : 'bg-[#0D0B14] border-[#261C3B] text-[#A49EBD] hover:text-white'
                            }`}
                          >
                            {filter}
                          </button>
                        );
                      })}
                    </div>

                    {filteredDeposits.length === 0 ? (
                      <div className="rounded-2xl bg-[#0D0B14] border border-[#261C3B] p-8 text-center space-y-2">
                        <Clock className="w-6 h-6 text-[#C084FC] mx-auto" aria-hidden="true" />
                        <p className="text-sm font-bold text-white">Koi deposit request nahi hai</p>
                        <p className="text-xs text-[#A49EBD]">
                          Jab player QR scan karke 12-digit UTR submit karega, wo verification ke liye yahan dikhega.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {filteredDeposits.map((req) => (
                          <article
                            key={req.id}
                            className="rounded-2xl bg-[#0D0B14] border border-[#261C3B] p-4 space-y-3"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0 space-y-0.5">
                                <p className="text-sm font-bold text-white truncate">
                                  {req.userIgn}
                                  {req.userUid && (
                                    <span className="font-[family-name:var(--font-mono)] text-xs text-[#A49EBD] font-normal ml-2">
                                      UID {req.userUid}
                                    </span>
                                  )}
                                </p>
                                <p className="text-xs text-[#A49EBD]">
                                  {req.payMethod} · {formatMatchTime(req.createdAt)}
                                </p>
                              </div>

                              <div className="text-right shrink-0">
                                <p className="font-[family-name:var(--font-mono)] text-base font-extrabold text-[#C084FC] tabular-nums inline-flex items-center gap-1">
                                  <CoinIcon className="w-4 h-4" />
                                  <span>+{req.amount.toLocaleString('en-IN')}</span>
                                </p>
                                <p className="text-[11px] font-semibold text-[#A49EBD] tabular-nums">
                                  ₹{req.amount.toLocaleString('en-IN')}
                                </p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#07060B] border border-[#261C3B] px-3 py-2 text-xs">
                              <span className="inline-flex items-center gap-1.5 text-[#A49EBD]">
                                <Hash className="w-3.5 h-3.5 text-[#C084FC]" aria-hidden="true" />
                                <span>UTR:</span>
                                <span className="font-[family-name:var(--font-mono)] font-bold text-white select-all tabular-nums">
                                  {req.utr}
                                </span>
                              </span>
                              <span
                                className={`font-bold ${
                                  req.status === 'Approved'
                                    ? 'text-[#C084FC]'
                                    : req.status === 'Rejected'
                                    ? 'text-[#A49EBD]'
                                    : 'text-[#F0ABFC]'
                                }`}
                              >
                                {req.status}
                              </span>
                            </div>

                            {req.status === 'Pending' && (
                              <div className="grid grid-cols-2 gap-2.5">
                                <button
                                  type="button"
                                  disabled={actionBusyId === req.id}
                                  onClick={() => void runAdminAction(`/api/admin/deposits/${req.id}/approve`, req.id)}
                                  className="min-h-[42px] rounded-xl bg-[#9333EA] hover:bg-[#A855F7] disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                                >
                                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                                  <span>Verify &amp; Add Coins</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={actionBusyId === req.id}
                                  onClick={() => void runAdminAction(`/api/admin/deposits/${req.id}/reject`, req.id)}
                                  className="min-h-[42px] rounded-xl bg-[#07060B] border border-[#261C3B] hover:border-[#A855F7]/70 disabled:opacity-60 text-[#A49EBD] hover:text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                                >
                                  <XCircle className="w-4 h-4" aria-hidden="true" />
                                  <span>Reject</span>
                                </button>
                              </div>
                            )}
                          </article>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {section === 'withdrawals' && (
                  <div className="space-y-3">
                    {transactions.length === 0 ? (
                      <div className="rounded-2xl bg-[#0D0B14] border border-[#261C3B] p-8 text-center space-y-2">
                        <ShieldAlert className="w-6 h-6 text-[#C084FC] mx-auto" aria-hidden="true" />
                        <p className="text-sm font-bold text-white">Koi withdrawal request nahi hai</p>
                        <p className="text-xs text-[#A49EBD]">
                          Player Winning Coins withdrawal request bhejega to yahan approve ya reject kar sakte hain.
                        </p>
                      </div>
                    ) : (
                      transactions.map((tx) => (
                        <article
                          key={tx.id}
                          className="rounded-2xl bg-[#0D0B14] border border-[#261C3B] p-4 space-y-3"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 space-y-0.5">
                              <p className="text-sm font-bold text-white truncate">{tx.text}</p>
                              <p className="text-xs text-[#A49EBD]">{formatMatchTime(tx.createdAt)}</p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="font-[family-name:var(--font-mono)] text-sm font-extrabold text-white tabular-nums">
                                {tx.amt}
                              </p>
                              <p
                                className={`text-[11px] font-bold ${
                                  tx.status === 'Success'
                                    ? 'text-[#C084FC]'
                                    : tx.status === 'Rejected'
                                    ? 'text-[#A49EBD]'
                                    : 'text-[#F0ABFC]'
                                }`}
                              >
                                {tx.status}
                              </p>
                            </div>
                          </div>

                          {tx.status === 'Pending' && (
                            <div className="grid grid-cols-2 gap-2.5">
                              <button
                                type="button"
                                disabled={actionBusyId === tx.id}
                                onClick={() => void runAdminAction(`/api/admin/withdrawals/${tx.id}/approve`, tx.id)}
                                className="min-h-[42px] rounded-xl bg-[#9333EA] hover:bg-[#A855F7] disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                              >
                                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                                <span>Mark Paid</span>
                              </button>
                              <button
                                type="button"
                                disabled={actionBusyId === tx.id}
                                onClick={() => void runAdminAction(`/api/admin/withdrawals/${tx.id}/reject`, tx.id)}
                                className="min-h-[42px] rounded-xl bg-[#07060B] border border-[#261C3B] hover:border-[#A855F7]/70 disabled:opacity-60 text-[#A49EBD] hover:text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                              >
                                <XCircle className="w-4 h-4" aria-hidden="true" />
                                <span>Reject &amp; Refund</span>
                              </button>
                            </div>
                          )}
                        </article>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
