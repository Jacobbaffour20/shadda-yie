/** The most of one item, in one colour and size, that an order can contain. */
export const MAX_QUANTITY = 10;

/** Always offered in the product form, even when no product uses them. */
const STANDARD_CATEGORIES = ["T-shirts", "Hoodies", "Shoes", "Shirts"];

/** The standard categories, then any others that products already use. */
export const listCategories = (products: { category: string }[]) => [
  ...new Set([...STANDARD_CATEGORIES, ...products.map(({ category }) => category)]),
];

/** Always offered in the product form, smallest first. */
export const STANDARD_SIZES = ["S", "M", "L", "XL", "2XL", "3XL"];

/** Where a size belongs in a list. Others, such as shoe sizes, come last in their own order. */
export const sizeRank = (size: string) => {
  const index = STANDARD_SIZES.indexOf(size);
  return index === -1 ? STANDARD_SIZES.length : index;
};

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
  /** Whole pesewas, so that sums are exact. */
  priceCents: number;
  isHidden: boolean;
  colors: ProductColor[];
};
