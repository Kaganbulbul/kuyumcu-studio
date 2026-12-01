import Image from "next/image";
import { products as demoProducts, store } from "@/lib/catalog";
import { productPhotoUrl } from "@/lib/photo-url";
import styles from "./storefront.module.css";

export function ProductImage({ id, name, category, photoIds, large, decorative, tile }: {
  id: string;
  name: string;
  category: string;
  photoIds: number[];
  large?: boolean;
  decorative?: boolean;
  tile?: boolean;
}) {
  const hasDemoPhoto = store.demo && demoProducts.some((product) =>
    product.id === id && product.name === name && product.category === category,
  );
  const hasPhoto = photoIds.length > 0;
  const src = hasPhoto ? productPhotoUrl(id, photoIds[0], tile ? "tile" : !large) : hasDemoPhoto ? `/tasarim/demo-urun/${id}.webp` : null;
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
        fetchPriority={tile ? "low" : undefined}
        sizes={large ? "(max-width: 760px) 100vw, 760px" : decorative ? "200px" : "(max-width: 820px) 45vw, 25vw"}
      />
    </div>
  );
}
