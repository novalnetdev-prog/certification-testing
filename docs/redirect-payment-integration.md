# Storefront integration: redirect payment recovery

This guide applies to Novalnet redirect payments, including Credit Card 3DS, in commercetools Complete Checkout and Payment Only (B2C and B2B). Keep the existing cart, address, shipping and customer management of your storefront.

## 1. Configure the return URL

In Merchant Center, open the Checkout Application and set its Payment return URL to the storefront page that initializes Checkout, not the thank-you page. Configure the processor's `MERCHANT_RETURN_URL` as a trusted fallback. The authenticated Checkout session's `merchantReturnUrl` takes precedence over the fallback. Use separate application configurations for different storefront domains.

For multilingual storefronts, prefer a trusted session return URL containing the original locale. If the storefront already has locale routing, a locale-neutral URL such as `https://shop.example.com/checkout/` is also possible. It must preserve all query parameters and resolve the original locale. A locale cookie alone cannot guarantee the original locale if cookies are missing or changed in another tab. Retain the original checkout context and use the storefront's normal localization mechanism. Never use an arbitrary browser-supplied URL as the destination.

## 2. Understand the redirect lifecycle

1. Initialize Checkout using the existing session and project configuration.
2. For payments requiring shopper action, the connector records an Initial Authorization before the external redirect. Genuine asynchronous Novalnet PENDING results retain Pending; verified ON_HOLD and CONFIRMED results retain the existing success mapping.
3. Novalnet returns to the connector's success or failure endpoint. The connector verifies the outcome before updating the Payment. The authenticated PAYMENT webhook also updates the Payment if the browser return is interrupted.
4. The connector returns the shopper to the configured storefront checkout URL. `paymentReference` identifies the commercetools Payment, not the Novalnet TID. Verified terminal failures can include `paymentStatus=failed` or `paymentStatus=cancelled` and `novalnetPaymentError` as optional display hints.
5. Resume Checkout using the original session and the Payment reference. Checkout verifies the outcome and sends the appropriate messages.

Example return URLs:

```text
https://shop.example.com/en/checkout/?paymentReference=<payment-id>
https://shop.example.com/en/checkout/?paymentReference=<payment-id>&paymentStatus=failed&novalnetPaymentError=<url-encoded-message>
https://shop.example.com/en/checkout/?paymentReference=<payment-id>&paymentStatus=cancelled&novalnetPaymentError=<url-encoded-message>
```

The connector transports the original verified provider message through `novalnetPaymentError` (trimmed to 500 characters, with a localized fallback when missing). It does not inject an error notification into the storefront DOM. Provider failure details are retained in the existing verified Payment update and processor responses. The parameter is for display only: render as plain text, never HTML, and use it only after the corresponding payment attempt has been verified. Avoid logging return URLs. Do not trust browser query parameters as proof of payment success, failure, cancellation or ownership.

## 3. Recover Complete Checkout

Retain the original Checkout session ID, project key, region, locale and existing SDK options. Render the normal SDK container (`data-ctc`) and initialize on the client. In React/Next.js or another SSR application, dynamically import the SDK inside the client-side initialization code. Use the installed SDK's documented options and ensure initialization runs once per active checkout attempt.

The following example illustrates the additions to an existing Complete Checkout integration. `existingOptions`, `setProcessing` and `navigateToConfirmation` represent your existing storefront configuration and functions.

```ts
const paymentReference = new URLSearchParams(window.location.search)
  .get('paymentReference') || undefined;
const { checkoutFlow } = await import('@commercetools/checkout-browser-sdk');

await checkoutFlow({
  ...existingOptions,
  ...(paymentReference ? { paymentReference } : {}),
  skipPaymentErrorPage: false,
  onInfo(message) {
    if (message.code === 'checkout_completed') {
      const orderId = (message.payload as { order?: { id?: string } })?.order?.id;
      setProcessing(false);
      if (orderId) navigateToConfirmation(orderId);
    } else if (String(message.code) === 'payment_cancelled') {
      setProcessing(false);
    }
  },
  onError() {
    setProcessing(false);
  },
});
```

