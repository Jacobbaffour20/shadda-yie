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
