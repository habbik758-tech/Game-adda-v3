import { useCallback, useEffect, useState } from 'react';
import {
  createInitialMatches,
  ensureUpcomingMatches,
} from '../data/tournaments';
import type {
  CoinBucket,
  DepositRequest,
  TournamentMatch,
  TransactionKind,
  TransactionStatus,
  UserProfile,
  WalletTransaction,
} from '../types';

const STORAGE_KEY = 'battlezone_coins_state_v8';
const PREV_V7_KEY = 'battlezone_coins_state_v7';
const LEGACY_KEYS = [
  'battlezone_coins_state_v6',
  'battlezone_coins_state_v5',
  'battlezone_coins_state_v4',
  'battlezone_coins_state_v3',
  'battlezone_coins_state_v2',
  'battlezone_demo_state_v1',
];

interface PersistedState {
  matches: TournamentMatch[];
  user: UserProfile | null;
  depositCoins: number;
  winningCoins: number;
  joinedIds: Record<string, boolean>;
  joinedPositions: Record<string, number>;
  extraSlots: Record<string, number>;
  transactions: WalletTransaction[];
  depositRequests: DepositRequest[];
}

function getDefaultState(user: UserProfile | null = null): PersistedState {
  const now = Date.now();
  return {
    matches: createInitialMatches(now),
    user,
    depositCoins: 0,
    winningCoins: 0,
    joinedIds: { m1: true, m6: true },
    joinedPositions: { m1: 12, m6: 24 },
    extraSlots: {},
    transactions: [],
    depositRequests: [],
  };
}

function migrateUserFromLegacy(): UserProfile | null {
  for (const key of LEGACY_KEYS) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as { user?: UserProfile | null };
      if (parsed.user) {
        return {
          ...parsed.user,
          gameName: parsed.user.gameName || parsed.user.ign,
        };
      }
    } catch {
      // Ignore malformed legacy storage
    }
  }
  return null;
}

function loadState(): PersistedState {
  const now = Date.now();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const v7Raw = localStorage.getItem(PREV_V7_KEY);
      if (v7Raw) {
        const v7 = JSON.parse(v7Raw) as Partial<PersistedState>;
        const baseMatches =
          Array.isArray(v7.matches) && v7.matches.length > 0
            ? v7.matches
            : createInitialMatches(now);
        const filteredTx = Array.isArray(v7.transactions)
          ? v7.transactions.filter((tx) => tx.id !== 'tx-winning-75m')
          : [];
        return {
          matches: ensureUpcomingMatches(baseMatches, now),
          user: v7.user
            ? { ...v7.user, gameName: v7.user.gameName || v7.user.ign }
            : null,
          depositCoins:
            typeof v7.depositCoins === 'number' ? Math.max(0, v7.depositCoins) : 0,
          winningCoins: 0,
          joinedIds: v7.joinedIds ?? { m1: true, m6: true },
          joinedPositions: { m1: 12, m6: 24 },
          extraSlots: v7.extraSlots ?? {},
          transactions: filteredTx,
          depositRequests: [],
        };
      }
      return getDefaultState(migrateUserFromLegacy());
    }

    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const rawMatches =
      Array.isArray(parsed.matches) && parsed.matches.length > 0
        ? parsed.matches
        : createInitialMatches(now);
    const baseMatches = rawMatches.map((m) =>
      m.id === 'm6' && m.userKills === 6 && (m.userWonCoins ?? 0) === 0
        ? { ...m, userKills: 0 }
        : m
    );

    return {
      matches: ensureUpcomingMatches(baseMatches, now),
      user: parsed.user
        ? { ...parsed.user, gameName: parsed.user.gameName || parsed.user.ign }
        : null,
      depositCoins:
        typeof parsed.depositCoins === 'number' ? Math.max(0, parsed.depositCoins) : 0,
      winningCoins:
        typeof parsed.winningCoins === 'number' ? Math.max(0, parsed.winningCoins) : 0,
      joinedIds: parsed.joinedIds ?? { m1: true, m6: true },
      joinedPositions: parsed.joinedPositions ?? { m1: 12, m6: 24 },
      extraSlots: parsed.extraSlots ?? {},
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      depositRequests: Array.isArray(parsed.depositRequests) ? parsed.depositRequests : [],
    };
  } catch {
    return getDefaultState();
  }
}