Keep your existing callbacks (including checkout cancellation, loading and session expiration), styles and translations when merging these additions. Use the built-in Checkout payment error page; do not manually restart Complete Checkout or show an additional Novalnet error overlay. The `checkout_completed` event supplies the actual Order ID for the merchant confirmation page.

## 4. Recover Payment Only (B2C and B2B)

Payment Only storefronts must keep their existing address and shipping steps. When returning with `paymentReference`, activate the payment step so that the SDK can verify the original attempt. In the B2C Launchpad example, this is step 2; B2B and custom storefronts must use their own step layout.

```ts
const paymentReference = searchParams.get('paymentReference') || undefined;
const isPaymentReturn = Boolean(isCtPaymentOnly && paymentReference);
const step = isPaymentReturn ? 2 : Number(searchParams.get('step') ?? 0);
```

Do not use this step selection to claim that an unrelated cart has valid addresses or shipping. Preserve the original authorized cart and Checkout session. If the original cart cannot be retrieved, do not start a new payment with the old session.

Initialize `paymentFlow` with the same session and Payment reference. Handle native SDK outcomes and stop any merchant loading indicator when payment verification finishes. The SDK documentation requires Payment Only merchants to provide customer feedback for `payment_failed` and `payment_cancelled`. Use the existing localized merchant feedback or native Checkout feedback where it is already visible; do not display both an SDK error and a duplicate connector-specific toast.

The following example shows the recovery callbacks. Merge them into the existing component, including its selection-confirmation, validation and order-creation-error handling. The merchant functions `canRetryOriginalCheckout`, `showExistingCheckoutFeedback`, `showUnresolvedPayment` and `navigateToConfirmation` must use the storefront's actual trusted checkout state and routing. `canRetryOriginalCheckout` must check the original session/cart association and eligibility, not browser outcome hints alone.

```ts
const sdk = await import('@commercetools/checkout-browser-sdk');
const returnParams = new URLSearchParams(window.location.search);
const reference = returnParams.get('paymentReference') || undefined;
const returnedError = returnParams.get('novalnetPaymentError')?.trim().slice(0, 500);
let generation = 0;

async function initialize(paymentReference?: string) {
  const current = ++generation;
  let finished = false;

  async function retry(outcome: 'failed' | 'cancelled') {
    if (finished || current !== generation) return;
    finished = true;
    setProcessing(false);
    showExistingCheckoutFeedback(outcome, paymentReference ? returnedError : undefined);

    try {
      await sdk.close();
      if (!(await canRetryOriginalCheckout())) {
        showUnresolvedPayment();
        return;
      }

      const url = new URL(window.location.href);
      url.searchParams.delete('paymentReference');
      url.searchParams.delete('paymentStatus');
      url.searchParams.delete('novalnetPaymentError');
      window.history.replaceState(window.history.state, '', url.href);
      await initialize();
    } catch {
      setProcessing(false);
      showUnresolvedPayment();
    }
  }

  await sdk.paymentFlow({
    ...existingOptions,
    ...(paymentReference ? { paymentReference } : {}),
    onError(message) {
      if (finished || current !== generation) return;
      if (message.code === 'payment_failed') {
        void retry('failed');
      } else if (['order_verification_timeout', 'order_verification_retry_error'].includes(String(message.code))) {
        setProcessing(false);
        showUnresolvedPayment();
      }
    },
    onInfo(message) {
      if (finished || current !== generation) return;
      if (String(message.code) === 'payment_cancelled') {
        void retry('cancelled');
      } else if (message.code === 'checkout_completed') {
        finished = true;
        setProcessing(false);
        const orderId = (message.payload as { order?: { id?: string } })?.order?.id;
        if (orderId) navigateToConfirmation(orderId);
      }
    },
  });
}

await initialize(reference);
```

