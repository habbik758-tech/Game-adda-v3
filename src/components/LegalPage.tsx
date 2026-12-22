import { ArrowLeft, FileText, ShieldCheck } from 'lucide-react';
import { BrandMark } from './BrandMark';

export type LegalPageType = 'terms' | 'privacy';

interface LegalPageProps {
  page: LegalPageType;
  onBack: () => void;
  onSwitchPage: (page: LegalPageType) => void;
}

const TERMS_SECTIONS = [
  {
    title: '1. Acceptance of Terms',
    body: 'By creating a GAMER ADDA account or participating in any match lobby, you confirm that you have read, understood, and agreed to these Terms & Conditions and our Privacy Policy.',
  },
  {
    title: '2. Age Requirement (18+)',
    body: 'You must be at least 18 years old to register for or participate in paid tournaments on GAMER ADDA. Users under 18 are not permitted to deposit funds, join paid entry lobbies, or withdraw winnings.',
  },
  {
    title: '3. Account & Free Fire UID Accuracy',
    body: 'You must provide a valid mobile number, accurate Free Fire In-Game Name (IGN), and valid 8–12 digit Free Fire UID. One player may operate only one account. Incorrect UIDs or impersonation may result in match disqualification without refund.',
  },
  {
    title: '4. Fair Play & Anti-Cheat Policy',
    body: 'Hacks, scripts, panels, emulators in mobile-only lobbies, teaming in solo matches, and abusive behavior are strictly prohibited. Organizers reserve the right to disqualify rule violators and forfeit match rewards.',
  },
  {
    title: '5. Gamer Adda Coins & Withdrawals',
    body: 'Tournament entries use Gamer Adda Coins. Deposit Coins are for match participation, while eligible Winning Coins can be requested for withdrawal according to displayed limits and verification checks.',
  },
  {
    title: '6. Room Credentials & Schedule',
    body: 'Room ID and Password are shared before the match starts. Players are responsible for joining on time. Unclaimed slots or missed lobbies after room start are not eligible for refunds.',
  },
  {
    title: '7. Platform Notice',
    body: 'GAMER ADDA is an independent esports tournament demo arena and is not affiliated with, endorsed by, or connected to Garena Free Fire.',
  },
];

const PRIVACY_SECTIONS = [
  {
    title: '1. Information We Collect',
    body: 'When you register on GAMER ADDA, we collect your mobile number, Free Fire In-Game Name (IGN), Free Fire UID, and your consent record showing that you accepted the Terms & Conditions and Privacy Policy along with the timestamp of agreement.',
  },
  {
    title: '2. How We Use Your Information',
    body: 'Your account details are used to verify your identity for match lobbies, display player rankings, process Gamer Adda Coins wallet records, share room credentials, and maintain proof of policy acceptance.',
  },
  {
    title: '3. Storage of Agreement Status',
    body: 'Your agreement status and registration timestamp are saved when you create your account and validated before registration completes.',
  },
  {
    title: '4. Data Sharing & Security',
    body: 'We do not sell your personal information. Your IGN and match performance may appear on tournament leaderboards and lobby participant lists. We take reasonable steps to protect stored account information.',
  },
  {
    title: '5. Age & Safety',
    body: 'Paid tournaments on GAMER ADDA are restricted to players aged 18 and above. If we learn that an account violates our age requirement, access to paid features may be suspended.',
  },
  {
    title: '6. Your Choices & Contact',
    body: 'You can update your profile details inside the app at any time. For privacy-related requests or questions about your data, reach out through GAMER ADDA support channels inside your Profile section.',
  },
];

export function LegalPage({ page, onBack, onSwitchPage }: LegalPageProps) {
  const isTerms = page === 'terms';
  const sections = isTerms ? TERMS_SECTIONS : PRIVACY_SECTIONS;

  return (
    <div className="relative min-h-screen bg-[#050507] text-white flex flex-col overflow-x-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_18%_18%,rgba(168,85,247,0.16),transparent_48%),radial-gradient(circle_at_85%_82%,rgba(147,51,234,0.12),transparent_45%)]"
      />

      <header className="sticky top-0 z-20 h-14 bg-[#050507]/90 backdrop-blur-md border-b border-[#261C3B]">
        <div className="max-w-3xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[40px] inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#C084FC] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Back</span>
          </button>

          <BrandMark size="sm" />
        </div>
      </header>

      <main className="relative flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <div className="bg-[#0D0B14] border border-[#261C3B] border-t-2 border-t-[#A855F7] rounded-2xl p-5 sm:p-8 space-y-6 shadow-[0_24px_60px_rgba(0,0,0,0.75)]">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-[#261C3B]">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#9333EA]/15 border border-[#A855F7]/35 flex items-center justify-center shrink-0">
                {isTerms ? (
                  <FileText className="w-5 h-5 text-[#C084FC]" aria-hidden="true" />
                ) : (
                  <ShieldCheck className="w-5 h-5 text-[#C084FC]" aria-hidden="true" />
                )}
              </div>
              <div>
                <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                  {isTerms ? 'Terms & Conditions' : 'Privacy Policy'}
                </h1>
                <p className="text-xs text-[#A49EBD] mt-0.5">
                  GAMER ADDA · Last updated: December 2026
                </p>
              </div>
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-[#07060B] border border-[#261C3B] rounded-xl self-start sm:self-auto">
              <button
                type="button"
                onClick={() => onSwitchPage('terms')}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  isTerms
                    ? 'bg-[#9333EA] text-white'
                    : 'text-[#A49EBD] hover:text-white'
                }`}
              >
                Terms
              </button>
              <button
                type="button"
                onClick={() => onSwitchPage('privacy')}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  !isTerms
                    ? 'bg-[#9333EA] text-white'
                    : 'text-[#A49EBD] hover:text-white'
                }`}
              >
                Privacy
              </button>
            </div>
          </div>

          <div className="space-y-5">
            {sections.map((section) => (
              <section key={section.title} className="space-y-1.5">
                <h2 className="text-sm sm:text-base font-bold text-white">
                  {section.title}
                </h2>
                <p className="text-xs sm:text-sm text-[#A49EBD] leading-relaxed">
                  {section.body}
                </p>
              </section>
            ))}
          </div>

          <div className="pt-4 border-t border-[#261C3B] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <p className="text-xs text-[#A49EBD]">
              18+ required for paid tournaments.
            </p>
            <button
              type="button"
              onClick={onBack}
              className="min-h-[44px] px-5 rounded-xl bg-[#9333EA] hover:bg-[#A855F7] text-white text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              Return to Sign Up
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
