"use client";

import Image from "next/image";
import { useRef, useState, type PointerEvent } from "react";
import styles from "./storefront.module.css";

export function ProductGallery({ name, photos }: { name: string; photos: { full: string; small: string }[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  const show = (next: number) => {
    const element = track.current;
    if (!element) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.scrollTo({ left: next * element.clientWidth, behavior: still ? "auto" : "smooth" });
  };
  const zoom = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.dataset.zoom = "";
    event.currentTarget.style.setProperty("--x", `${((event.clientX - box.left) / box.width) * 100}%`);
    event.currentTarget.style.setProperty("--y", `${((event.clientY - box.top) / box.height) * 100}%`);
  };

  return (
    <div className={styles.gallery}>
      <div className={styles.galleryStage}>
        <div
          className={styles.galleryTrack}
          ref={track}
          role="group"
          aria-label={`${name} fotoğrafları`}
          tabIndex={photos.length > 1 ? 0 : undefined}
          onScroll={(event) => setIndex(Math.round(event.currentTarget.scrollLeft / event.currentTarget.clientWidth))}
        >
          {photos.map((photo, position) => (
            <div className={styles.galleryItem} key={photo.full} onPointerMove={zoom} onPointerLeave={(event) => delete event.currentTarget.dataset.zoom}>
              <Image src={photo.full} alt={position === 0 ? name : `${name}, ${position + 1}. fotoğraf`} fill unoptimized preload={position === 0} loading={position === 0 ? undefined : "lazy"} />
            </div>
          ))}
        </div>
        {photos.length > 1 && (
          <>
            <button type="button" className={styles.galleryArrow} data-side="left" aria-label="Önceki fotoğraf" disabled={index === 0} onClick={() => show(index - 1)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg>
            </button>
            <button type="button" className={styles.galleryArrow} data-side="right" aria-label="Sonraki fotoğraf" disabled={index === photos.length - 1} onClick={() => show(index + 1)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
            </button>
          </>
        )}
      </div>
      {photos.length > 1 && (
        <div className={styles.galleryThumbs}>
          {photos.map((photo, position) => (
            <button type="button" key={photo.small} aria-label={`${position + 1}. fotoğrafı göster`} aria-current={position === index || undefined} onClick={() => show(position)}>
              <Image src={photo.small} alt="" width={64} height={64} unoptimized />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
