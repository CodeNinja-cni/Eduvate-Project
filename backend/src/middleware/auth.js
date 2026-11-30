const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';

/**
 * Authentication middleware: verifies the Bearer JWT token and attaches
 * the decoded user payload to req.user.
 *
 * On success: calls next() with req.user = { id, email, role, ... }
 * On failure: 401 Unauthorized
 */
function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required — no bearer token provided' });
  }

  const token = authHeader.slice('Bearer '.length).trim();

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role,
    };
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired — please log in again' });
    }
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid token' });
    }
    return res.status(401).json({ error: 'Authentication failed' });
  }
}

/**
 * Role-based authorization middleware.
 * Usage: router.get('/', authenticate, authorize('admin'), controller);
 * Or:    router.get('/', authenticate, authorize('admin', 'student'), controller);
 */
function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Forbidden — this action requires one of the following roles: ' +
          allowedRoles.join(', '),
      });
    }

    next();
  };
}

/**
 * Optional authentication: attaches req.user if a valid token is present,
 * but does not require one. Useful for endpoints that work for both
 * authenticated and anonymous users.
 */
function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.slice('Bearer '.length).trim();

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role,
    };
  } catch (err) {
    // Ignore invalid tokens — treat as unauthenticated
  }

  next();
}

module.exports = {
  authenticate,
  authorize,
  optionalAuth,
};
