# Novalnet Payment Connector for commercetools

The [Novalnet Payment Connector](https://www.novalnet.com/integration/novalnet-payment-connector-for-commercetools/) is a commercetools Connect application that integrates the Novalnet Payment Gateway with **commercetools Checkout**. It supports direct and redirect payment methods, payment authorization and capture, webhook processing, and synchronization of Payments and Orders throughout the payment lifecycle.

The connector is built using the commercetools Connect Payment SDK.

## Key features of commercetools Payment Connector integration

- Easy configuration of payment methods through commercetools Merchant Center.
- One PCI DSS-certified payment platform for payment services from checkout to collection.
- A comprehensive range of payment methods and related services.
- Configurable risk management and fraud prevention, including more than 60 risk and fraud detection modules.
- Overview of payment status from checkout to receivables.
- Integrated claims management, collection services, reporting and accounting exports.
- Direct and redirect payment flows, including credit card 3D Secure authentication.
- One-click shopping for supported payment methods.
- Authorization and capture options for Credit/Debit Cards, Direct Debit SEPA, Invoice, guaranteed Direct Debit SEPA, guaranteed Invoice and PayPal.
- Configurable minimum amount for payment authorization and eligibility checks for guaranteed payments.
- Automatic processing of payment-related webhook notifications.
- Integration with commercetools Complete Checkout and Payment Only storefronts, including B2C and B2B.

For detailed documentation or technical inquiries, contact [sales@novalnet.de](mailto:sales@novalnet.de).

## Integrated payment methods

- Direct Debit SEPA
- Direct Debit ACH
- Credit/Debit Cards
- Invoice
- Prepayment
- Invoice with payment guarantee
- Direct Debit SEPA with payment guarantee
- iDEAL | Wero
- Przelewy24
- eps
- PayPal
- MB WAY
- PostFinance Card
- PostFinance E-Finance
- Bancontact
- Multibanco
- Online bank transfer
- Alipay
- WeChat Pay
- Trustly
- BLIK
- TWINT
- Pix
- Boleto
- Bizum
- BANCOMAT Pay
- Kakao Pay
- Naver Pay

Payment method availability depends on your Novalnet merchant agreement, project configuration, currency and country.

## commercetools Payment Connector Installation

1. Log in to your [commercetools Merchant Center](https://identity.commercetools.com/).
2. Navigate to [commercetools Connect](https://docs.commercetools.com/connect) and install the Novalnet Payment Connector.
3. Configure the commercetools API client and the Novalnet project credentials in the connector configuration.
4. In the [Novalnet Admin Portal](https://admin.novalnet.de/), activate the required payment methods and add your HTTPS storefront domains to the project's allowed domains.
5. In Merchant Center, navigate to **Checkout**, select your Checkout application and add and activate the preferred Novalnet payment integrations.
6. Configure the payment return URL as described below.

For detailed installation instructions, see the [Installation Guide](docs/novalnet-commercetools-installation.md).

## Project Structure

```text
.
├── enabler/
│   ├── src/
│   ├── test/
│   └── README.md
├── processor/
│   ├── src/
│   ├── test/
│   └── README.md
├── docs/
├── connect.yaml
├── docker-compose.yaml
└── README.md
```

## Connector configuration

Configure the processor application in commercetools Connect. The [connect.yaml](connect.yaml) file contains the complete deployment configuration, including payment-specific settings.

### commercetools configuration

Use the endpoints corresponding to your commercetools project region. The following URLs are examples for the Google Cloud Europe region.

| Configuration | Description |
| --- | --- |
| `CTP_PROJECT_KEY` | Key of your commercetools Composable Commerce project. |
| `CTP_CLIENT_ID` | ID of the commercetools API client used by the connector. |
| `CTP_CLIENT_SECRET` | Secret of the commercetools API client. |
| `CTP_AUTH_URL` | OAuth authentication URL, e.g. `https://auth.europe-west1.gcp.commercetools.com`. |
| `CTP_API_URL` | Composable Commerce API URL, e.g. `https://api.europe-west1.gcp.commercetools.com`. |
| `CTP_SESSION_URL` | Session API URL, e.g. `https://session.europe-west1.gcp.commercetools.com`. |
| `CTP_CHECKOUT_URL` | Checkout API URL (required), e.g. `https://checkout.europe-west1.gcp.commercetools.com`. |
| `CTP_JWKS_URL` | JWT public key URL, e.g. `https://mc-api.europe-west1.gcp.commercetools.com/.well-known/jwks.json`. |
| `CTP_JWT_ISSUER` | Expected JWT issuer, e.g. `https://mc-api.europe-west1.gcp.commercetools.com`. |
| `MERCHANT_RETURN_URL` | Required fallback HTTPS URL of the storefront checkout page. See [Payment return URL](#payment-return-url). |

The API client must have the following project scopes: `manage_payments`, `manage_orders`, `manage_types`, `view_types`, `view_sessions`, `view_api_clients`, `manage_checkout_payment_intents` and `introspect_oauth_tokens`.

### Novalnet configuration

Obtain the credentials from the [Novalnet Admin Portal](https://admin.novalnet.de/) under **Projects → Select your project → API credentials**.

| Configuration | Description |
| --- | --- |
| `NOVALNET_PRODUCT_ACTIVATION_KEY` | Product activation key (API Signature) used for merchant authentication and payment processing. |
| `NOVALNET_TARIFF_KEY` | Tariff ID associated with the Novalnet project. |
| `NOVALNET_CLIENT_KEY` | Client key used for client-side payment form integration and tokenization. |
| `NOVALNET_PAYMENT_ACCESS_KEY` | Secret payment access key used for secure payment processing. |
| `NOVALNET_WEBHOOK_TEST_MODE` | Enables manual testing of webhook notifications: `1` = test, `0` = live (default). Set to `0` before going live. |

Keep API client secrets and the Novalnet payment access key in the secured connector configuration.

### Additional configuration

The following optional settings have defaults and normally do not require changes.

| Configuration | Description | Default |
| --- | --- | --- |
| `LOGGER_LEVEL` | Processor logging level. | `info` |
| `HEALTH_CHECK_TIMEOUT` | Health check timeout in milliseconds. | `5000` |
| `NOVALNET_API_BASE_URL` | Novalnet HTTPS API base URL, including `/v2`. | `https://payport.novalnet.de/v2` |
| `NOVALNET_WEBHOOK_HOST` | Novalnet webhook source hostname used for incoming notification validation. | `pay-nn.de` |
| `NOVALNET_TRANSACTION_CUSTOM_TYPE_KEY` | Custom Type key for payment transaction comments. | `novalnet-custom-field` |
| `NOVALNET_ORDER_CUSTOM_TYPE_KEY` | Custom Type key for order payment comments. | `order-payment-comments` |

For payment-specific settings such as test mode, payment action, due dates, payment guarantee and one-click shopping, see the [Processor README](processor/README.md) and the [Installation Guide](docs/novalnet-commercetools-installation.md).

## Payment return URL

For redirect payments, including credit card payments requiring 3D Secure authentication:

1. In Merchant Center, open **Checkout → Overview**, select your Checkout application and go to **Application settings**.
2. Set **Payment return URL** to the HTTPS storefront page that loads commercetools Checkout (for example, `https://shop.example.com/en/checkout`).
3. Set `MERCHANT_RETURN_URL` in the processor configuration to a suitable storefront checkout URL. This is used when the Checkout session does not provide a return URL.

Use the appropriate storefront address and locale for each Checkout application. Do not configure the order confirmation page or a processor callback endpoint as the payment return URL.

Storefront integrations must resume Checkout with the returned `paymentReference` and the original Checkout session. The storefront should handle successful completion, payment failure and cancellation through the Checkout Browser SDK.

For Complete Checkout and Payment Only integration instructions, refer to the [Redirect Payment Integration Guide](docs/redirect-payment-integration.md).

## Testing and going live

Use the payment method's test mode setting (for example, `NOVALNET_PAYPAL_TEST_MODE=1`) to place test transactions before accepting live payments. After testing, set the applicable payment method test mode settings and `NOVALNET_WEBHOOK_TEST_MODE` to `0` and redeploy the processor configuration.

See the [Installation Guide](docs/novalnet-commercetools-installation.md) for detailed instructions.

## Connector

### Enabler

The [Enabler](enabler/README.md) provides the frontend integration between commercetools Checkout and Novalnet's payment components.

- Loads Novalnet payment libraries and renders payment forms.
- Initializes supported payment methods.
- Collects and tokenizes payment information where applicable.
- Communicates with the Processor.

### Processor

The [Processor](processor/README.md) provides the backend integration.

- Creates and processes payments using the Novalnet API.
- Handles redirect payment responses and webhook notifications.
- Supports payment modifications and synchronizes commercetools Payments and Orders.

## Payment Flow

```mermaid
flowchart TD
    shopper["Shopper"] --> checkout["commercetools Checkout"]
    checkout --> enabler["Novalnet Enabler"]
    enabler --> processor["Novalnet Processor"]
    processor --> gateway["Novalnet API"]
    gateway -->|Return and webhook events| processor
    processor --> payments["commercetools Payments"]
    checkout --> orders["commercetools Orders"]
    processor --> orders
```

## Documentation

- [Novalnet Payment Connector Installation Guide (PDF)](https://www.novalnet.de/site_pdf/commercetools-novalnet-payments-connector_Installation_guide.pdf)
- [Installation and configuration guide](docs/novalnet-commercetools-installation.md)
- [Redirect payment storefront integration](docs/redirect-payment-integration.md)
- [commercetools Checkout Browser SDK](https://docs.commercetools.com/checkout/browser-sdk)

## Support

For more information about the integration, please contact [sales@novalnet.de](mailto:sales@novalnet.de), call +49 89 9230683-20 or visit our [contact page](https://www.novalnet.de/kontakt/sales).

Novalnet AG<br>
Zahlungsinstitut (ZAG)<br>
Gutenbergstraße 7<br>
D-85748 Garching<br>
Deutschland<br>
E-mail: sales@novalnet.de<br>
Tel: +49 89 9230683-20<br>
Web: [www.novalnet.de](https://www.novalnet.de/)

## License

The connector source code is licensed under the [MIT License](LICENSE).
