import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin | Shadda Yie",
  robots: { index: false },
};

const AdminLayout = ({ children }: { children: React.ReactNode }) => {
  return <main className="mx-auto max-w-5xl px-4 pt-8 pb-20 sm:px-6">{children}</main>;
};

export default AdminLayout;
