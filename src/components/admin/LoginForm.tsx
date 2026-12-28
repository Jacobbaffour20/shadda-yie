"use client";

import { useActionState } from "react";
import { logInAction } from "@/app/admin/actions";
import { inputStyle, primaryButton } from "@/components/admin/styles";

const LoginForm = () => {
  const [error, action, isPending] = useActionState(logInAction, null);

  return (
    <form action={action} className="mt-6">
      <label htmlFor="password" className="mb-1.5 block text-sm font-medium">
        Password
      </label>
      <input
        id="password"
        name="password"
        type="password"
        required
        autoComplete="current-password"
        className={inputStyle}
      />
      <p role="alert" className="mt-2 min-h-6 text-sm text-red-700">
        {error}
      </p>
      <button type="submit" disabled={isPending} className={primaryButton}>
        {isPending ? "Logging in…" : "Log in"}
      </button>
    </form>
  );
};

export default LoginForm;
