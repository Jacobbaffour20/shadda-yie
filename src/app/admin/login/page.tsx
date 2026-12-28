import { redirect } from "next/navigation";
import LoginForm from "@/components/admin/LoginForm";
import { isAdmin, isAdminSetUp } from "@/lib/admin";

export const dynamic = "force-dynamic";

const LoginPage = async () => {
  if (await isAdmin()) redirect("/admin");

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="text-3xl font-semibold tracking-tight">Admin login</h1>
      {isAdminSetUp() ? (
        <LoginForm />
      ) : (
        <p className="mt-4">
          No admin password has been set yet. In the project folder, run{" "}
          <code className="rounded bg-neutral-100 px-1.5 py-0.5 text-sm">
            npm run admin:password
          </code>
          , then refresh this page.
        </p>
      )}
    </div>
  );
};

export default LoginPage;
