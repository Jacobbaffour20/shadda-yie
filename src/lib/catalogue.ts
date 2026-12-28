/** The most of one item, in one colour and size, that an order can contain. */
export const MAX_QUANTITY = 10;

export type Variant = { id: number; size: string; stock: number };

export type ProductColor = {
  id: number;
  name: string;
  /** Swatch colour. */
  hex: string;
  image: string;
  variants: Variant[];
};

export type Product = {
  id: number;
  name: string;
  category: string;
  /** Whole US cents, so that sums are exact. */
  priceCents: number;
  isHidden: boolean;
  colors: ProductColor[];
};
