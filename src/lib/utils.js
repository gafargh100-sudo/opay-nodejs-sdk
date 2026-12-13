const sortBy = require('lodash.sortby');
const getKeys = require('lodash.keys');
const forEach = require('lodash.foreach');
const crypto = require('crypto');

const sortObjectAlphabetically = (map) => {
  const keys = sortBy(getKeys(map), (a) => a);
  const newmap = {};
  forEach(keys, (k) => {
    newmap[k] = map[k];
  });
  return newmap;
};

const getDeep = (obj, key) =>
  key.split('.').reduce((value, part) => {
    if (value === null || value === undefined || typeof value !== 'object') {
      return undefined;
    }
    return value[part];
  }, obj);

const setDeep = (obj, key, value) => {
  const parts = key.split('.');
  let target = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const part = parts[i];
    if (!target[part] || typeof target[part] !== 'object' || Array.isArray(target[part])) {
      target[part] = {};
    }
    target = target[part];
  }
  target[parts[parts.length - 1]] = value;
};

const generatePrivateKey = (key, data) => {
  return crypto.createHmac('sha512', key).update(JSON.stringify(data)).digest('hex');
};

const isLiteralFalsey = (variable) => {
  return variable === '' || variable === false || variable === 0;
};

const checkTypeName = (target, type) => {
  let typeName = '';
  if (isLiteralFalsey(target)) {
    typeName = typeof target;
  } else {
    typeName = '' + (target && target.constructor.name);
  }
  return !!(typeName.toLowerCase().indexOf(type) + 1);
};

const isTypeOf = (value, type) => {
  let result = false;
  type = type || [];

  if (typeof type === 'object') {
    if (typeof type.length !== 'number') return result;
    let bitPiece = 0;
    type = [].slice.call(type);
    type.forEach((_type) => {
      if (typeof _type === 'function') {
        _type = (_type.name || _type.displayName).toLowerCase();
      }
      bitPiece |= 1 * checkTypeName(value, _type);
    });
    result = !!bitPiece;
  } else {
    if (typeof type === 'function') {
      type = (type.name || type.displayName).toLowerCase();
    }
    result = checkTypeName(value, type);
  }
  return result;
};

const isNullOrUndefined = (value) => {
  return isTypeOf(value, ['undefined', 'null']);
};

const getClientBody = (config, inputs) => {
  const body = {};

  for (const input in config.body) {
    if (!Object.prototype.hasOwnProperty.call(config.body, input)) continue;

    const key = input.replace(/\$$/, '');
    const value = getDeep(inputs, key);
    const type = config.body[input];
    const required = input.endsWith('$');

    if (isNullOrUndefined(value) || value === '') {
      if (required) {
        throw new Error(`Param: ${key} is required but not provided; please provide as needed`);
      }
      continue;
    }

    if (!isTypeOf(value, type)) {
      throw new Error(`Key: "${key}" is not of type ${type.name || type}; please provide a valid value`);
    }

    setDeep(body, key, value);
  }

  return JSON.stringify(body);
};

module.exports = {
  generatePrivateKey,
  getClientBody,
  sortObjectAlphabetically,
};