export function useBattleZoneState() {
  const [state, setState] = useState<PersistedState>(loadState);
  const [now, setNow] = useState(() => Date.now());
  const [toast, setToast] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    const syncNow = () => {
      const current = Date.now();
      setNow(current);
      setState((prev) => {
        const nextMatches = ensureUpcomingMatches(prev.matches, current);
        return nextMatches === prev.matches
          ? prev
          : { ...prev, matches: nextMatches };
      });
    };

    const timer = window.setInterval(syncNow, 1000);
    window.addEventListener('focus', syncNow);
    document.addEventListener('visibilitychange', syncNow);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', syncNow);
      document.removeEventListener('visibilitychange', syncNow);
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const matches: TournamentMatch[] = state.matches;
  const totalCoins = state.depositCoins + state.winningCoins;

  const getFilledSlots = useCallback(
    (match: TournamentMatch) => match.filled + (state.extraSlots[match.id] || 0),
    [state.extraSlots]
  );

  const pushTransaction = (
    prev: PersistedState,
    kind: TransactionKind,
    text: string,
    amt: string,
    status: TransactionStatus = 'Success',
    coinBucket?: CoinBucket
  ): WalletTransaction[] => [
    {
      id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      kind,
      text,
      amt,
      status,
      createdAt: Date.now(),
      coinBucket,
    },
    ...prev.transactions,
  ];

  const login = useCallback((profile: UserProfile) => {
    setState((prev) => ({ ...prev, user: profile }));
  }, []);

  const logout = useCallback(() => {
    setState((prev) => ({ ...prev, user: null }));
  }, []);

  const updateProfile = useCallback(
    (ign: string, uid: string, gameName: string, wa: string, phone: string): string | null => {
      if (
        !ign.trim() ||
        !/^\d{8,12}$/.test(uid) ||
        !gameName.trim() ||
        !/^\d{10}$/.test(wa) ||
        !/^\d{10}$/.test(phone)
      ) {
        return 'IGN, 8 se 12 digit UID, Game Name aur 10 digit WhatsApp aur Mobile number likhein.';
      }
      setState((prev) =>
        prev.user
          ? {
              ...prev,
              user: {
                ...prev.user,
                ign: ign.trim(),
                uid,
                gameName: gameName.trim(),
                wa,
                phone,
              },
            }
          : prev
      );
      setToast('Profile save ho gayi.');
      return null;
    },
    []
  );

  const joinMatch = useCallback(
    (match: TournamentMatch, position?: number): { ok: boolean; err?: string } => {
      const currentNow = Date.now();
      const filled = getFilledSlots(match);
      if (state.joinedIds[match.id] || match.winner || currentNow >= match.at || filled >= match.slots) {
        setToast('Is match me ab join nahi ho sakta.');
        return { ok: true };
      }

      if (totalCoins < match.coins) {
        return { ok: false, err: 'Coins kam hain. Wallet se coins deposit karein.' };
      }

      setState((prev) => {
        const fromDeposit = Math.min(prev.depositCoins, match.coins);
        const fromWinning = match.coins - fromDeposit;
        const coinBucket: CoinBucket =
          fromDeposit > 0 && fromWinning > 0
            ? 'Deposit + Winning'
            : fromDeposit > 0
            ? 'Deposit'
            : 'Winning';

        return {
          ...prev,
          depositCoins: prev.depositCoins - fromDeposit,
          winningCoins: prev.winningCoins - fromWinning,
          joinedIds: { ...prev.joinedIds, [match.id]: true },
          joinedPositions:
            typeof position === 'number'
              ? { ...prev.joinedPositions, [match.id]: position }
              : prev.joinedPositions,
          extraSlots: { ...prev.extraSlots, [match.id]: (prev.extraSlots[match.id] || 0) + 1 },
          transactions: pushTransaction(
            prev,
            'Debit',
            `Entry: ${match.title}${typeof position === 'number' ? ` (#${position})` : ''}`,
            `-${match.coins.toLocaleString('en-IN')} Coins`,
            'Success',
            coinBucket
          ),
        };
      });

      setToast(
        typeof position === 'number'
          ? `Position #${position} booked! "My Matches" me dekhein.`
          : 'Join ho gaya! "My Matches" me dekhein.'
      );
      return { ok: true };
    },
    [getFilledSlots, state.joinedIds, totalCoins]
  );

  const submitDepositRequest = useCallback(
    (
      coinsAmount: number,
      payMethod: 'GPay' | 'PhonePe' | 'FamPay',
      utr: string
    ): { ok: boolean; err?: string } => {
      if (!Number.isInteger(coinsAmount) || coinsAmount < 1 || coinsAmount > 50000) {
        return { ok: false, err: '1 se 50,000 Coins tak deposit karein.' };
      }
      if (!/^\d{12}$/.test(utr)) {
        return { ok: false, err: '12 digit ka sahi UTR number likhein.' };
      }
      const duplicate = state.depositRequests.some(
        (req) => req.utr === utr && req.status !== 'Rejected'
      );
      if (duplicate) {
        return { ok: false, err: 'Ye UTR number pehle hi submit ho chuka hai.' };
      }

      const nowMs = Date.now();
      const txId = `tx-${nowMs}-${Math.random().toString(36).slice(2, 7)}`;
      const reqId = `dep-${nowMs}-${Math.random().toString(36).slice(2, 6)}`;

      setState((prev) => {
        const newRequest: DepositRequest = {
          id: reqId,
          txId,
          userIgn: prev.user?.gameName || prev.user?.ign || 'Player',
          userUid: prev.user?.uid || '',
          userPhone: prev.user?.phone || '',
          amount: coinsAmount,
          payMethod,
          utr,
          status: 'Pending',
          createdAt: nowMs,
        };
        const pendingTx: WalletTransaction = {
          id: txId,
          kind: 'Credit',
          text: `Deposit Request (${payMethod} · UTR ${utr})`,
          amt: `+${coinsAmount.toLocaleString('en-IN')} Coins`,
          status: 'Pending',
          createdAt: nowMs,
          coinBucket: 'Deposit',
        };
        return {
          ...prev,
          depositRequests: [newRequest, ...prev.depositRequests],
          transactions: [pendingTx, ...prev.transactions],
        };
      });

      setToast('UTR request Admin Panel me bhej di gayi. Verify hone par Coins add honge.');
      return { ok: true };
    },
    [state.depositRequests]
  );

  const approveDepositRequest = useCallback(
    (requestId: string) => {
      const target = state.depositRequests.find(
        (r) => r.id === requestId && r.status === 'Pending'
      );
      if (!target) return;

      setState((prev) => {
        const currentTarget = prev.depositRequests.find(
          (r) => r.id === requestId && r.status === 'Pending'
        );
        if (!currentTarget) return prev;

        return {
          ...prev,
          depositCoins: prev.depositCoins + currentTarget.amount,
          depositRequests: prev.depositRequests.map((r) =>
            r.id === requestId ? { ...r, status: 'Approved' } : r
          ),
          transactions: prev.transactions.map((tx) =>
            tx.id === currentTarget.txId
              ? {
                  ...tx,
                  status: 'Success',
                  text: `Deposit Coins (${currentTarget.payMethod} · UTR ${currentTarget.utr})`,
                }
              : tx
          ),
        };
      });

      setToast(
        `UTR ${target.utr} verified! ${target.amount.toLocaleString('en-IN')} Coins add ho gaye.`
      );
    },
    [state.depositRequests]
  );

  const rejectDepositRequest = useCallback(
    (requestId: string) => {
      const target = state.depositRequests.find(
        (r) => r.id === requestId && r.status === 'Pending'
      );
      if (!target) return;

      setState((prev) => {
        const currentTarget = prev.depositRequests.find(
          (r) => r.id === requestId && r.status === 'Pending'
        );
        if (!currentTarget) return prev;

        return {
          ...prev,
          depositRequests: prev.depositRequests.map((r) =>
            r.id === requestId ? { ...r, status: 'Rejected' } : r
          ),
          transactions: prev.transactions.map((tx) =>
            tx.id === currentTarget.txId
              ? {
                  ...tx,
                  status: 'Rejected',
                  text: `Deposit Rejected (${currentTarget.payMethod} · UTR ${currentTarget.utr})`,
                }
              : tx
          ),
        };
      });

      setToast(`UTR ${target.utr} deposit request reject kar di gayi.`);
    },
    [state.depositRequests]
  );

  const approveWithdrawalTx = useCallback((txId: string) => {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.map((tx) =>
        tx.id === txId && tx.status === 'Pending' ? { ...tx, status: 'Success' } : tx
      ),
    }));
    setToast('Withdrawal request approve ho gayi.');
  }, []);

  const rejectWithdrawalTx = useCallback((txId: string) => {
    setState((prev) => {
      const target = prev.transactions.find(
        (tx) => tx.id === txId && tx.kind === 'Debit' && tx.status === 'Pending'
      );
      if (!target) return prev;
      const refundAmt = Number(target.amt.replace(/[^\d]/g, '')) || 0;
      return {
        ...prev,
        winningCoins: prev.winningCoins + refundAmt,
        transactions: prev.transactions.map((tx) =>
          tx.id === txId ? { ...tx, status: 'Rejected' } : tx
        ),
      };
    });
    setToast('Withdrawal reject karke Winning Coins wapas add kar diye gaye.');
  }, []);

  const redeemCoins = useCallback(
    (amountStr: string, via: string, upi: string): string | null => {
      const amount = Number(amountStr);
      const channel = via || 'UPI';
      if (!Number.isInteger(amount) || amount < 100) {
        return 'Kam se kam 100 Winning Coins withdrawal kar sakte hain.';
      }
      if (amount > state.winningCoins) {
        return `Sirf Winning Coins withdrawal ho sakte hain. Winning balance: ${state.winningCoins.toLocaleString('en-IN')} Coins.`;
      }
      if (channel === 'UPI' && !/^[\w.-]+@\w+$/.test(upi || '')) {
        return 'Sahi UPI ID likhein, jaise naam@bank.';
      }
      setState((prev) => ({
        ...prev,
        winningCoins: prev.winningCoins - amount,
        transactions: pushTransaction(
          prev,
          'Debit',
          `Withdrawal (${channel})`,
          `-${amount.toLocaleString('en-IN')} Coins`,
          'Pending',
          'Winning'
        ),
      }));
      setToast(`₹${amount.toLocaleString('en-IN')} withdrawal request bhej di gayi.`);
      return null;
    },
    [state.winningCoins]
  );

  return {
    user: state.user,
    coins: totalCoins,
    depositCoins: state.depositCoins,
    winningCoins: state.winningCoins,
    joinedIds: state.joinedIds,
    joinedPositions: state.joinedPositions,
    transactions: state.transactions,
    depositRequests: state.depositRequests,
    matches,
    now,
    toast,
    setToast,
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
  };
}
