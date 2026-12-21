import { fixture, reference, tid, transaction, gateway, respond } from "./utils/payment-service-fixtures";

const locales = [
  ["de", "DE"], ["de-DE", "DE"], ["de_AT", "DE"], ["de-CH", "DE"],
  ["en", "EN"], ["en-US", "EN"], ["en_GB", "EN"], ["pl-PL", "EN"],
  ["ko-KR", "EN"], ["nl-BE", "EN"], ["nb-NO", "EN"], ["", "EN"],
];

describe("transaction details request language", () => {
  test.each(locales)("verified failure uses %s as %s", async (locale, expected) => {
    fixture.mockPayment.transactions = [transaction("Pending")];
    respond(gateway("FAILURE", { status_text: "Provider message" }));
    expect(await fixture.service.verifyRedirectFailure("payment", reference, tid, locale))
      .toEqual({ status: "failed", message: "Provider message" });
    expect(JSON.parse(fixture.mockFetch.mock.calls[0][1].body)).toEqual({
      transaction: { tid }, custom: { lang: expected },
    });
    expect(fixture.mockPayment.transactions[0].state).toBe("Failure");
  });

  test.each(locales)("verified success uses %s as %s", async (locale, expected) => {
    fixture.mockPayment.transactions = [transaction("Pending")];
    respond(gateway("CONFIRMED"));
    await fixture.service.transactionUpdate({ data: {
      interfaceId: tid, ctPaymentId: "payment", pspReference: reference, lang: locale,
    } });
    expect(JSON.parse(fixture.mockFetch.mock.calls[0][1].body)).toEqual({
      transaction: { tid }, custom: { lang: expected },
    });
    expect(fixture.mockPayment.transactions[0].state).toBe("Success");
  });
});
