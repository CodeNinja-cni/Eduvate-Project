const express = require('express');

/**
 * Express 4 does not forward rejected promises from async handlers to the
 * error middleware. This helper wraps every handler so thrown errors and
 * rejected promises reach the central error handler instead of hanging the
 * request (or crashing the process on an unhandled rejection).
 */
function wrap(fn) {
  if (typeof fn !== 'function') return fn;
  // Preserve error-handling middleware (4-arg signature).
  if (fn.length === 4) return fn;
  return function asyncWrapped(req, res, next) {
    try {
      const result = fn(req, res, next);
      if (result && typeof result.then === 'function') result.catch(next);
    } catch (err) {
      next(err);
    }
  };
}

function asyncRouter() {
  const router = express.Router();
  const methods = ['get', 'post', 'put', 'patch', 'delete', 'all', 'use'];
  for (const method of methods) {
    const original = router[method].bind(router);
    router[method] = (...args) => original(...args.map(wrap));
  }
  return router;
}

module.exports = { asyncRouter, wrap };
