export type Category = "T-shirts" | "Hoodies" | "Shoes" | "Shirts";

export type ProductColor = {
  name: string;
  /** Swatch colour shown on the product card. */
  hex: string;
  image: string;
};

export type Product = {
  id: number;
  name: string;
  category: Category;
  /** Price in US dollars. */
  price: number;
  colors: [ProductColor, ...ProductColor[]];
};

export const categories: Category[] = ["T-shirts", "Hoodies", "Shoes", "Shirts"];

// TODO: names and prices are placeholders. Replace them with the real catalogue.
export const products: Product[] = [
  {
    id: 1,
    name: "Oversized Cotton Tee",
    category: "T-shirts",
    price: 29,
    colors: [
      { name: "Grey", hex: "#6e6c70", image: "/products/1g.png" },
      { name: "Green", hex: "#66735f", image: "/products/1gr.png" },
      { name: "Purple", hex: "#5f5680", image: "/products/1p.png" },
    ],
  },
  {
    id: 2,
    name: "Checked Hoodie",
    category: "Hoodies",
    price: 59,
    colors: [
      { name: "Grey", hex: "#7d7c78", image: "/products/2g.png" },
      { name: "Green", hex: "#6f8a63", image: "/products/2gr.png" },
    ],
  },
  {
    id: 3,
    name: "Colour Block Hoodie",
    category: "Hoodies",
    price: 65,
    colors: [
      { name: "Navy", hex: "#34435e", image: "/products/3b.png" },
      { name: "Black", hex: "#26262a", image: "/products/3bl.png" },
      { name: "Green", hex: "#1f5a45", image: "/products/3gr.png" },
    ],
  },
  {
    id: 4,
    name: "Relaxed Long Tee",
    category: "T-shirts",
    price: 32,
    colors: [
      { name: "Peach", hex: "#fba58c", image: "/products/4p.png" },
      { name: "Cream", hex: "#dfd9c3", image: "/products/4w.png" },
    ],
  },
  {
    id: 5,
    name: "Classic Pullover Hoodie",
    category: "Hoodies",
    price: 55,
    colors: [
      { name: "Charcoal", hex: "#45484f", image: "/products/5bl.png" },
      { name: "Orange", hex: "#f27a16", image: "/products/5o.png" },
      { name: "Red", hex: "#ee2424", image: "/products/5r.png" },
    ],
  },
  {
    id: 6,
    name: "Low-Top Court Sneakers",
    category: "Shoes",
    price: 110,
    colors: [
      { name: "Grey and blue", hex: "#8fa9cf", image: "/products/6g.png" },
      { name: "White and green", hex: "#1c4a45", image: "/products/6w.png" },
    ],
  },
  {
    id: 7,
    name: "Mesh Running Shoes",
    category: "Shoes",
    price: 85,
    colors: [
      { name: "Grey", hex: "#b4b4b0", image: "/products/7g.png" },
      { name: "Pink", hex: "#e58f92", image: "/products/7p.png" },
    ],
  },
  {
    id: 8,
    name: "Denim Overshirt",
    category: "Shirts",
    price: 69,
    colors: [
      { name: "Blue", hex: "#4d6c99", image: "/products/8b.png" },
      { name: "Green", hex: "#557571", image: "/products/8gr.png" },
    ],
  },
];

export const getProduct = (id: number) =>
  products.find((product) => product.id === id);

// TODO: placeholder sizes. Replace them with what is really in stock.
export const sizesFor = (product: Product): string[] =>
  product.category === "Shoes"
    ? ["US 7", "US 8", "US 9", "US 10", "US 11"]
    : ["S", "M", "L", "XL"];
