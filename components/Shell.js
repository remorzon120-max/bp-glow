'use client';
import { SessionProvider } from 'next-auth/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const I = {
  home: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  face: <><circle cx="12" cy="12" r="9" /><path d="M8.5 14.5s1.2 1.8 3.5 1.8 3.5-1.8 3.5-1.8M9 9.5h.01M15 9.5h.01" /></>,
  skin: <path d="M12 3s6 6.4 6 11a6 6 0 0 1-12 0c0-4.6 6-11 6-11z" />,
  fit: <path d="M6.5 6.5v11M17.5 6.5v11M3.5 9.5v5M20.5 9.5v5M6.5 12h11" />,
  food: <><path d="M4 11h16a8 8 0 0 1-16 0z" /><path d="M8 7c0-1.5 1-2 1-3M12 7c0-1.5 1-2 1-3M16 7c0-1.5 1-2 1-3" /></>,
  me: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" /></>,
};
const TABS = [['/', 'Home', 'home'], ['/face', 'Face', 'face'], ['/skincare', 'Skincare', 'skin'], ['/fitness', 'Fitness', 'fit'], ['/nutrition', 'Nutrition', 'food'], ['/profile', 'Profile', 'me']];
const BARE = ['/login', '/register', '/reset', '/onboarding'];

export const Icon = ({ n, size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{I[n]}</svg>
);

export default function Shell({ children }) {
  const path = usePathname();
  const bare = BARE.some((p) => path.startsWith(p));
  return (
    <SessionProvider>
      {bare ? children : <main className="app">{children}</main>}
      {!bare && (
        <>
          {path !== '/chat' && (
            <Link href="/chat" className="fab" aria-label="Open AI coach chat">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12z" /><path d="M9 11h6M9 14h4" /></svg>
            </Link>
          )}
          <nav className="nav" aria-label="Main">
            <svg width="0" height="0" style={{ position: 'absolute' }}><linearGradient id="ng" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8b7cf6" /><stop offset="1" stopColor="#5b8cff" /></linearGradient></svg>
            <ul>
              {TABS.map(([href, label, icon]) => (
                <li key={href}>
                  <Link href={href} className={(href === '/' ? path === '/' : path.startsWith(href)) ? 'on' : ''}>
                    <Icon n={icon} />{label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </>
      )}
    </SessionProvider>
  );
}
