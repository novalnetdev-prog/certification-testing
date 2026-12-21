import { fixture, transaction, webhook, respond, gateway, reference, tid, mockObjects, privateData } from "./utils/payment-service-fixtures";

test.each(["FAILURE", "CANCELLED", "DEACTIVATED"])("PAYMENT %s before authorization needs no Order", async (status) => {
  fixture.mockPayment.transactions = [transaction("Initial")];
  fixture.mockOrder = null;
  const wait = jest.spyOn(fixture.service, "waitForOrderByPayment");
  const event = webhook("PAYMENT", status, {}, {}, "FAILURE");
  await expect(fixture.service.createWebhook([event])).resolves.toMatchObject({ success: true });
  await expect(fixture.service.createWebhook([event])).resolves.toMatchObject({ success: true });
  expect(fixture.mockPayment.transactions).toHaveLength(1);
  expect(fixture.mockPayment.transactions[0].state).toBe("Failure");
  expect(wait).not.toHaveBeenCalled();
});

test("PAYMENT webhook completes a redirect authorization without browser return", async () => {
  fixture.mockPayment.transactions = [transaction("Initial")];
  fixture.mockOrder = null;
  jest.spyOn(fixture.service, "waitForOrderByPayment").mockImplementation(async () => {
    fixture.mockOrder = { id: "order", version: 1, paymentState: "Pending" };
    return { id: "order", version: 1 };
  });
  const event = webhook("PAYMENT", "CONFIRMED");
  await fixture.service.createWebhook([event]);
  await fixture.service.createWebhook([event]);
  expect(fixture.mockPayment.transactions[0].state).toBe("Success");
  expect(fixture.mockPayment.transactions.filter((tx: any) => tx.type === "Charge")).toHaveLength(1);
  expect(fixture.mockOrder.paymentState).toBe("Paid");
  expect(fixture.mockOrder.custom.fields.paymentComments).toContain(tid);
  expect(mockObjects.get("nn-private-data:payment-" + reference).value.tid).toBe(tid);
});

test("successful PAYMENT with no Order keeps payment success and reports unresolved synchronization", async () => {
  fixture.mockPayment.transactions = [transaction("Initial")];
  fixture.mockOrder = null;
  jest.spyOn(fixture.service, "waitForOrderByPayment").mockResolvedValue(null);
  const event = webhook("PAYMENT", "CONFIRMED");
  await expect(fixture.service.createWebhook([event])).rejects.toThrow("Order not linked to Payment");
  expect(fixture.mockPayment.transactions[0].state).toBe("Success");
  fixture.mockOrder = { id: "order", version: 1, paymentState: "Pending" };
  jest.spyOn(fixture.service, "waitForOrderByPayment").mockResolvedValue({ id: "order", version: 1 });
  await fixture.service.createWebhook([event]);
  expect(fixture.mockPayment.transactions.filter((tx: any) => tx.type === "Charge")).toHaveLength(1);
  expect(fixture.mockOrder.paymentState).toBe("Paid");
});

test("genuine asynchronous PAYMENT stays Pending", async () => {
  fixture.mockPayment.transactions = [transaction("Initial")];
  await fixture.service.createWebhook([webhook("PAYMENT", "PENDING")]);
  expect(fixture.mockPayment.transactions[0].state).toBe("Pending");
});

test("late failed or Pending PAYMENT cannot regress a successful payment", async () => {
  fixture.mockPayment.transactions = [transaction("Initial")];
  await fixture.service.createWebhook([webhook("PAYMENT", "CONFIRMED")]);
  await fixture.service.createWebhook([webhook("PAYMENT", "FAILURE", {}, {}, "FAILURE")]);
  await fixture.service.createWebhook([webhook("PAYMENT", "PENDING")]);
  expect(fixture.mockPayment.transactions[0].state).toBe("Success");
  expect(fixture.mockOrder.paymentState).toBe("Paid");
});

test("browser success after successful PAYMENT webhook does not duplicate a Charge", async () => {
  fixture.mockPayment.transactions = [transaction("Initial")];
  await fixture.service.createWebhook([webhook("PAYMENT", "CONFIRMED")]);
  respond(gateway("CONFIRMED"));
  await fixture.service.transactionUpdate({ data: { interfaceId: tid, ctPaymentId: "payment", pspReference: reference, lang: "en" } });
  expect(fixture.mockPayment.transactions.filter((tx: any) => tx.type === "Charge")).toHaveLength(1);
});

test("PAYMENT replay preserves existing private modification data", async () => {
  fixture.mockPayment.transactions = [transaction("Initial")];
  privateData({ preCreditRefundedAmount: 125 });
  await fixture.service.createWebhook([webhook("PAYMENT", "ON_HOLD")]);
  expect(mockObjects.get("nn-private-data:payment-" + reference).value.preCreditRefundedAmount).toBe(125);
});

test("verified Pending browser return cannot overwrite a completed authorization", async () => {
  fixture.mockPayment.transactions = [transaction("Initial")];
  await fixture.service.createWebhook([webhook("PAYMENT", "CONFIRMED")]);
  respond(gateway("PENDING"));
  await fixture.service.transactionUpdate({ data: { interfaceId: tid, ctPaymentId: "payment", pspReference: reference, lang: "en" } });
  expect(fixture.mockPayment.transactions[0].state).toBe("Success");
  expect(fixture.mockPayment.transactions.filter((tx: any) => tx.type === "Charge")).toHaveLength(1);
});
