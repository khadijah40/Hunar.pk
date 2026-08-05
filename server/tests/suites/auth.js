const { test, section, assert, assertEq, assertStatus } = require('../helpers');

module.exports = function (ctx) {
  const { req, register, models } = ctx;

  section('Auth');
  test('register customer succeeds with token + cookie', async () => {
    const r = await register('customer');
    assertStatus(r, 201, 'register');
    assert(r.body.data.accessToken, 'access token returned');
    assertEq(r.body.data.user.role, 'customer', 'role');
    assert(r.setCookie && r.setCookie.includes('refreshToken='), 'refresh cookie set');
  });

  test('register vendor + rider set correct roles', async () => {
    const v = await register('vendor');
    const ri = await register('rider');
    assertEq(v.body.data.user.role, 'vendor', 'vendor role');
    assertEq(ri.body.data.user.role, 'rider', 'rider role');
  });

  test('cannot register as admin', async () => {
    const r = await register('customer', { role: 'admin' });
    assertStatus(r, 400, 'admin role must be rejected');
  });

  test('duplicate email → 409', async () => {
    const first = await register('customer');
    const dup = await req('POST', '/api/auth/register', {
      body: { name: 'Dup', email: first.email, password: 'Passw0rd!' },
    });
    assertStatus(dup, 409, 'duplicate email');
  });

  test('validation errors rejected (bad email / short pw / weak pw)', async () => {
    assertStatus(await req('POST', '/api/auth/register', { body: { name: 'X', email: 'nope', password: 'Passw0rd!' } }), 400, 'bad email');
    assertStatus(await req('POST', '/api/auth/register', { body: { name: 'X', email: 'a@b.co', password: 'short' } }), 400, 'short pw');
    assertStatus(await req('POST', '/api/auth/register', { body: { name: 'X', email: 'a@b.co', password: 'alllowercase1' } }), 400, 'no uppercase');
  });

  test('login: success, wrong password, unknown email', async () => {
    const u = await register('customer');
    const ok = await req('POST', '/api/auth/login', { body: { email: u.email, password: u.password } });
    assertStatus(ok, 200, 'login ok');
    assert(ok.body.data.accessToken, 'token on login');

    const bad = await req('POST', '/api/auth/login', { body: { email: u.email, password: 'WrongPass1' } });
    assertStatus(bad, 401, 'wrong password');

    const unknown = await req('POST', '/api/auth/login', { body: { email: 'ghost@test.local', password: 'WrongPass1' } });
    assertStatus(unknown, 401, 'unknown email');
    assertEq(bad.body.message, unknown.body.message, 'no user enumeration (same message)');
  });

  test('deactivated and blocked accounts cannot log in', async () => {
    const a = await register('customer');
    await models.User.updateOne({ email: a.email }, { $set: { isActive: false } });
    assertStatus(await req('POST', '/api/auth/login', { body: { email: a.email, password: a.password } }), 403, 'deactivated');

    const b = await register('customer');
    await models.User.updateOne({ email: b.email }, { $set: { isBlocked: true } });
    assertStatus(await req('POST', '/api/auth/login', { body: { email: b.email, password: b.password } }), 403, 'blocked');
  });

  test('refresh-token rotates and invalidates the old cookie', async () => {
    const u = await register('customer');
    const cookie = ctx.cookieOf(u.setCookie, 'refreshToken');
    assert(cookie, 'have refresh cookie');

    const r1 = await req('POST', '/api/auth/refresh-token', { headers: { Cookie: `refreshToken=${cookie}` } });
    assertStatus(r1, 200, 'refresh #1');
    assert(r1.body.data.accessToken, 'new access token');
    const cookie2 = ctx.cookieOf(r1.setCookie, 'refreshToken');
    assert(cookie2 && cookie2 !== cookie, 'cookie rotated');

    // Old cookie must now be dead (rotation).
    const r2 = await req('POST', '/api/auth/refresh-token', { headers: { Cookie: `refreshToken=${cookie}` } });
    assertStatus(r2, 401, 'old cookie rejected after rotation');
  });

  test('refresh without cookie → 401', async () => {
    assertStatus(await req('POST', '/api/auth/refresh-token'), 401, 'no cookie');
  });

  test('logout invalidates the refresh token', async () => {
    const u = await register('customer');
    const cookie = ctx.cookieOf(u.setCookie, 'refreshToken');
    const out = await req('POST', '/api/auth/logout', { headers: { Cookie: `refreshToken=${cookie}` } });
    assertStatus(out, 200, 'logout');
    const after = await req('POST', '/api/auth/refresh-token', { headers: { Cookie: `refreshToken=${cookie}` } });
    assertStatus(after, 401, 'refresh after logout');
  });

  test('forgot-password does not reveal whether email exists', async () => {
    const r = await req('POST', '/api/auth/forgot-password', { body: { email: 'nonexistent@test.local' } });
    assertStatus(r, 200, 'unknown email');
    assert(r.body.message.includes('If an account'), 'generic message');
  });

  test('full forgot → reset cycle works, new password required', async () => {
    const u = await register('customer');

    // Capture the dev console reset link.
    const captured = [];
    const orig = console.log;
    console.log = (...a) => captured.push(a.join(' '));
    const r = await req('POST', '/api/auth/forgot-password', { body: { email: u.email } });
    console.log = orig;
    assertStatus(r, 200, 'forgot-password');

    const line = captured.find((l) => l.includes('reset-password'));
    assert(line, `reset link logged (captured ${captured.length} lines)`);
    const token = line.match(/reset-password\/([a-f0-9]+)/)[1];

    const weak = await req('POST', `/api/auth/reset-password/${token}`, { body: { password: 'short' } });
    assertStatus(weak, 400, 'weak reset password');

    const reset = await req('POST', `/api/auth/reset-password/${token}`, { body: { password: 'NewPassw0rd!' } });
    assertStatus(reset, 200, 'reset password');

    assertStatus(await req('POST', '/api/auth/login', { body: { email: u.email, password: 'NewPassw0rd!' } }), 200, 'login with new pw');
    assertStatus(await req('POST', '/api/auth/login', { body: { email: u.email, password: u.password } }), 401, 'old pw invalid');
  });

  test('reset with bogus/expired token → 400', async () => {
    const r = await req('POST', '/api/auth/reset-password/abc123', { body: { password: 'NewPassw0rd!' } });
    assertStatus(r, 400, 'bogus token');
  });
};
