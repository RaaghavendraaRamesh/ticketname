"use client";

export default function ErrorPage() {
  return (
    <div role="alert" className="mx-auto max-w-md">
      <h1 className="text-3xl">This page did not load</h1>
      <p className="mt-2 mb-5 text-muted">Check your internet connection, then try again.</p>
      <button type="button" onClick={() => location.reload()} className="btn btn-primary w-full">Try again</button>
    </div>
  );
}
