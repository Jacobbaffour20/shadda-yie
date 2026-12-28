import Link from "next/link";

const NotFound = () => {
  return (
    <main className="mx-auto max-w-3xl px-4 pt-10 pb-20 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Page not found</h1>
      <p className="mt-4">This page doesn&apos;t exist, or the product is no longer sold.</p>
      <Link
        href="/#products"
        className="mt-6 inline-block rounded-full bg-brand px-6 py-3 font-medium hover:bg-brand-dark"
      >
        Shop all
      </Link>
    </main>
  );
};

export default NotFound;
