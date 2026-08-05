// Smoke test — verify the harness boots and the DB is actually isolated.
const { init, test, section, runAll, assert, assertEq, assertStatus } = require('./helpers');

async function main() {
  const ctx = await init();
  const { req, register, adminToken, models } = ctx;

  section('Smoke');
  test('health endpoint', async () => {
    const r = await req('GET', '/api/health');
    assertStatus(r, 200, 'health');
  });

  test('registers a customer', async () => {
    const r = await register('customer');
    assertStatus(r, 201, 'register');
    assert(r.body.data.accessToken, 'access token present');
    assertEq(r.body.data.user.role, 'customer', 'role');
  });

  test('protected route blocks no-token and admits token', async () => {
    const anon = await req('GET', '/api/cart');
    assertStatus(anon, 401, 'no token');
    const u = await register('customer');
    const authed = await req('GET', '/api/cart', { token: u.token });
    assertStatus(authed, 200, 'with token');
  });

  test('admin token works on admin route', async () => {
    const token = await adminToken();
    const r = await req('GET', '/api/admin/analytics', { token });
    assertStatus(r, 200, 'admin analytics');
  });

  test('test DB is isolated (hunar_test, not hunar)', async () => {
    const dbName = models.User.db.name;
    console.log(`    (connected db: ${dbName})`);
    assertEq(dbName, 'hunar_test', 'db name');
    const count = await models.User.countDocuments({});
    assert(count >= 2, `expected seeded users, found ${count}`);
  });

  const failures = await runAll();
  await ctx.cleanup();
  process.exit(failures ? 1 : 0);
}

main().catch((e) => {
  console.error('SMOKE CRASH:', e);
  process.exit(1);
});
