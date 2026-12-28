import Link from "next/link";
import { logOutAction } from "@/app/admin/actions";

type Props = { title: string; section: "orders" | "products"; children?: React.ReactNode };

const sections = [
  { id: "orders", label: "Orders", href: "/admin" },
  { id: "products", label: "Products", href: "/admin/products" },
] as const;

const AdminHeader = ({ title, section, children }: Props) => {
  return (
    <>
      <div className="flex items-center justify-between gap-4 border-b border-neutral-200">
        <nav aria-label="Admin" className="flex gap-6">
          {sections.map(({ id, label, href }) => (
            <Link
              key={id}
              href={href}
              aria-current={id === section ? "true" : undefined}
              className="-mb-px border-b-2 border-transparent py-3 text-sm hover:border-neutral-400 aria-[current]:border-ink aria-[current]:font-medium"
            >
              {label}
            </Link>
          ))}
        </nav>
        <form action={logOutAction}>
          <button type="submit" className="cursor-pointer py-3 text-sm hover:underline">
            Log out
          </button>
        </form>
      </div>
      <div className="mt-8 mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        {children}
      </div>
    </>
  );
};

export default AdminHeader;
