"use client";

import { Plus, X } from "lucide-react";
import { useState, useTransition, type FormEvent } from "react";
import { saveEvent, type EventInput, type FormState } from "@/app/actions";
import { FormError } from "@/components/messages";
import { Poster, POSTERS, type PosterKey } from "@/components/poster";
import { CATEGORIES } from "@/lib/categories";
import { LAYOUTS, type LayoutKey } from "@/lib/layouts";

type TypeRow = EventInput["types"][number] & { key: string; sold?: number };

const newType = (): TypeRow => ({ key: crypto.randomUUID(), name: "", price: "", capacity: "" });

export function EventForm({ id, initial }: { id: string | null; initial?: Omit<EventInput, "types"> & { types: TypeRow[] } }) {
  const [types, setTypes] = useState<TypeRow[]>(initial?.types ?? [{ key: "first", name: "", price: "", capacity: "" }]);
  const [layout, setLayout] = useState(initial?.layout ?? null);
  const poster = initial?.poster ?? "skyline";
  const [state, setState] = useState<FormState>(null);
  const [pending, startTransition] = useTransition();

  const change = (key: string, values: Partial<TypeRow>) =>
    setTypes((rows) => rows.map((row) => (row.key === key ? { ...row, ...values } : row)));

  // A seating layout decides the ticket types: one for each level, with its own price.
  const chooseLayout = (key: string) => {
    setLayout(key || null);
    setTypes(
      key
        ? LAYOUTS[key as LayoutKey].tiers.map((name, i) => ({ key: `tier-${i + 1}`, tier: i + 1, name, price: "", capacity: "" }))
        : [newType()],
    );
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name)).trim();
    startTransition(async () => {
      setState(
        await saveEvent(id, {
          title: text("title"),
          artist: text("artist"),
          venue: text("venue"),
          description: text("description"),
          poster: text("poster"),
          category: text("category"),
          startsAt: text("startsAt"),
          layout,
          types: types.map(({ id, tier, name, price, capacity }) => ({ id, tier, name, price, capacity })),
        }).catch(() => ({ error: "No connection. Check your internet and try again." })),
      );
    });
  };

  return (
    <form onSubmit={submit} className="grid gap-5">
      <Field name="title" label="Event name" maxLength={80} defaultValue={initial?.title} />
      <Field name="artist" label="Artist or performers" maxLength={80} defaultValue={initial?.artist} />
      <div>
        <label htmlFor="category" className="label">Category</label>
        <select id="category" name="category" defaultValue={initial?.category} className="field">
          {Object.entries(CATEGORIES).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </div>
      {!id && (
        <div>
          <label htmlFor="layout" className="label">Seating</label>
          <select id="layout" value={layout ?? ""} onChange={(e) => chooseLayout(e.target.value)} className="field">
            <option value="">General admission, no seat numbers</option>
            {Object.entries(LAYOUTS).map(([key, { name }]) => <option key={key} value={key}>{name}, numbered seats</option>)}
          </select>
        </div>
      )}
      <Field key={layout} name="venue" label="Venue" maxLength={120} defaultValue={initial?.venue ?? (layout ? LAYOUTS[layout as LayoutKey].venue : "")} />
      <Field name="startsAt" label="Date and time (Malaysia time)" type="datetime-local" defaultValue={initial?.startsAt} />
      <div>
        <label htmlFor="description" className="label">Description</label>
        <textarea id="description" name="description" required rows={4} maxLength={2000} defaultValue={initial?.description} className="field" />
      </div>

      <fieldset>
        <legend className="label">Poster</legend>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(Object.keys(POSTERS) as PosterKey[]).map((key) => (
            <label key={key} className="cursor-pointer overflow-hidden rounded-xl border-2 border-line has-checked:border-accent">
              <div className="aspect-5/4"><Poster art={poster.split(":")[0] === key ? poster : key} /></div>
              <span className="flex min-h-11 items-center gap-2 px-3 text-sm font-semibold">
                <input type="radio" name="poster" value={poster.split(":")[0] === key ? poster : key} defaultChecked={poster.split(":")[0] === key} className="size-4 accent-accent" />
                {POSTERS[key].label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="grid gap-4">
        <legend className="display mb-3 text-xl">Ticket types</legend>
        {types.map((row, i) => (
          <div key={row.key} className="grid grid-cols-2 gap-3 rounded-2xl bg-wash p-4">
            <div className="col-span-2 flex items-end gap-2">
              <div className="grow">
                <label htmlFor={`name-${row.key}`} className="label">Name</label>
                <input id={`name-${row.key}`} required maxLength={40} value={row.name} onChange={(e) => change(row.key, { name: e.target.value })} className="field" />
              </div>
              {!row.id && !row.tier && types.length > 1 && (
                <button type="button" aria-label={`Remove ticket type ${i + 1}`} onClick={() => setTypes(types.filter((t) => t !== row))} className="grid size-12 place-items-center">
                  <X aria-hidden />
                </button>
              )}
            </div>
            <div>
              <label htmlFor={`price-${row.key}`} className="label">Price (RM)</label>
              <input id={`price-${row.key}`} required type="number" inputMode="decimal" min={1} max={100000} step="0.01" value={row.price} onChange={(e) => change(row.key, { price: e.target.value })} className="field" />
            </div>
            {row.tier ? (
              <p className="self-end pb-3 font-semibold">{row.capacity ? `${row.capacity} seats` : "Seats set by the layout"}</p>
            ) : <div>
              <label htmlFor={`capacity-${row.key}`} className="label">Capacity</label>
              <input id={`capacity-${row.key}`} required type="number" inputMode="numeric" min={row.sold || 1} max={100000} value={row.capacity} onChange={(e) => change(row.key, { capacity: e.target.value })} className="field" />
            </div>}
            {row.sold !== undefined && <p className="col-span-2 text-sm text-muted">{row.sold} sold. Tickets already sold keep their original price.</p>}
          </div>
        ))}
        {!layout && <button type="button" onClick={() => setTypes([...types, newType()])} className="btn btn-quiet"><Plus size={20} aria-hidden /> Add ticket type</button>}
      </fieldset>

      <FormError state={state} />
      <button disabled={pending} className="btn btn-primary min-h-14 text-lg">{pending ? "Saving…" : id ? "Save changes" : "Create event"}</button>
    </form>
  );
}

function Field({ name, label, ...input }: { name: string; label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={name} className="label">{label}</label>
      <input id={name} name={name} required {...input} className="field" />
    </div>
  );
}
