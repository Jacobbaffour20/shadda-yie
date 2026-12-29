const priceFormat = new Intl.NumberFormat("en-GH", {
  style: "currency",
  currency: "GHS",
});

/** Prices are kept in pesewas: 2900 is GH₵29.00. */
export const formatPrice = (pesewas: number) => priceFormat.format(pesewas / 100);

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
});

export const formatDate = (date: Date) => dateFormat.format(date);

/** Turns a typed hex code, such as "1F5A45" or "#fff", into "#1f5a45" form, or `null` if it isn't one. */
export const parseHex = (value: string) => {
  const digits = value.trim().replace(/^#/, "").toLowerCase();
  if (/^[0-9a-f]{6}$/.test(digits)) return `#${digits}`;
  if (/^[0-9a-f]{3}$/.test(digits)) return `#${digits.replace(/./g, "$&$&")}`;
  return null;
};
