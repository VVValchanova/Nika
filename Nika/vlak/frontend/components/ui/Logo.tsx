/*
 * Logo — the „Нишка“ mark: one thread forms the letter N between two station dots.
 * The same path is exported as the favicon and PWA icon (scripts/icons/mark.svg).
 */
export function LogoMark({ size = 28 }: { size?: number }) {
  return <svg className="logo-mark" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
    <defs><linearGradient id="logo-thread" x1="0" y1="1" x2="1" y2="0">
      <stop offset="0" stopColor="var(--thread-1)"/><stop offset=".5" stopColor="var(--thread-2)"/><stop offset="1" stopColor="var(--thread-3)"/>
    </linearGradient></defs>
    <path d="M7 25V9.5c0-1.6 2-2.3 3-1L22 23.5c1 1.3 3 .6 3-1V7" fill="none" stroke="url(#logo-thread)" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"/>
    <circle cx="7" cy="25" r="3.2" fill="var(--text)"/><circle cx="25" cy="7" r="3.2" fill="var(--text)"/>
  </svg>;
}

export function Logo() {
  return <span className="logo"><LogoMark/><span className="logo-word">Nika</span></span>;
}
