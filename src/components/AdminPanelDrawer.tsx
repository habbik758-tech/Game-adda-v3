import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Hash,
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
  depositRequests: DepositRequest[];
  transactions: WalletTransaction[];
  onClose: () => void;
  onApproveDeposit: (requestId: string) => void;
  onRejectDeposit: (requestId: string) => void;
  onApproveWithdrawal: (txId: string) => void;
  onRejectWithdrawal: (txId: string) => void;
}

type AdminSection = 'deposits' | 'withdrawals';
type DepositFilter = 'All' | DepositRequestStatus;

const DEPOSIT_FILTERS: DepositFilter[] = ['Pending', 'Approved', 'Rejected', 'All'];

export function AdminPanelDrawer({
  open,
  depositRequests,
  transactions,
  onClose,
  onApproveDeposit,
  onRejectDeposit,
  onApproveWithdrawal,
  onRejectWithdrawal,
}: AdminPanelDrawerProps) {
  const [section, setSection] = useState<AdminSection>('deposits');
  const [depositFilter, setDepositFilter] = useState<DepositFilter>('Pending');

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  const withdrawalTxs = transactions.filter(
    (tx) =>
      tx.kind === 'Debit' &&
      tx.coinBucket === 'Winning' &&
      (tx.text.startsWith('Withdrawal') || tx.text.startsWith('Redeem'))
  );

  const pendingDepositCount = depositRequests.filter((r) => r.status === 'Pending').length;
  const pendingWithdrawalCount = withdrawalTxs.filter((tx) => tx.status === 'Pending').length;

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

              <span className="text-xs font-[family-name:var(--font-mono)] font-bold text-[#C084FC] tabular-nums shrink-0">
                {pendingDepositCount + pendingWithdrawalCount} Pending
              </span>
            </div>
          </header>

          {/* Body */}
          <div className="flex-1 overflow-y-auto">
            <div className="max-w-4xl mx-auto px-4 sm:px-6 py-5 space-y-5">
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
                <>
                  {/* Status Filter */}
                  <div
                    role="tablist"
                    aria-label="Deposit request filter"
                    className="inline-flex flex-wrap p-1 bg-[#0D0B14] border border-[#261C3B] rounded-xl gap-1"
                  >
                    {DEPOSIT_FILTERS.map((filter) => {
                      const active = depositFilter === filter;
                      return (
                        <button
                          key={filter}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setDepositFilter(filter)}
                          className={`min-h-[36px] px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-[#9333EA] text-white'
                              : 'text-[#A49EBD] hover:text-white'
                          }`}
                        >
                          {filter}
                        </button>
                      );
                    })}
                  </div>

                  {filteredDeposits.length === 0 ? (
                    <div className="bg-[#0D0B14] border border-[#261C3B] rounded-2xl p-8 text-center space-y-2">
                      <Clock className="w-8 h-8 text-[#C084FC] mx-auto" aria-hidden="true" />
                      <p className="text-sm font-bold text-white">
                        Koi {depositFilter === 'All' ? '' : `${depositFilter} `}Deposit Request Nahi
                      </p>
                      <p className="text-xs text-[#A49EBD]">
                        Jab player QR scan karke UTR submit karega, request yahan verify ke liye aayegi.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredDeposits.map((req) => {
                        const isPending = req.status === 'Pending';
                        const isApproved = req.status === 'Approved';

                        return (
                          <div
                            key={req.id}
                            className="bg-[#0D0B14] border border-[#261C3B] rounded-2xl p-4 sm:p-5 space-y-3.5"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="text-sm font-extrabold text-white truncate">
                                  {req.userIgn}
                                  <span className="font-[family-name:var(--font-mono)] text-xs font-normal text-[#A49EBD] ml-2">
                                    UID: {req.userUid || '—'}
                                  </span>
                                </p>
                                <p className="text-xs text-[#A49EBD] mt-0.5">
                                  {req.payMethod} · {formatMatchTime(req.createdAt)}
                                </p>
                              </div>

                              <div className="text-right shrink-0">
                                <p className="font-[family-name:var(--font-mono)] text-base font-extrabold text-[#C084FC] tabular-nums inline-flex items-center gap-1.5">
                                  <CoinIcon className="w-4 h-4" />
                                  <span>{req.amount.toLocaleString('en-IN')} Coins</span>
                                </p>
                                <p className="text-[11px] font-[family-name:var(--font-mono)] text-[#A49EBD] tabular-nums">
                                  Paid ₹{req.amount.toLocaleString('en-IN')}
                                </p>
                              </div>
                            </div>

                            {/* UTR & Status Row */}
                            <div className="rounded-xl bg-[#07060B] border border-[#261C3B] px-3.5 py-2.5 flex items-center justify-between gap-3">
                              <div className="inline-flex items-center gap-2 min-w-0">
                                <Hash className="w-4 h-4 text-[#C084FC] shrink-0" aria-hidden="true" />
                                <div className="min-w-0">
                                  <span className="block text-[10px] text-[#A49EBD]">
                                    12-Digit UTR / Ref No.
                                  </span>
                                  <span className="font-[family-name:var(--font-mono)] text-sm font-bold text-white tracking-wider tabular-nums select-all">
                                    {req.utr}
                                  </span>
                                </div>
                              </div>

                              <span
                                className={`text-xs font-bold shrink-0 ${
                                  isPending
                                    ? 'text-[#C084FC]'
                                    : isApproved
                                    ? 'text-white'
                                    : 'text-[#F0ABFC]'
                                }`}
                              >
                                {req.status}
                              </span>
                            </div>

                            {/* Admin Verify / Reject Actions */}
                            {isPending && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                                <button
                                  type="button"
                                  onClick={() => onApproveDeposit(req.id)}
                                  className="min-h-[44px] px-4 rounded-xl bg-[#9333EA] hover:bg-[#A855F7] text-white font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-[0_0_20px_rgba(147,51,234,0.3)]"
                                >
                                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                                  <span>Verify UTR &amp; Add {req.amount.toLocaleString('en-IN')} Coins</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onRejectDeposit(req.id)}
                                  className="min-h-[44px] px-4 rounded-xl border border-[#261C3B] hover:border-[#F0ABFC]/70 text-[#A49EBD] hover:text-[#F0ABFC] font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                                >
                                  <XCircle className="w-4 h-4" aria-hidden="true" />
                                  <span>Reject UTR</span>
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}

              {section === 'withdrawals' && (
                <>
                  {withdrawalTxs.length === 0 ? (
                    <div className="bg-[#0D0B14] border border-[#261C3B] rounded-2xl p-8 text-center space-y-2">
                      <ShieldAlert className="w-8 h-8 text-[#C084FC] mx-auto" aria-hidden="true" />
                      <p className="text-sm font-bold text-white">Koi Withdrawal Request Nahi</p>
                      <p className="text-xs text-[#A49EBD]">
                        Player withdrawal requests yahan verify karne ke liye dikhengi.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {withdrawalTxs.map((tx) => {
                        const isPending = tx.status === 'Pending';
                        return (
                          <div
                            key={tx.id}
                            className="bg-[#0D0B14] border border-[#261C3B] rounded-2xl p-4 sm:p-5 space-y-3"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-white truncate">{tx.text}</p>
                                <p className="text-xs text-[#A49EBD] mt-0.5">
                                  {formatMatchTime(tx.createdAt)} ·{' '}
                                  <span
                                    className={
                                      isPending
                                        ? 'text-[#C084FC] font-semibold'
                                        : tx.status === 'Rejected'
                                        ? 'text-[#F0ABFC] font-semibold'
                                        : 'text-white font-semibold'
                                    }
                                  >
                                    {tx.status}
                                  </span>
                                </p>
                              </div>
                              <span className="font-[family-name:var(--font-mono)] text-sm font-extrabold text-[#C084FC] tabular-nums shrink-0">
                                {tx.amt.replace('-', '')}
                              </span>
                            </div>

                            {isPending && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                                <button
                                  type="button"
                                  onClick={() => onApproveWithdrawal(tx.id)}
                                  className="min-h-[42px] px-4 rounded-xl bg-[#9333EA] hover:bg-[#A855F7] text-white font-bold text-xs inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                                >
                                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                                  <span>Mark Paid (Success)</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onRejectWithdrawal(tx.id)}
                                  className="min-h-[42px] px-4 rounded-xl border border-[#261C3B] hover:border-[#F0ABFC]/70 text-[#A49EBD] hover:text-[#F0ABFC] font-bold text-xs inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                                >
                                  <XCircle className="w-4 h-4" aria-hidden="true" />
                                  <span>Reject &amp; Refund</span>
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
