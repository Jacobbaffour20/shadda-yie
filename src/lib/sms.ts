const ARKESEL_URL = "https://sms.arkesel.com/api/v2/sms/send";
const TIMEOUT_MS = 15_000;

/** Turns a Ghana phone number into the form 233240000000, or returns `null` for any other. */
export const ghanaNumber = (phone: string) => {
  const digits = phone.replace(/\D/g, "").replace(/^00/, "");
  const match = /^(?:2330?|0)([235]\d{8})$/.exec(digits);
  return match ? `233${match[1]}` : null;
};

/** Texts are only sent once both of these are set. The sender name must be approved by Arkesel. */
export const getSmsSettings = () => {
  const apiKey = process.env.ARKESEL_API_KEY?.trim();
  const sender = process.env.ARKESEL_SENDER?.trim();
  return apiKey && sender ? { apiKey, sender } : null;
};
export type SmsSettings = NonNullable<ReturnType<typeof getSmsSettings>>;

/** Sends one text through Arkesel. Throws if Arkesel didn't accept it. */
export const sendSms = async (
  { apiKey, sender }: SmsSettings,
  { to, message }: { to: string; message: string },
) => {
  const response = await fetch(ARKESEL_URL, {
    method: "POST",
    headers: { "api-key": apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({ sender, message, recipients: [to] }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const body: unknown = await response.json().catch(() => null);
  const { status, message: reason } = (body ?? {}) as { status?: unknown; message?: unknown };
  if (!response.ok || status !== "success") {
    throw new Error(`Arkesel answered ${response.status}: ${String(reason ?? "no reason given").slice(0, 200)}`);
  }
};
