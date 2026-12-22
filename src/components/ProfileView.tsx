import { useState } from 'react';
import {
  ChevronRight,
  Edit3,
  ExternalLink,
  LogOut,
  MessageCircle,
  Phone,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { SUPPORT_NUMBER } from '../data/tournaments';
import type { UserProfile } from '../types';

interface ProfileViewProps {
  user: UserProfile;
  pendingAdminCount: number;
  onEditProfile: () => void;
  onOpenRules: () => void;
  onOpenAdmin: () => void;
  onLogout: () => void;
}

const SUPPORT_TOPICS = [
  { id: 'deposit', label: 'Deposit / UTR' },
  { id: 'room', label: 'Room ID & Pass' },
  { id: 'withdraw', label: 'Withdrawal' },
] as const;

export function ProfileView({
  user,
  pendingAdminCount,
  onEditProfile,
  onOpenRules,
  onOpenAdmin,
  onLogout,
}: ProfileViewProps) {
  const [selectedTopic, setSelectedTopic] = useState<(typeof SUPPORT_TOPICS)[number]['id']>('deposit');

  const activeTopicLabel =
    SUPPORT_TOPICS.find((t) => t.id === selectedTopic)?.label ?? 'General';

  const whatsappUrl = `https://wa.me/${SUPPORT_NUMBER}?text=${encodeURIComponent(
    `Help chahiye (${activeTopicLabel}). IGN: ${user.gameName || user.ign} | UID: ${user.uid}`
  )}`;

  const initials = (user.gameName || user.ign).slice(0, 2).toUpperCase();

  return (
    <section className="space-y-5">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
          Player Profile &amp; Support
        </h1>
        <p className="text-xs sm:text-sm text-[#A49EBD]">
          Aapka Gamer Adda Player ID Pass, match rules aur instant support desk.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        {/* Esports Player ID Pass */}
        <div className="bg-[#0D0B14] border border-[#261C3B] rounded-2xl p-5 space-y-5">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#261C3B]">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-xl bg-[#9333EA]/20 border border-[#A855F7]/50 flex items-center justify-center font-[family-name:var(--font-display)] text-lg font-extrabold text-[#C084FC] shrink-0">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-wider font-semibold text-[#C084FC]">
                  Gamer Adda Pass
                </p>
                <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-white truncate">
                  {user.ign}
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={onEditProfile}
              className="min-h-[36px] px-3 rounded-xl border border-[#261C3B] hover:border-[#A855F7]/70 text-xs font-bold text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              <Edit3 className="w-3.5 h-3.5 text-[#C084FC]" aria-hidden="true" />
              <span>Edit</span>
            </button>
          </div>

          {/* Free Fire UID Box */}
          <div className="rounded-xl bg-[#07060B] border border-[#261C3B] px-3.5 py-3">
            <p className="text-[11px] text-[#A49EBD]">Free Fire UID · Game Name</p>
            <p className="font-[family-name:var(--font-mono)] text-base font-bold text-white tabular-nums truncate mt-0.5 select-all">
              {user.uid}
              <span className="font-sans text-xs font-semibold text-[#C084FC] ml-2">
                ({user.gameName || user.ign})
              </span>
            </p>
          </div>

          {/* Contact Grid */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-[#07060B] border border-[#261C3B] p-3 min-w-0">
              <p className="text-[11px] text-[#A49EBD] inline-flex items-center gap-1.5">
                <MessageCircle className="w-3.5 h-3.5 text-[#C084FC]" aria-hidden="true" />
                <span>WhatsApp</span>
              </p>
              <p className="font-[family-name:var(--font-mono)] text-sm font-bold text-white tabular-nums truncate mt-1 select-all">
                {user.wa}
              </p>
            </div>
            <div className="rounded-xl bg-[#07060B] border border-[#261C3B] p-3 min-w-0">
              <p className="text-[11px] text-[#A49EBD] inline-flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#C084FC]" aria-hidden="true" />
                <span>Mobile</span>
              </p>
              <p className="font-[family-name:var(--font-mono)] text-sm font-bold text-white tabular-nums truncate mt-1 select-all">
                {user.phone}
              </p>
            </div>
          </div>
        </div>

        {/* Instant Support Desk & Rules */}
        <div className="bg-[#0D0B14] border border-[#261C3B] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-white">
              Support Desk
            </h2>
            <span className="text-xs font-[family-name:var(--font-mono)] text-[#A49EBD] tabular-nums select-all">
              +{SUPPORT_NUMBER}
            </span>
          </div>

          {/* Quick Help Topic Selector */}
          <div className="space-y-2">
            <p className="text-xs text-[#A49EBD]">Kis topic par help chahiye?</p>
            <div className="grid grid-cols-3 gap-2">
              {SUPPORT_TOPICS.map((topic) => {
                const active = selectedTopic === topic.id;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => setSelectedTopic(topic.id)}
                    className={`min-h-[38px] px-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer truncate ${
                      active
                        ? 'bg-[#9333EA]/20 border-[#A855F7] text-white'
                        : 'bg-[#07060B] border-[#261C3B] text-[#A49EBD] hover:text-white'
                    }`}
                  >
                    {topic.label}
                  </button>
                );
              })}
            </div>
          </div>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[46px] rounded-xl bg-[#9333EA] hover:bg-[#A855F7] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap shadow-[0_0_20px_rgba(147,51,234,0.3)]"
          >
            <span>WhatsApp Support ({activeTopicLabel})</span>
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
          </a>

          {/* Rules & Logout */}
          <div className="pt-2 border-t border-[#261C3B] space-y-2.5">
            <button
              type="button"
              onClick={onOpenRules}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#07060B] border border-[#261C3B] hover:border-[#A855F7]/70 text-white font-bold text-sm flex items-center justify-between transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#C084FC]" aria-hidden="true" />
                <span>Rules &amp; Regulations</span>
              </span>
              <ChevronRight className="w-4 h-4 text-[#A49EBD]" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onOpenAdmin}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#07060B] border border-[#261C3B] hover:border-[#A855F7]/70 text-white font-bold text-sm flex items-center justify-between transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#C084FC]" aria-hidden="true" />
                <span>Admin Panel</span>
              </span>
              <span className="inline-flex items-center gap-2">
                {pendingAdminCount > 0 && (
                  <span className="font-[family-name:var(--font-mono)] text-xs font-bold text-[#C084FC] tabular-nums">
                    {pendingAdminCount} Pending
                  </span>
                )}
                <ChevronRight className="w-4 h-4 text-[#A49EBD]" aria-hidden="true" />
              </span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#261C3B] hover:border-[#C084FC]/70 text-[#A49EBD] hover:text-[#C084FC] font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
