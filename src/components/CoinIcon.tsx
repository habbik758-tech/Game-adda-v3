import { useState } from 'react';

interface CoinIconProps {
  className?: string;
  alt?: string;
}

export const COIN_IMAGE_SRC =
  '/assets/aistudio/file_00000000fc5481f5b3a09e04e9ba8bd3_1b769906.png';

export function CoinIcon({
  className = 'w-5 h-5',
  alt = 'Gamer Adda Coin',
}: CoinIconProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span
        aria-hidden="true"
        className={`${className} inline-flex items-center justify-center rounded-full bg-[#9333EA]/25 border border-[#A855F7] text-[#D8B4FE] font-[family-name:var(--font-mono)] text-[10px] font-bold shrink-0`}
      >
        GA
      </span>
    );
  }

  return (
    <img
      src={COIN_IMAGE_SRC}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} rounded-full object-cover bg-black shrink-0 select-none`}
    />
  );
}
