import AdminHeader from "@/components/admin/AdminHeader";
import ProductForm from "@/components/admin/ProductForm";
import { getDatabase } from "@/db";
import { listProducts } from "@/db/catalogue";
import { requireAdmin } from "@/lib/admin";
import { listCategories } from "@/lib/catalogue";

export const dynamic = "force-dynamic";

const NewProductPage = async () => {
  await requireAdmin();
  const products = await listProducts(await getDatabase(), { includeHidden: true });

  return (
    <>
      <AdminHeader title="Add product" section="products" />
      <ProductForm categories={listCategories(products)} />
    </>
  );
};

export default NewProductPage;
