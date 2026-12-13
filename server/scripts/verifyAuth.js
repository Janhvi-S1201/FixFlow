// End-to-end check of a RUNNING server. Creates one temporary user and deletes it afterwards.
const mongoose = require('mongoose');
const env = require('../config/env');
const { redact } = require('../config/db');

const BASE = process.env.BASE_URL || `http://localhost:${env.port}`;
const email = `verify-${Date.now()}@fixflow.test`;
const password = 'Verify-Pass-123';
let cookie = '';
let failures = 0;

const call = async (method, path, body, { csrf = true } = {}) => {
  const headers = { 'Content-Type': 'application/json' };
  if (csrf) headers['X-Requested-With'] = 'FixFlow';
  if (cookie) headers.Cookie = cookie;
  const res = await fetch(`${BASE}/api${path}`, {
    method,
    headers,
    body: body && JSON.stringify(body),
  });
  const setCookie = res.headers.get('set-cookie');
  if (setCookie) cookie = setCookie.split(';')[0].endsWith('=') ? '' : setCookie.split(';')[0];
  return { status: res.status, body: await res.json(), setCookie };
};

const check = (label, condition) => {
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${label}`);
  if (!condition) failures += 1;
};

(async () => {
  let r = await call('GET', '/health');
  check('health reports database connected', r.status === 200 && r.body.data.database === 'connected');

  r = await call('POST', '/auth/register', { name: 'Verify User', email, password, role: 'admin' });
  check('register returns 201', r.status === 201);
  check('requested admin role is ignored', r.body.data?.user.role === 'resident');
  check('no password hash in response', r.body.data && !('password' in r.body.data.user));
  check('session cookie is HttpOnly', /HttpOnly/i.test(r.setCookie || ''));

  r = await call('GET', '/auth/me');
  check('me returns the logged-in user', r.status === 200 && r.body.data.user.email === email);

  r = await call('POST', '/auth/register', { name: 'Verify User', email, password });
  check('duplicate email returns 409', r.status === 409);

  r = await call('POST', '/auth/logout');
  check('logout returns 200', r.status === 200);
  r = await call('GET', '/auth/me');
  check('me after logout returns 401', r.status === 401);

  r = await call('POST', '/auth/login', { email, password: 'Wrong-Pass-999' });
  check('wrong password returns 401', r.status === 401);
  r = await call('POST', '/auth/login', { email, password });
  check('correct login returns 200', r.status === 200);

  r = await call('POST', '/auth/logout', undefined, { csrf: false });
  check('request without CSRF header returns 403', r.status === 403);
})()
  .catch((error) => {
    console.error(`FAILED: ${redact(error.message)}`);
    failures += 1;
  })
  .finally(async () => {
    try {
      await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 10000 });
      await mongoose.connection.db.collection('users').deleteOne({ email });
      await mongoose.disconnect();
    } catch (error) {
      console.error(`Cleanup failed, remove ${email} manually: ${redact(error.message)}`);
    }
    console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
    process.exitCode = failures ? 1 : 0;
  });
