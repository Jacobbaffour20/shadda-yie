import Image from "next/image";
import Link from "next/link";
import CartLink from "@/components/CartLink";

const Navbar = () => {
  return (
    <header className="sticky top-0 z-10 border-b border-neutral-200 bg-white">
      <nav
        aria-label="Main"
        className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6"
      >
        <Link href="/" className="flex items-center gap-2">
          <Image src="/logo.png" alt="" width={36} height={36} />
          <span className="text-lg font-semibold tracking-tight">Shadda Yie</span>
        </Link>
        <div className="flex items-center gap-2">
          <CartLink />
          <Link
            href="/#products"
            className="rounded-full bg-brand px-4 py-2 text-sm font-medium hover:bg-brand-dark"
          >
            Shop all
          </Link>
        </div>
      </nav>
    </header>
  );
};

export default Navbar;
