'use strict';
const got = require('got');
const _isEmpty = require('lodash.isempty');
const isObject = require('lodash.isobject');
const some = require('lodash.some');
const alphabetizeObjectKeys = require('alphabetize-object-keys');

const checkout = require('../apis/checkout');
const inquiry = require('../apis/inquiry');
const transfers = require('../apis/transfers');

const { generatePrivateKey, getClientBody } = require('../lib/utils');

const endpoints = Object.assign({}, checkout, inquiry, transfers);

const isEmpty = (value, defined) => {
  if (defined && isObject(value)) {
    return !some(value, function (value, key) {
      return value !== undefined;
    });
  }
  return _isEmpty(value);
};

const createApiFunction = (config) => {
  let customConfig = { headers: {} };
  return function (params = {}) {
    let payload = false;
    let inputs = {};

    if (config.body !== null) {
      if (config.default_body) {
        inputs = Object.assign({}, config.default_body, params);
      } else {
        inputs = Object.assign({}, params);
      }

      if (!(params instanceof Object)) {
        throw new TypeError('Argument: [ params(s) ] Should Be An Object Literal');
      }

      if (!isEmpty(inputs, true)) {
        const body = getClientBody(config, alphabetizeObjectKeys(inputs));
        payload = alphabetizeObjectKeys(body);
      } else {
        throw new TypeError('Argument: [ params(s) ] Not Meant To Be Empty!');
      }
    }

    if (payload === false) {
      payload = '{}';
    }

    if (config.authorization === 'SIGNATURE') {
      customConfig.headers.Authorization = `Bearer ${generatePrivateKey(this.privateKey, JSON.parse(payload))}`;
    }

    customConfig.body = payload;
    return this.httpClient[config.method](config.path, customConfig);
  };
};

function OPayError(message) {
  this.name = 'OPayError';
  this.message = message || '';
}

OPayError.prototype = Error.prototype;

class OPay {
  constructor(publicKey, privateKey, merchantID, appEnv = 'development') {
    const sandboxEnvironment = /^(?:development|local|dev|sandbox)$/i.test(appEnv);
    const productionEnvironment = /^(?:production|prod)$/i.test(appEnv);
    this.privateKey = privateKey;

    this.base_url = {
      production: 'https://cashierapi.opayweb.com/api/v3/',
    };

    const configuredSandbox = process.env.OPAY_SANDBOX_BASE_URL;
    let selectedBaseUrl = this.base_url.production;
    if (sandboxEnvironment) {
      let parsedSandbox;
      try {
        parsedSandbox = new URL(configuredSandbox);
      } catch {
        throw new Error('Sandbox requests are disabled unless OPAY_SANDBOX_BASE_URL is a valid HTTPS URL supplied by OPay.');
      }
      if (parsedSandbox.protocol !== 'https:' || !parsedSandbox.hostname ||
          parsedSandbox.username || parsedSandbox.password) {
        throw new Error('Sandbox requests require a valid HTTPS endpoint without embedded credentials.');
      }
      selectedBaseUrl = parsedSandbox.toString().replace(/\/?$/, '/');
    }
    if (!sandboxEnvironment && !productionEnvironment) {
      throw new Error('Environment must be development, local, dev, sandbox, production or prod.');
    }

    this.httpClientOptions = {
      prefixUrl: selectedBaseUrl,
      headers: {
        'Cache-Control': 'no-cache',
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${publicKey}`,
        MerchantID: merchantID,
      },
      mutableDefaults: true,
      hooks: {
        onError: [
          (error) => {
            const { response } = error;
            if (response && response.body) {
              error.name = 'OPayError';
              error.message = `${response.body.code}: ${response.body.message} (${error.statusCode})`;
            }
            return error;
          },
        ],
        afterResponse: [
          (response) => {
            if (response.body.code !== '00000') {
              let message = `${response.body.code}: ${response.body.message}`;
              throw new OPayError(message);
            }
            return response;
          },
        ],
      },
      responseType: 'json',
    };

    this.httpClient = got.extend(this.httpClientOptions);
  }

  mergeClientOptions(options) {
    this.httpClient = this.httpClient.extend(options);
  }
}

for (let endpoint in endpoints) {
  if (endpoints.hasOwnProperty(endpoint)) {
    OPay.prototype[endpoint] = createApiFunction(endpoints[endpoint]);
  }
}

module.exports = OPay;
