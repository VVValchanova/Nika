/* Kbd — a keyboard key, used for shortcuts in the admin tool and the command palette. */
export function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="kbd">{children}</kbd>;
}
