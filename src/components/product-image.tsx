import Image from "next/image";
import { products as demoProducts, store } from "@/lib/catalog";
import styles from "./storefront.module.css";

export function ProductImage({ id, name, category, hasPhoto, large, decorative }: {
  id: string;
  name: string;
  category: string;
  hasPhoto: boolean;
  large?: boolean;
  decorative?: boolean;
}) {
  const hasDemoPhoto = store.demo && demoProducts.some((product) =>
    product.id === id && product.name === name && product.category === category,
  );
  const src = hasPhoto ? `/urun-fotografi/${id}` : hasDemoPhoto ? `/tasarim/demo-urun/${id}.webp` : null;
  if (!src && decorative) return null;
  if (!src) return <div className={styles.missingPhoto}>Fotoğraf hazırlanıyor</div>;

  return (
    <div className={styles.photoFrame}>
      <Image
        src={src}
        alt={decorative ? "" : hasPhoto ? name : `${name}, temsili ürün görseli`}
        fill
        preload={large}
        unoptimized={hasPhoto}
        sizes={large ? "(max-width: 760px) 100vw, 760px" : decorative ? "200px" : "(max-width: 820px) 45vw, 25vw"}
      />
    </div>
  );
}
