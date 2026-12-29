# Novalnet Payment Integration Enabler

The Enabler provides the frontend integration between commercetools Checkout and Novalnet's payment components. It is deployed as an assets application through commercetools Connect and is loaded by Checkout.

## Features

- Secure payment form rendering and inline credit card form.
- Credit card 3D Secure support.
- Dynamic payment method loading based on the merchant configuration.
- Direct and redirect payment initialization.
- Secure payment token generation and one-click shopping for supported methods.
- English and German payment component localization.

## Responsibilities

The Enabler is responsible for:

- Loading Novalnet frontend libraries.
- Rendering the supported payment method components.
- Collecting and tokenizing payment information where applicable.
- Initiating payment flows and communicating with the Processor.
- Passing payment results to commercetools Checkout.

Credit card information is collected using Novalnet's secure payment form.

## Supported Payment UI

The Enabler supports the Novalnet payment methods listed in the [main README](../README.md#integrated-payment-methods). Available methods are determined by the Novalnet project and the payment integrations activated in the commercetools Checkout application.

## Frontend Flow

```text
Storefront
    │
commercetools Checkout
    │
Novalnet Enabler
    │
Novalnet Processor
    │
Novalnet API
```

## Configuration

The Enabler receives the Checkout session, locale and Processor connection details from commercetools Checkout. Payment-specific configuration is supplied through the Processor, including test mode, credit card form options, 3D Secure and one-click shopping.

Configure the Novalnet credentials and payment options in the Processor application. Add your HTTPS storefront domains to the allowed domains of your Novalnet project before using the payment forms.

## Storefront integration

The Enabler supports both Complete Checkout and Payment Only integrations, including B2C and B2B storefronts.

For redirect payments, configure the payment return URL to the storefront page where Checkout is loaded. Resume the original Checkout session with the returned `paymentReference` and use the Checkout Browser SDK's completion, failure and cancellation events to handle the result in the storefront.

Refer to the [Redirect Payment Integration Guide](../docs/redirect-payment-integration.md) for setup instructions and examples.

## Documentation

- [Connector installation and configuration](../docs/novalnet-commercetools-installation.md)
- [Processor configuration](../processor/README.md)
- [Novalnet Payment Connector overview](../README.md)
