import Image from "next/image";
import Link from "next/link";
import AdminHeader from "@/components/admin/AdminHeader";
import DeleteProduct from "@/components/admin/DeleteProduct";
import { primaryButton } from "@/components/admin/styles";
import { getDatabase } from "@/db";
import { listProducts } from "@/db/catalogue";
import { requireAdmin } from "@/lib/admin";
import { formatPrice } from "@/lib/format";

export const dynamic = "force-dynamic";

const ProductsPage = async () => {
  await requireAdmin();
  const products = await listProducts(await getDatabase(), { includeHidden: true });

  return (
    <>
      <AdminHeader title="Products" section="products">
        <Link href="/admin/products/new" className={primaryButton}>
          Add product
        </Link>
      </AdminHeader>
      {products.length === 0 && <p className="text-neutral-600">There are no products yet.</p>}
      <ul className="divide-y divide-neutral-200 border-y border-neutral-200">
        {products.map((product) => {
          const variants = product.colors.flatMap((color) => color.variants);
          const stock = variants.reduce((total, variant) => total + variant.stock, 0);
          const soldOut = variants.filter((variant) => variant.stock === 0).length;
          return (
            <li key={product.id} className="flex flex-wrap items-center">
              <Link
                href={`/admin/products/${product.id}`}
                className="flex min-w-0 flex-1 items-center gap-4 px-2 py-3 hover:bg-neutral-50"
              >
                <Image
                  src={product.colors[0].image}
                  alt=""
                  width={800}
                  height={1200}
                  sizes="48px"
                  className="h-18 w-12 shrink-0 rounded bg-neutral-100 object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {product.name}
                    {product.isHidden && (
                      <span className="ml-2 inline-block rounded-full bg-neutral-200 px-2.5 py-0.5 text-xs">
                        Hidden
                      </span>
                    )}
                  </p>
                  <p className="mt-1 text-sm text-neutral-600">
                    {product.category}, {stock} in stock
                    {soldOut > 0 && (
                      <span className="text-red-700">, {soldOut} sold out</span>
                    )}
                  </p>
                </div>
                <p className="tabular-nums">{formatPrice(product.priceCents)}</p>
              </Link>
              <DeleteProduct id={product.id} name={product.name} />
            </li>
          );
        })}
      </ul>
    </>
  );
};

export default ProductsPage;
