/**
 * Applied before any module loads so a developer .env, including a hosted
 * MongoDB URI, is never read by the test suite.
 */
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-value';
process.env.JWT_EXPIRES_IN = '1h';
process.env.BCRYPT_COST = '4';
process.env.COOKIE_SECURE = 'false';
process.env.CORS_ORIGIN = 'http://localhost:5173';
process.env.PORT = '0';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:9/auth-tests-not-started';
