# Novalnet Payment Integration Processor

The Processor is a backend service based on [commercetools Connect](https://docs.commercetools.com/connect) that processes payment operations initiated through commercetools Checkout and communicates with the Novalnet Payment Gateway.

## Features

- Direct and redirect payment processing, including credit card 3D Secure.
- Payment authorization, capture, cancellation and refund operations.
- Configurable minimum amount for payment authorization.
- Guaranteed payment eligibility checks.
- Webhook processing and synchronization of commercetools Payments and Orders.
- Localized transaction and order payment comments in English and German.
- Saved payment management for supported payment methods.

## Running the Application

The Processor is deployed as a service application through commercetools Connect. Configure the environment variables defined in [connect.yaml](../connect.yaml) during installation. For local development, use the Node.js version specified in [package.json](package.json).

### commercetools API client permissions

Configure the API client with the following project scopes:

- `manage_payments`
- `manage_orders`
- `manage_types`
- `view_types`
- `view_sessions`
- `view_api_clients`
- `manage_checkout_payment_intents`
- `introspect_oauth_tokens`

## Authentication

The Processor uses commercetools authentication for its API integration:

- **OAuth 2.0:** Authenticates the connector with commercetools using the configured API client credentials.
- **Session:** Uses the active commercetools Checkout session for payment operations between the Enabler and Processor.
- **JWT:** Authenticates applicable commercetools management operations.

API credentials and access keys must be kept in the secured server-side configuration.

## Configuration

### commercetools configuration

Configure the endpoints for the region of your commercetools project. See the [main README](../README.md#commercetools-configuration) for regional URL examples.

| Variable | Description |
| --- | --- |
| `CTP_PROJECT_KEY` | commercetools project key. |
| `CTP_CLIENT_ID` | API client ID. |
| `CTP_CLIENT_SECRET` | API client secret. |
| `CTP_AUTH_URL` | OAuth authentication URL. |
| `CTP_API_URL` | Composable Commerce API URL. |
| `CTP_SESSION_URL` | Session API URL. |
| `CTP_CHECKOUT_URL` | Required Checkout API URL. |
| `CTP_JWKS_URL` | JWT public key URL. |
| `CTP_JWT_ISSUER` | Expected JWT issuer. |
| `MERCHANT_RETURN_URL` | Required fallback storefront checkout URL. Use an absolute HTTPS URL that loads Checkout. |

### Novalnet credentials

Obtain the credentials from the [Novalnet Admin Portal](https://admin.novalnet.de/) for your project.

| Variable | Description |
| --- | --- |
| `NOVALNET_PRODUCT_ACTIVATION_KEY` | Product activation key (API Signature). |
| `NOVALNET_PAYMENT_ACCESS_KEY` | Payment access key. |
| `NOVALNET_TARIFF_KEY` | Tariff ID. |
| `NOVALNET_CLIENT_KEY` | Client key for the frontend payment integration. |
| `NOVALNET_WEBHOOK_TEST_MODE` | Manual webhook test mode: `1` = test, `0` = live (default). |

### Additional configuration

| Variable | Description | Default |
| --- | --- | --- |
| `LOGGER_LEVEL` | Logging level for the Processor. | `info` |
| `HEALTH_CHECK_TIMEOUT` | Health check timeout in milliseconds. | `5000` |
| `NOVALNET_API_BASE_URL` | HTTPS base URL for the Novalnet API, including `/v2`. | `https://payport.novalnet.de/v2` |
| `NOVALNET_WEBHOOK_HOST` | Novalnet webhook source hostname. | `pay-nn.de` |
| `NOVALNET_TRANSACTION_CUSTOM_TYPE_KEY` | Custom Type key for payment transaction comments. | `novalnet-custom-field` |
| `NOVALNET_ORDER_CUSTOM_TYPE_KEY` | Custom Type key for order payment comments. | `order-payment-comments` |

These settings are optional. Retain the defaults unless your deployment requires a different configuration.

### Payment method configuration

The following options are available for applicable payment methods. Refer to [connect.yaml](../connect.yaml) for the exact configuration names, supported methods and defaults.

| Variable or suffix | Purpose |
| --- | --- |
| `*_TEST_MODE` | Enable test mode (`1`) or live mode (`0`). |
| `*_PAYMENT_ACTION` | Immediate payment (`payment`) or authorization for later capture (`authorize`). |
| `*_PAYMENT_ACTION_MINIMUM_AMOUNT` | Minimum amount for authorization, expressed in the smallest currency unit. |
| `*_DUE_DATE` | Number of days applicable to the payment method's due date. |
| `*_FORCE_NON_GUARANTEED_PAYMENT` | Allow non-guaranteed payment when guarantee requirements are not met. |
| `*_MINIMUM_ORDER_AMOUNT` | Minimum order amount for guaranteed payments, expressed in cents. |
| `*_ALLOW_B2B_CUSTOMERS` | Allow eligible business customers to use guaranteed payments. |
| `*_ONE_CLICK_SHOPPING` | Allow customers to save and reuse payment details for supported methods. |
| `NOVALNET_CREDITCARD_ENFORCE_3D_SECURE_PAYMENT_OUTSIDE_EU` | Enforce 3D Secure for cards issued outside the EU. |
| `NOVALNET_CREDITCARD_DISPLAY_INLINE_CREDITCARD_FORM` | Enable the inline credit card form layout. |

For example, to configure authorization for Direct Debit SEPA:

```text
NOVALNET_SEPA_PAYMENT_ACTION=authorize
NOVALNET_SEPA_PAYMENT_ACTION_MINIMUM_AMOUNT=10000
```

This example uses an amount of 100.00 for a currency with two decimal places.

## Payment returns and webhook notifications

Set the Checkout application's Payment return URL to the storefront checkout page and configure `MERCHANT_RETURN_URL` as the fallback. See the [Redirect Payment Integration Guide](../docs/redirect-payment-integration.md) for storefront integration requirements.

Use `NOVALNET_WEBHOOK_TEST_MODE=1` only for manual webhook testing. Set it to `0` before going live.

## Documentation

- [Connector installation and configuration](../docs/novalnet-commercetools-installation.md)
- [Redirect payment integration](../docs/redirect-payment-integration.md)
- [Novalnet Payment Connector overview](../README.md)
