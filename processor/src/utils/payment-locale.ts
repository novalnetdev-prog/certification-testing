import { normalizeLocale, SupportedLocale } from "../i18n";
import customObjectService from "../services/ct-custom-object.service";

export async function storedPaymentLocale(
  paymentId: string,
  pspReference: string,
  privateData?: Record<string, any>,
): Promise<SupportedLocale | undefined> {
  const saved = privateData?.lang ?? privateData?.language;
  if (typeof saved === "string" && saved.trim()) return normalizeLocale(saved);

  if (!paymentId || typeof pspReference !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(pspReference)) return;

  const state = (await customObjectService.get("nn-redirect-state", pspReference))?.value;
  if (state?.paymentId === paymentId && state.pspReference === pspReference &&
      typeof state.lang === "string" && state.lang.trim()) {
    return normalizeLocale(state.lang);
  }
}

export function webhookPaymentLocale(custom?: Record<string, any>): SupportedLocale {
  const original = custom?.inputval3;
  return normalizeLocale(typeof original === "string" && original.trim() ? original : custom?.lang);
}
