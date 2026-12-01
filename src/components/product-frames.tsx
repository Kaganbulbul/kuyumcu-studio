"use client";

import Image from "next/image";
import { useEffect, useState, type PointerEvent, type ReactNode } from "react";
import styles from "./storefront.module.css";

// Cover photo first. The other angles load only when a pointer reaches the card.
export function ProductFrames({ children, extra }: { children: ReactNode; extra: string[] }) {
  const [armed, setArmed] = useState(false);
  const [frame, setFrame] = useState(0);
  const [loaded, setLoaded] = useState<string[]>([]);
  const ready = extra.filter((src) => loaded.includes(src));

  useEffect(() => {
    if (!armed || ready.length === 0) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const first = setTimeout(() => setFrame(1), 0);
    const timer = still ? undefined : setInterval(() => setFrame((current) => (current + 1) % (ready.length + 1)), 1400);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [armed, ready.length]);

  const leave = () => {
    setArmed(false);
    setFrame(0);
  };
  const follow = (event: PointerEvent<HTMLSpanElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--x", `${((event.clientX - box.left) / box.width) * 100}%`);
    event.currentTarget.style.setProperty("--y", `${((event.clientY - box.top) / box.height) * 100}%`);
  };

  return (
    <span
      className={styles.frames}
      data-armed={armed || undefined}
      onPointerEnter={(event) => event.pointerType === "mouse" && setArmed(true)}
      onPointerLeave={leave}
      onPointerMove={(event) => event.pointerType === "mouse" && follow(event)}
    >
      <span className={styles.frame} data-shown={frame === 0 || undefined}>{children}</span>
      {armed && extra.map((src) => (
        <span className={styles.frame} key={src} data-shown={(frame > 0 && ready[frame - 1] === src) || undefined}>
          <Image src={src} alt="" fill unoptimized loading="eager" onLoad={() => setLoaded((list) => list.includes(src) ? list : [...list, src])} />
        </span>
      ))}
      {extra.length > 0 && (
        <span className={styles.frameDots} aria-hidden="true">
          {["cover", ...extra].map((src, index) => <i key={src} data-on={index === frame || undefined} />)}
        </span>
      )}
    </span>
  );
}
