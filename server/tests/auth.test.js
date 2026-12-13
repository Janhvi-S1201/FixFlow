const { useTestDatabase, post, request } = require('./helpers');
const jwt = require('jsonwebtoken');
const createApp = require('../app');
const User = require('../models/User');

useTestDatabase();

let app;
beforeEach(() => {
  app = createApp(); // fresh rate-limit counters for every test
});

const resident = { name: 'Asha Rao', email: 'asha@example.com', password: 'Secret123' };
const register = (agent, overrides = {}) =>
  post(agent, '/api/auth/register').send({ ...resident, ...overrides });
const login = (agent, body = resident) =>
  post(agent, '/api/auth/login').send({ email: body.email, password: body.password });

describe('registration', () => {
  test('creates a resident, sets an HttpOnly cookie, hides the password', async () => {
    const res = await register(request(app));
    expect(res.status).toBe(201);
    expect(res.body.data.user).toMatchObject({ email: resident.email, role: 'resident' });
    expect(res.body.data.user.password).toBeUndefined();
    expect(res.headers['set-cookie'][0]).toMatch(/fixflow_token=.+HttpOnly.+SameSite=Lax/);

    const stored = await User.findOne({ email: resident.email }).select('+password');
    expect(stored.password).not.toBe(resident.password);
    expect(stored.password).toMatch(/^\$2[aby]\$12\$/);
  });

  test('ignores privileged fields', async () => {
    const res = await register(request(app), { role: 'admin', isActive: false });
    expect(res.body.data.user).toMatchObject({ role: 'resident', isActive: true });
  });

  test('rejects a duplicate email regardless of case', async () => {
    await register(request(app));
    const res = await register(request(app), { email: 'ASHA@Example.com' });
    expect(res.status).toBe(409);
  });

  test('handles two simultaneous registrations', async () => {
    const results = await Promise.all([register(request(app)), register(request(app))]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await User.countDocuments()).toBe(1);
  });

  test.each([
    ['invalid email', { email: 'not-an-email' }, 'email'],
    ['array email', { email: ['a@example.com'] }, 'email'],
    ['short password', { password: 'Ab1' }, 'password'],
    ['password without a number', { password: 'onlyletters' }, 'password'],
    ['over-long password', { password: `a1${'x'.repeat(80)}` }, 'password'],
    ['missing password', { password: undefined }, 'password'],
    ['missing name', { name: undefined }, 'name'],
    ['bad phone', { phone: 'abc' }, 'phone'],
  ])('rejects %s', async (_label, overrides, field) => {
    const res = await register(request(app), overrides);
    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.field)).toContain(field);
  });
});

describe('login, session and logout', () => {
  test('full session lifecycle', async () => {
    await register(request(app));
    const agent = request.agent(app);

    expect((await login(agent)).status).toBe(200);
    const me = await agent.get('/api/auth/me');
    expect(me.body.data.user.email).toBe(resident.email);
    expect(me.body.data.user.password).toBeUndefined();

    expect((await post(agent, '/api/auth/logout')).status).toBe(200);
    expect((await agent.get('/api/auth/me')).status).toBe(401);
  });

  test('gives the same answer for a wrong password and an unknown email', async () => {
    await register(request(app));
    const wrong = await login(request(app), { ...resident, password: 'Wrong1234' });
    const unknown = await login(request(app), { ...resident, email: 'nobody@example.com' });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body).toEqual(unknown.body);
  });

  test('rejects query operator injection', async () => {
    await register(request(app));
    const res = await post(request(app), '/api/auth/login')
      .send({ email: { $ne: null }, password: { $ne: null } });
    expect(res.status).toBe(400);
  });

  test('blocks deactivated users, including existing sessions', async () => {
    const agent = request.agent(app);
    await register(agent);
    await User.updateOne({ email: resident.email }, { isActive: false });

    expect((await agent.get('/api/auth/me')).status).toBe(401);
    expect((await login(request(app))).status).toBe(403);
  });

  test('limits repeated failed logins', async () => {
    const attempts = [];
    for (let i = 0; i < 11; i += 1) {
      attempts.push((await login(request(app))).status);
    }
    expect(attempts.slice(0, 10)).toEqual(Array(10).fill(401));
    expect(attempts[10]).toBe(429);
  });
});

describe('tokens', () => {
  const secret = process.env.JWT_SECRET;
  const meWith = (token) =>
    request(app).get('/api/auth/me').set('Cookie', `fixflow_token=${token}`);

  test.each([
    ['missing', () => ''],
    ['garbage', () => 'abc.def.ghi'],
    ['expired', (id) => jwt.sign({ sub: id, exp: Math.floor(Date.now() / 1000) - 60 }, secret)],
    ['wrongly signed', (id) => jwt.sign({ sub: id }, 'a-different-secret-of-decent-length!!')],
    ['unsigned', (id) => jwt.sign({ sub: id }, null, { algorithm: 'none' })],
  ])('rejects a %s token', async (_label, makeToken) => {
    const user = await User.create(resident);
    expect((await meWith(makeToken(String(user._id)))).status).toBe(401);
  });
});

describe('request hardening', () => {
  test('blocks writes without the CSRF header', async () => {
    const res = await request(app).post('/api/auth/register').send(resident);
    expect(res.status).toBe(403);
    expect(await User.countDocuments()).toBe(0);
  });

  test('blocks writes from an unapproved origin', async () => {
    const res = await register(request(app)).set('Origin', 'https://evil.example');
    expect(res.status).toBe(403);
  });

  test('allows CORS only for approved origins', async () => {
    const ok = await request(app).get('/api/health').set('Origin', 'http://localhost:5173');
    const bad = await request(app).get('/api/health').set('Origin', 'https://evil.example');
    expect(ok.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(bad.headers['access-control-allow-origin']).toBeUndefined();
  });

  test('returns safe JSON errors', async () => {
    const malformed = await post(request(app), '/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{bad');
    expect(malformed.status).toBe(400);
    expect((await post(request(app), '/api/auth/login')).status).toBe(400);
    const missing = await request(app).get('/api/nope');
    expect(missing.status).toBe(404);
    expect(missing.body).toEqual({ success: false, message: 'Route not found' });
  });
});
