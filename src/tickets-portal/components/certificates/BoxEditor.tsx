'use client';

import { useRef } from 'react';
import type { Box } from '@/tickets-portal/types/certificates';

const MIN_SIZE = 0.03;
const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

/** One draggable, resizable box over the template image. Values are fractions. */
export function BoxOverlay({
  label,
  box,
  onChange,
  children,
}: {
  label: string;
  box: Box;
  onChange: (box: Box) => void;
  children: React.ReactNode;
}) {
  const start = useRef<{ x: number; y: number; box: Box; resize: boolean; parent: DOMRect } | null>(null);

  function down(event: React.PointerEvent<HTMLElement>, resize: boolean) {
    const parent = event.currentTarget.closest('[data-canvas]')?.getBoundingClientRect();
    if (!parent) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    start.current = { x: event.clientX, y: event.clientY, box, resize, parent };
  }

  function move(event: React.PointerEvent<HTMLElement>) {
    const from = start.current;
    if (!from) return;
    event.stopPropagation();
    const dx = (event.clientX - from.x) / from.parent.width;
    const dy = (event.clientY - from.y) / from.parent.height;
    const b = from.box;
    onChange(
      from.resize
        ? { ...b, width: clamp(b.width + dx, MIN_SIZE, 1 - b.x), height: clamp(b.height + dy, MIN_SIZE, 1 - b.y) }
        : { ...b, x: clamp(b.x + dx, 0, 1 - b.width), y: clamp(b.y + dy, 0, 1 - b.height) },
    );
  }

  const end = () => {
    start.current = null;
  };
  const percent = (value: number) => `${value * 100}%`;

  return (
    <div
      onPointerDown={(event) => down(event, false)}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      className="absolute cursor-move touch-none border-2 border-dashed border-sky-600 bg-sky-500/10"
      style={{ left: percent(box.x), top: percent(box.y), width: percent(box.width), height: percent(box.height) }}
    >
      <span className="absolute -top-5 left-0 whitespace-nowrap rounded bg-sky-700 px-1 text-[11px] text-white">{label}</span>
      <div className="flex h-full w-full items-center justify-center overflow-hidden">{children}</div>
      <span
        aria-hidden
        onPointerDown={(event) => down(event, true)}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
        className="absolute -bottom-2 -right-2 h-4 w-4 cursor-nwse-resize touch-none rounded-sm bg-sky-700"
      />
    </div>
  );
}

const FIELDS = [
  ['x', 'Left'],
  ['y', 'Top'],
  ['width', 'Width'],
  ['height', 'Height'],
] as const;

/** Keyboard route to the same values, in percent. */
export function BoxFields({ label, box, onChange }: { label: string; box: Box; onChange: (box: Box) => void }) {
  return (
    <fieldset className="rounded-md border border-stone-200 p-3">
      <legend className="px-1 text-[13px] font-medium text-stone-700">{label} (%)</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {FIELDS.map(([key, text]) => (
          <label key={key} className="text-[12px] text-stone-500">
            {text}
            <input
              type="number"
              min={0}
              max={100}
              step="any"
              value={Math.round(box[key] * 1000) / 10}
              onChange={(event) => {
                const value = Number(event.target.value);
                if (Number.isFinite(value)) onChange({ ...box, [key]: clamp(value / 100, 0, 1) });
              }}
              className="mt-1 w-full rounded-md border border-stone-200 px-2 py-1 text-[14px] text-stone-900"
            />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
