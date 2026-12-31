import { useState, type PointerEvent } from "react";
import Image from "next/image";
import { GripVertical, Star, Trash2 } from "lucide-react";

type Drag = {
  pointer: number;
  from: number;
  to: number;
  start: number;
  step: number;
  offset: number;
};

const control = "grid h-11 min-w-0 place-items-center rounded-lg active:bg-[var(--primary-soft)] disabled:opacity-25";

export function PhotoOrder({ photos, disabled, move, replace, remove }: {
  photos: string[];
  disabled: boolean;
  move: (from: number, to: number) => void;
  replace: (index: number) => void;
  remove: (index: number) => void;
}) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const [announcement, setAnnouncement] = useState("");

  function reorder(from: number, to: number) {
    if (disabled || from === to) return;
    move(from, to);
    setAnnouncement(`Photo ${from + 1} déplacée en position ${to + 1}.`);
  }

  function start(event: PointerEvent<HTMLSpanElement>, from: number) {
    if (disabled || drag || photos.length < 2 || event.button !== 0 || !event.isPrimary) return;
    const list = event.currentTarget.closest("ol")!;
    const step = list.children[1].getBoundingClientRect().top - list.children[0].getBoundingClientRect().top;
    if (step <= 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({ pointer: event.pointerId, from, to: from, start: event.clientY, step, offset: 0 });
  }

  function update(event: PointerEvent<HTMLSpanElement>) {
    if (!drag || event.pointerId !== drag.pointer) return;
    const { from, start, step } = drag;
    const offset = Math.max(-from * step, Math.min(event.clientY - start, (photos.length - 1 - from) * step));
    setDrag({ ...drag, offset, to: from + Math.round(offset / step) });
  }

  function displacement(index: number) {
    if (!drag) return 0;
    if (index === drag.from) return drag.offset;
    if (index > drag.from && index <= drag.to) return -drag.step;
    if (index < drag.from && index >= drag.to) return drag.step;
    return 0;
  }

  return (
    <section className="space-y-2">
      <h3 className="text-sm font-semibold">Ordre des photos</h3>
      {photos.length > 1 && (
        <p className="text-xs leading-relaxed text-[var(--muted)]">
          Faites glisser la poignée à gauche ou touchez l’étoile pour choisir la photo principale.
        </p>
      )}
      <p className="sr-only" role="status">{announcement}</p>
      <ol className="grid gap-2" aria-label="Ordre des photos">
        {photos.map((src, index) => (
          <li
            key={src}
            style={{ transform: `translateY(${displacement(index)}px)` }}
            className={`relative grid grid-cols-[minmax(0,1fr)_minmax(44px,1.4fr)_repeat(2,minmax(0,1fr))] items-center rounded-xl border bg-[var(--surface)] p-1
              ${index === 0 ? "border-[var(--primary)]" : "border-[var(--border-soft)]"}
              ${drag?.from === index ? "z-10 shadow-xl ring-2 ring-[var(--primary)]" : drag ? "motion-safe:transition-transform" : ""}`}
          >
            <span
              aria-hidden="true"
              className={`grid h-12 select-none place-items-center text-[var(--muted)] ${photos.length > 1 ? "touch-none cursor-grab active:cursor-grabbing" : "invisible"}`}
              onPointerDown={event => start(event, index)}
              onPointerMove={update}
              onPointerUp={event => {
                if (drag?.pointer !== event.pointerId) return;
                reorder(drag.from, drag.to);
                setDrag(null);
              }}
              onLostPointerCapture={() => setDrag(null)}
              onPointerCancel={() => setDrag(null)}
            >
              <GripVertical size={22} />
            </span>
            <button type="button" disabled={disabled || !!drag} onClick={() => replace(index)}
              aria-label={`Remplacer la photo ${index + 1}`} className="relative mx-auto size-11">
              <Image src={src} alt="" fill draggable={false} sizes="44px" className="rounded-lg object-cover" />
              <span className="absolute -bottom-1 -left-1 grid size-5 place-items-center rounded-full bg-black text-xs font-bold text-white">{index + 1}</span>
            </button>
            <button type="button" disabled={disabled || !!drag} aria-pressed={index === 0}
              aria-label={`Définir la photo ${index + 1} comme principale`} title="Photo principale"
              className={`${control} aria-pressed:text-[var(--primary)]`} onClick={() => reorder(index, 0)}>
              <Star size={20} fill={index === 0 ? "currentColor" : "none"} />
            </button>
            <button type="button" disabled={disabled || !!drag} aria-label={`Supprimer la photo ${index + 1}`}
              className={`${control} text-[var(--primary)]`} onClick={() => remove(index)}>
              <Trash2 size={17} />
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
