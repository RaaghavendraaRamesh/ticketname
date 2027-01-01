export function Stats({ revenue, items }: { revenue: string; items: { label: string; value: string }[] }) {
  return (
    <dl className="grid grid-cols-3 gap-3 md:grid-cols-4">
      {[{ label: "Revenue", value: revenue }, ...items].map(({ label, value }) => (
        <div key={label} className="flex flex-col-reverse justify-end rounded-2xl bg-wash p-4 first:col-span-3 md:first:col-span-1">
          <dt className="text-sm font-semibold text-muted">{label}</dt>
          <dd className="display text-2xl whitespace-nowrap">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function SoldBar({ sold, capacity }: { sold: number; capacity: number }) {
  return (
    <div aria-hidden className="h-2 overflow-hidden rounded-full bg-line">
      <div className="h-full rounded-full bg-accent" style={{ width: `${(sold / capacity) * 100}%` }} />
    </div>
  );
}
