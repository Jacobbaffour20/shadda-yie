import Image from "next/image";
import ProductList from "@/components/ProductList";
import { getDatabase } from "@/db";
import { listProducts } from "@/db/catalogue";

export const dynamic = "force-dynamic";

const Homepage = async () => {
  const products = await listProducts(await getDatabase());

  return (
    <main className="mx-auto max-w-7xl px-4 pt-6 pb-20 sm:px-6">
      <h1 className="mb-12">
        <Image
          src="/featured.png"
          alt="Show your style."
          width={1728}
          height={576}
          priority
          sizes="(min-width: 1280px) 1232px, 100vw"
          className="h-auto w-full"
        />
      </h1>
      <ProductList products={products} />
    </main>
  );
};

export default Homepage;
