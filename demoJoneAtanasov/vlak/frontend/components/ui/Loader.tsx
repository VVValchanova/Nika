/** Kinetic loader: a short train passing between two station dots. */
export function Loader({ label = "Зареждане" }: { label?: string }) {
  return <span className="loader" role="status" aria-label={label}><i/><b/><i/></span>;
}
