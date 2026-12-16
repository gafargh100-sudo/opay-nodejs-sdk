# OPay Node.js SDK (legacy cashier API)

This package is a community-maintained Node.js client for an older OPay Cashier API v3 integration. It is not an official OPay SDK.

## Important compatibility and security warning

The code currently targets the legacy `https://cashierapi.opayweb.com/api/v3/` host and creates request signatures using HMAC-SHA512. The currently accessible official OPay Offline API documentation describes `https://payapi.opayweb.com` and an RSA-based encrypted request/response flow. OPay documents multiple integration products, so these may be different products rather than a direct version change; the merchant account's assigned integration guide must decide compatibility. See [OPay API Basics](https://documentation.opayweb.com/doc/offline/api-basics.html), [Authentication](https://documentation.opayweb.com/doc/offline/authentication.html) and [POS Integration](https://documentation.opayweb.com/doc/offline/pos-api.html).

Before using this package for any live transaction, obtain written confirmation from OPay that your merchant account is provisioned for this legacy API v3 integration and that the configured production endpoint is correct. Do not assume that this package is compatible with the current OPay API simply because the package installs or builds.

The historical sandbox hostname used by this repository was configured over plain HTTP and could not be resolved during this review. That insecure default has been removed. Sandbox mode now refuses to start unless `OPAY_SANDBOX_BASE_URL` is explicitly set to an HTTPS endpoint supplied by OPay.

## Installation

```bash
npm install opay-node
```

## Configuration

Never hard-code your private key, public key or merchant ID in source code. Load credentials from a secret manager or protected environment variables:

```js
const OPay = require('opay-node');

const opay = new OPay(
  process.env.OPAY_PUBLIC_KEY,
  process.env.OPAY_PRIVATE_KEY,
  process.env.OPAY_MERCHANT_ID,
  process.env.OPAY_ENVIRONMENT || 'production'
);
```

For sandbox testing, set an HTTPS sandbox URL explicitly:

```bash
export OPAY_ENVIRONMENT=development
export OPAY_SANDBOX_BASE_URL='https://SANDBOX-HOST-PROVIDED-BY-OPAY/api/v3/'
```

Do not replace the placeholder with an unverified hostname. If OPay does not provide a supported HTTPS sandbox URL for this legacy API, do not use sandbox mode.

## Available methods

The SDK exposes legacy checkout, inquiry and transfer methods, including transaction initialization/status, bank and country lookup, wallet transfers and bank transfers. Review each method's request schema against your current merchant integration guide before use.

## Development

```bash
npm install
npm test
npm run build
```

CI tests payload helpers and verifies sandbox transport configuration on Node.js 20 and 22.

## Release limitations

- No current OPay certification or compatibility statement is available in this repository.
- No live payment or transfer has been executed as part of these checks.
- The SDK's current API protocol must be compared with the merchant's current OPay integration guide before release.
- This project has no committed npm lockfile yet; CI installs the package manifest without a frozen lockfile.
- Treat the SDK as an experimental legacy adapter until the endpoint, cryptographic protocol, error handling and webhook verification have been independently reviewed.
