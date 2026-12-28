import { ghanaNumber, getSmsSettings, sendSms } from "./sms.ts";
import { createVisitorLimit } from "./visitor-limit.ts";

export type OrderForTexts = {
  id: number;
  publicId: string;
  totalCents: number;
  name: string;
  phone: string;
  city: string;
};

const DAY_MS = 24 * 60 * 60 * 1000;
/** Stops someone from flooding another person's phone by ordering with their number. */
const customerLimit = createVisitorLimit(3, DAY_MS);

/** Removes anything that could form a link, as customers can type whatever they like. */
const plain = (text: string) =>
  text.replace(/[^\p{L}\p{M} '-]+/gu, " ").replace(/\s+/g, " ").trim().slice(0, 30);

// The cedi sign isn't in the basic SMS alphabet, and would make each text cost more.
const money = (pesewas: number) => `GHS ${(pesewas / 100).toFixed(2)}`;

/**
 * Leaves out everything the customer typed. Otherwise anyone could use the shop to send
 * their own message to a stranger's phone.
 */
export const customerText = (order: OrderForTexts, siteUrl: string) =>
  `Shadda Yie: Order ${order.id} received. Pay ${money(order.totalCents)} cash on delivery. ` +
  `Track: ${siteUrl}/orders/${order.publicId}`;

export const ownerText = (order: OrderForTexts, siteUrl: string) =>
  `New order ${order.id}: ${money(order.totalCents)}, ${plain(order.name)}, ` +
  `${order.phone.replace(/[^\d+]/g, "")}, ${plain(order.city)}. ${siteUrl}/admin/orders/${order.id}`;

/** Texts the owner and the customer. Never throws, because the order is already saved. */
export const sendOrderTexts = async (order: OrderForTexts, siteUrl: string) => {
  const settings = getSmsSettings();
  if (!settings) return;

  const owner = ghanaNumber(process.env.OWNER_PHONE ?? "");
  if (!owner) console.error("OWNER_PHONE is not a Ghana phone number, so the owner gets no texts.");
  const customer = ghanaNumber(order.phone);
  const texts: { who: string; to: string; message: string }[] = [];
  if (owner) texts.push({ who: "owner", to: owner, message: ownerText(order, siteUrl) });
  if (customer && customerLimit.tryUse(customer)) {
    texts.push({ who: "customer", to: customer, message: customerText(order, siteUrl) });
  }

  await Promise.all(
    texts.map(({ who, ...text }) =>
      sendSms(settings, text).catch((error: unknown) => {
        const reason = error instanceof Error ? error.message : "unknown problem";
        console.error(`The ${who}'s text for order ${order.id} wasn't sent. ${reason}`);
      }),
    ),
  );
};
