module.exports = {
  __esModule: true,
  default: new Proxy({}, { get: (_target, property) => `nn-${String(property)}` }),
};
