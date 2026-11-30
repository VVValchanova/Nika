/** "nika" in Onest 750; the dot of the i is a signal-blue light. */
export function Wordmark({ size = "md" }: { size?: "md" | "lg" }) {
  return <span className={`wordmark wordmark-${size}`} aria-hidden="true">
    n<span className="wordmark-i">ı<i/></span>ka
  </span>;
}
