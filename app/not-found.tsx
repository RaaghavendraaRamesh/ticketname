import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-3xl">We could not find that</h1>
      <p className="mt-2 mb-5 text-muted">It may have just been sold, or it belongs to another account.</p>
      <Link href="/" className="btn btn-primary w-full">See all events</Link>
    </div>
  );
}
