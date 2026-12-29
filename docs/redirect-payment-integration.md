# Novalnet Redirect Payment Integration for commercetools

The Novalnet Payment Connector supports redirect payment methods, including Credit/Debit Cards requiring 3D Secure authentication, in commercetools Complete Checkout and Payment Only integrations for B2C and B2B storefronts.

This guide describes how to configure the payment return URL and resume Checkout after the customer returns from the payment page.

## Configure the payment return URL

1. Log in to the [commercetools Merchant Center](https://identity.commercetools.com/).
2. Navigate to **Checkout** and select your Checkout application.
3. Set **Payment return URL** to the HTTPS storefront page that initializes commercetools Checkout, for example, `https://shop.example.com/en/checkout`.
4. Configure `MERCHANT_RETURN_URL` in the processor configuration as the fallback storefront checkout URL. This is used when the Checkout session does not provide a return URL.

For multilingual storefronts, ensure that the customer returns to the original storefront locale. If the storefront uses locale-independent return URLs, preserve the original checkout context and all return URL query parameters during locale routing.

Do not configure the order confirmation page or a payment processor endpoint as the payment return URL.

## Resume Checkout after a payment redirect

When the customer returns to the storefront, the return URL contains a `paymentReference` identifying the commercetools Payment.

Example:

```text
https://shop.example.com/en/checkout?paymentReference=<payment-id>
```

Read the `paymentReference` from the URL and pass it to the Checkout Browser SDK when initializing Checkout. Retain the original Checkout session, cart, locale and existing SDK configuration.

The following TypeScript examples illustrate the required additions to an existing Checkout Browser SDK integration. `existingOptions` represents the storefront's current SDK configuration, including its existing callbacks. Initialize the SDK on the client side.

### Complete Checkout

Use `checkoutFlow` to resume the payment and retain the built-in Checkout payment error page.

```ts
const { checkoutFlow } = await import('@commercetools/checkout-browser-sdk');
const paymentReference = new URLSearchParams(window.location.search)
  .get('paymentReference') || undefined;

await checkoutFlow({
  ...existingOptions,
  ...(paymentReference ? { paymentReference } : {}),
  skipPaymentErrorPage: false,
});
```

Use the `checkout_completed` event to navigate to the order confirmation page with the Order ID supplied by Checkout.

### Payment Only

For Payment Only integrations, return the customer to the payment step of the existing checkout. Preserve the original cart, shipping and billing information, and selected shipping method.

Use `paymentFlow` to resume the payment.

```ts
const { paymentFlow } = await import('@commercetools/checkout-browser-sdk');
const paymentReference = new URLSearchParams(window.location.search)
  .get('paymentReference') || undefined;

await paymentFlow({
  ...existingOptions,
  ...(paymentReference ? { paymentReference } : {}),
});
```

Handle the Checkout messages in the storefront's existing `onInfo` and `onError` callbacks to provide appropriate customer feedback.

## Handle payment completion, failure and cancellation

| Checkout message | Callback | Storefront action |
| --- | --- | --- |
| `checkout_completed` | `onInfo` | Display the order confirmation page using the returned Order ID. |
| `payment_failed` | `onError` | Stop the loading indicator, display payment failure feedback and allow an eligible retry. |
| `payment_cancelled` | `onInfo` | Stop the loading indicator and allow an eligible retry. |
| `checkout_cancelled` | `onInfo` | Follow the storefront's standard checkout cancellation behavior. |
| `order_verification_timeout` or `order_verification_retry_error` | `onError` | Inform the customer that payment verification is incomplete. Verify the payment outcome before permitting another payment attempt. |

For Complete Checkout, use the built-in payment error page. For Payment Only, use the storefront's existing error and cancellation feedback.

A failed or cancelled redirect may also include `novalnetPaymentError` in the return URL. If needed, display this message as plain text in the existing feedback component after Checkout confirms the corresponding payment outcome. Use the storefront's localized error message when provider feedback is unavailable, and avoid duplicate notifications.

## Retry a payment

For Payment Only integrations, after Checkout confirms a failed or cancelled payment:

1. Ensure the original cart and Checkout session are still valid and eligible for retry.
2. When the customer chooses to retry, close the existing Checkout SDK instance using its `close()` function.
3. Remove the resolved attempt's `paymentReference`, `paymentStatus` and `novalnetPaymentError` query parameters, if present.
4. Initialize `paymentFlow` again without the previous payment reference, retaining the original checkout context.

Do not automatically submit another payment. If payment verification is incomplete or an order has already been created, check the existing payment and order in Merchant Center before allowing a retry.

## Related documentation

- [Checkout Browser SDK](https://docs.commercetools.com/checkout/browser-sdk)
- [Payment return URL](https://docs.commercetools.com/checkout/browser-sdk#return-url)
- [Checkout messages](https://docs.commercetools.com/checkout/messages)

For further information or technical assistance, contact [sales@novalnet.de](mailto:sales@novalnet.de).
