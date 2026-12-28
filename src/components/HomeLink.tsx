"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** The logo. In the admin area it leads to the dashboard, not to the shop. */
const HomeLink = () => {
  const isAdminArea = /^\/admin(\/|$)/.test(usePathname());

  return (
    <Link href={isAdminArea ? "/admin" : "/"} className="flex items-center gap-2">
      <Image src="/logo.png" alt="" width={36} height={36} />
      <span className="text-lg font-semibold tracking-tight">Shadda Yie</span>
    </Link>
  );
};

export default HomeLink;