A retry uses the same original session without the resolved failed Payment reference. Never automatically submit another payment. If the merchant shows an error on retry, show it once using the existing locale-aware feedback. Clear stale return parameters only after resolution. Keep B2B store, Business Unit and buyer permissions unchanged.

## 5. Failure, cancellation and verification events

| Checkout message | Handler | Merchant action |
| --- | --- | --- |
| `checkout_completed` | `onInfo` | Navigate to confirmation using the supplied Order ID. |
| `payment_failed` | `onError` | Stop processing; Complete Checkout uses native UI; Payment Only provides feedback and allows eligible retry. |
| `payment_cancelled` | `onInfo` | Stop processing; allow eligible retry without treating cancellation as success. |
| `checkout_cancelled` | `onInfo` | Follow the storefront's existing checkout exit behavior. |
| `order_verification_timeout` / `order_verification_retry_error` | `onError` | Treat the outcome as unresolved; reconcile or use the supported verification retry, never start a duplicate payment. |

Do not translate or recreate payment status from browser URL parameters. An authenticated failure response may contain Novalnet's original error information, but the SDK controls its native rendering. For direct payment errors, the enabler continues to pass the existing error and context to Checkout's `onError` callback. For storefronts that already read `novalnetPaymentError`, retain those reads and consume the message in their existing failure or cancellation feedback after SDK verification. Use a localized fallback if absent; do not show an additional connector-specific overlay. Complete Checkout can retain the native error page, but the SDK is not guaranteed to render this query parameter itself. If the exact provider text is required, use the merchant's existing feedback mechanism once rather than duplicating native UI. Preserve validation errors, processing reset and retry callbacks.

## 6. Webhook-only recovery and Order ownership

Managed Checkout owns Order creation. The connector never creates competing Orders. A verified failed or cancelled initial authorization may have no Order; the connector records Failure without creating one. A successful PAYMENT webhook updates the original Payment, retains the existing settlement handling, stores the missing reference if necessary, and synchronizes the Order once Checkout makes it available. An unresolved or missing Order requires reconciliation, monitoring and merchant remediation. If an Order already exists after a payment failure, do not attempt to restore its ordered Cart or pay an unrelated active Cart; handle that Order according to merchant policy.

Release gate: verify that managed Checkout creates exactly one Order following a successful PAYMENT webhook without a browser return, including Credit Card 3DS where applicable. If this fails in the deployed environment, do not release the Initial-state variant without a supported reconciliation design; retain the prior Pending release instead. A webhook error response does not itself guarantee redelivery.

## 7. Merchant integration checklist

- Test successful and unsuccessful redirect payments, including cancellation and retry with the original cart and session.
- Test Complete Checkout and Payment Only, including B2B business permissions and localized return URLs.
- Test Credit Card 3DS, saved cards, direct payment errors, genuine asynchronous PENDING payments and expired sessions.
- Test successful PAYMENT webhook handling without browser return, duplicate notifications and concurrent browser returns. Verify exactly one Order and the stored Novalnet TID needed for subsequent payment operations.
- Verify no duplicate error overlays, no payment secrets in logs and no direct redirect to a thank-you page without `checkout_completed`.

The examples above describe the integration contract, not complete drop-in storefront components. Validate the installed SDK version and merchant-specific checkout lifecycle before release.

## Official references

- [Checkout Browser SDK: Return URL](https://docs.commercetools.com/checkout/browser-sdk#return-url)
- [Checkout Browser SDK](https://docs.commercetools.com/checkout/browser-sdk)
- [Checkout Messages](https://docs.commercetools.com/checkout/messages)
- [Payment lifecycle](https://docs.commercetools.com/checkout/payments-lifecycle)
- [Payment integration guide](https://docs.commercetools.com/guides/payment-integration)
