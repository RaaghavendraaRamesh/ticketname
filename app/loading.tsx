export default function Loading() {
  return (
    <div role="status" className="animate-pulse">
      <span className="sr-only">Loading…</span>
      <div className="h-9 w-2/3 rounded-lg bg-wash" />
      <div className="mt-6 aspect-5/4 max-w-xl rounded-2xl bg-wash" />
      <div className="mt-4 h-5 w-1/2 rounded bg-wash" />
      <div className="mt-3 h-5 w-1/3 rounded bg-wash" />
    </div>
  );
}
