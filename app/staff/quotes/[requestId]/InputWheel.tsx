"use client";
import { useEffect, useRef } from "react";

const ITEM_H = 40;
const VISIBLE = 5; // odd number so one item sits in the middle

function Wheel({
  items,
  value,
  onChange,
}: {
  items: number[];
  value: number;
  onChange: (value: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Scroll to the current value on mount / when value changes externally
  useEffect(() => {
    const i = items.indexOf(value);
    if (ref.current && i >= 0) ref.current.scrollTop = i * ITEM_H;
  }, [value, items]);

  const handleScroll = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (!ref.current) return;
      const i = Math.round(ref.current.scrollTop / ITEM_H);
      const v = items[Math.max(0, Math.min(i, items.length - 1))];
      if (v !== value) onChange(v);
    }, 80); // wait for snap to settle
  };

  const pad = (ITEM_H * (VISIBLE - 1)) / 2;

  return (
    <div style={{ position: "relative", height: ITEM_H * VISIBLE, width: 70 }}>
      {/* selection band */}
      <div
        style={{
          position: "absolute",
          top: pad,
          height: ITEM_H,
          left: 0,
          right: 0,
          background: "rgba(120,120,128,0.15)",
          borderRadius: 8,
          pointerEvents: "none",
        }}
      />
      <div
        ref={ref}
        onScroll={handleScroll}
        style={{
          height: "100%",
          overflowY: "scroll",
          scrollSnapType: "y mandatory",
          paddingTop: pad,
          paddingBottom: pad,
          scrollbarWidth: "none",
          maskImage:
            "linear-gradient(transparent, black 35%, black 65%, transparent)",
          WebkitMaskImage:
            "linear-gradient(transparent, black 35%, black 65%, transparent)",
        }}
      >
        {items.map((item) => (
          <div
            key={item}
            style={{
              height: ITEM_H,
              lineHeight: `${ITEM_H}px`,
              textAlign: "center",
              scrollSnapAlign: "center",
              fontSize: 22,
              fontWeight: item === value ? 600 : 400,
            }}
          >
            {String(item).padStart(2, "0")}
          </div>
        ))}
      </div>
    </div>
  );
}

const HOURS = Array.from({ length: 12 }, (_, i) => i + 1);
const MINUTES = Array.from({ length: 12 }, (_, i) => 5 * i); // or step by 5

export default function TimePicker({
  hour,
  minute,
  onHourChange,
  onMinuteChange,
}: {
  hour: number;
  minute: number;
  onHourChange: (h: number) => void;
  onMinuteChange: (m: number) => void;
}) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <Wheel items={HOURS} value={hour} onChange={onHourChange} />
      <span style={{ fontSize: 22 }}>:</span>
      <Wheel items={MINUTES} value={minute} onChange={onMinuteChange} />
    </div>
  );
}
