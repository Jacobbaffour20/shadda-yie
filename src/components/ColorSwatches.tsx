import type { Product, ProductColor } from "@/data/products";

type Props = {
  product: Product;
  value: ProductColor;
  onChange: (color: ProductColor) => void;
};

const ColorSwatches = ({ product, value, onChange }: Props) => {
  return (
    <div
      role="group"
      aria-label={`${product.name} colours`}
      className="-ml-1 flex"
    >
      {product.colors.map((option) => (
        <button
          key={option.name}
          type="button"
          title={option.name}
          aria-label={option.name}
          aria-pressed={option.name === value.name}
          onClick={() => onChange(option)}
          className="group cursor-pointer rounded-full p-1"
        >
          <span
            className="block size-6 rounded-full border-2 border-white ring-1 ring-neutral-300 group-aria-pressed:ring-2 group-aria-pressed:ring-ink"
            style={{ backgroundColor: option.hex }}
          />
        </button>
      ))}
    </div>
  );
};

export default ColorSwatches;
