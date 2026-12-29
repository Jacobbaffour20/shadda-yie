"use server";

import { redirect } from "next/navigation";
import { getDatabase } from "@/db";
import {
  changeOrderStatus,
  deleteProduct,
  saveProduct,
  type AdminResult,
  type ProductInput,
  type StatusChange,
} from "@/db/admin";
import { logIn, logOut, requireAdmin } from "@/lib/admin";

export const logInAction = async (_previous: string | null, form: FormData) => {
  const error = await logIn(String(form.get("password") ?? ""));
  if (error) return error;
  redirect("/admin");
};

export const logOutAction = async () => {
  await logOut();
  redirect("/admin/login");
};

// Anyone can call these directly, so each one checks the login itself.
export const changeOrderStatusAction = async (change: StatusChange): Promise<AdminResult> => {
  await requireAdmin();
  return changeOrderStatus(await getDatabase(), change);
};

export const saveProductAction = async (input: ProductInput): Promise<AdminResult> => {
  await requireAdmin();
  return saveProduct(await getDatabase(), input);
};

export const deleteProductAction = async (id: number): Promise<AdminResult> => {
  await requireAdmin();
  return deleteProduct(await getDatabase(), id);
};
