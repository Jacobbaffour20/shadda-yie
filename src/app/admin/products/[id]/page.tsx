import { notFound } from "next/navigation";
import AdminHeader from "@/components/admin/AdminHeader";
import ProductForm from "@/components/admin/ProductForm";
import { getDatabase } from "@/db";
import { listProducts } from "@/db/catalogue";
import { requireAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

const EditProductPage = async ({ params }: { params: Promise<{ id: string }> }) => {
  await requireAdmin();
  const { id } = await params;
  const products = await listProducts(await getDatabase(), { includeHidden: true });
  const product = products.find((option) => String(option.id) === id);
  if (!product) notFound();

  return (
    <>
      <AdminHeader title={product.name} section="products" />
      <ProductForm
        product={product}
        categories={[...new Set(products.map(({ category }) => category))]}
      />
    </>
  );
};

export default EditProductPage;
