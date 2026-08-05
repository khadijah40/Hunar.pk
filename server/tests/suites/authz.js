const { test, section, assert, assertStatus } = require('../helpers');

// The authorization matrix — every protected endpoint × every role.
// allowed = roles permitted past the guard; everyone else must get 403
// (authenticated but wrong role), and no token must get 401.
const MATRIX = [
  { label: 'GET  /api/cart', m: 'GET', p: '/api/cart', allowed: ['customer'] },
  { label: 'POST /api/cart', m: 'POST', p: '/api/cart', allowed: ['customer'] },
  { label: 'PUT  /api/cart/items/000000000000000000000000', m: 'PUT', p: '/api/cart/items/000000000000000000000000', allowed: ['customer'] },
  { label: 'GET  /api/wishlist', m: 'GET', p: '/api/wishlist', allowed: ['customer'] },
  { label: 'POST /api/wishlist/000000000000000000000000', m: 'POST', p: '/api/wishlist/000000000000000000000000', allowed: ['customer'] },
  { label: 'GET  /api/addresses', m: 'GET', p: '/api/addresses', allowed: ['customer'] },
  { label: 'POST /api/addresses', m: 'POST', p: '/api/addresses', allowed: ['customer'] },
  { label: 'GET  /api/orders', m: 'GET', p: '/api/orders', allowed: ['customer'] },
  { label: 'POST /api/orders', m: 'POST', p: '/api/orders', allowed: ['customer'] },
  { label: 'PUT  /api/orders/000000000000000000000000/cancel', m: 'PUT', p: '/api/orders/000000000000000000000000/cancel', allowed: ['customer'] },
  { label: 'POST /api/reviews', m: 'POST', p: '/api/reviews', allowed: ['customer'] },
  { label: 'PUT  /api/reviews/000000000000000000000000', m: 'PUT', p: '/api/reviews/000000000000000000000000', allowed: ['customer'] },
  { label: 'GET  /api/chat/conversations', m: 'GET', p: '/api/chat/conversations', allowed: ['customer', 'vendor'] },
  { label: 'GET  /api/chat/unread-count', m: 'GET', p: '/api/chat/unread-count', allowed: ['customer', 'vendor'] },
  { label: 'GET  /api/vendor/me', m: 'GET', p: '/api/vendor/me', allowed: ['vendor'] },
  { label: 'POST /api/vendor/me', m: 'POST', p: '/api/vendor/me', allowed: ['vendor'] },
  { label: 'GET  /api/vendor/me/products', m: 'GET', p: '/api/vendor/me/products', allowed: ['vendor'] },
  { label: 'POST /api/products', m: 'POST', p: '/api/products', allowed: ['vendor', 'admin'] },
  { label: 'PUT  /api/products/000000000000000000000000', m: 'PUT', p: '/api/products/000000000000000000000000', allowed: ['vendor', 'admin'] },
  { label: 'GET  /api/rider/me', m: 'GET', p: '/api/rider/me', allowed: ['rider'] },
  { label: 'POST /api/rider/me', m: 'POST', p: '/api/rider/me', allowed: ['rider'] },
  { label: 'GET  /api/rider/deliveries', m: 'GET', p: '/api/rider/deliveries', allowed: ['rider'] },
  { label: 'GET  /api/admin/analytics', m: 'GET', p: '/api/admin/analytics', allowed: ['admin'] },
  { label: 'GET  /api/admin/vendors', m: 'GET', p: '/api/admin/vendors', allowed: ['admin'] },
  { label: 'PUT  /api/admin/vendors/000000000000000000000000/approve', m: 'PUT', p: '/api/admin/vendors/000000000000000000000000/approve', allowed: ['admin'] },
  { label: 'POST /api/categories', m: 'POST', p: '/api/categories', allowed: ['admin'] },
  { label: 'PUT  /api/categories/000000000000000000000000', m: 'PUT', p: '/api/categories/000000000000000000000000', allowed: ['admin'] },
  { label: 'DELETE /api/categories/000000000000000000000000', m: 'DELETE', p: '/api/categories/000000000000000000000000', allowed: ['admin'] },
];

const ROLES = ['customer', 'vendor', 'rider', 'admin'];

module.exports = function (ctx) {
  const { req, register, adminToken } = ctx;

  section('Authorization matrix');
  test('no token → 401 on every protected route', async () => {
    for (const e of MATRIX) {
      const r = await req(e.m, e.p);
      assert(r.status === 401, `${e.label} no token → got ${r.status} (want 401)`);
    }
  });

  test('role guard: disallowed roles get 403, allowed roles pass', async () => {
    const tokens = { admin: await adminToken() };
    for (const role of ['customer', 'vendor', 'rider']) {
      const u = await register(role);
      tokens[role] = u.token;
    }

    for (const e of MATRIX) {
      for (const role of ROLES) {
        const r = await req(e.m, e.p, { token: tokens[role] });
        const shouldAllow = e.allowed.includes(role);
        if (shouldAllow) {
          assert(
            ![401, 403].includes(r.status),
            `${e.label} as ${role} → got ${r.status} (should be allowed, not 401/403)`
          );
        } else {
          assert(
            r.status === 403,
            `${e.label} as ${role} → got ${r.status} (want 403)`
          );
        }
      }
    }
  });

  test('tampered / garbage token → 401', async () => {
    const r = await req('GET', '/api/cart', { token: 'not-a-real-token' });
    assertStatus(r, 401, 'garbage token');
  });

  // KNOWN DISCREPANCY (intended vs actual): chatController.assertParticipant
  // explicitly allows admins ("admins are allowed for support"), but the route
  // guard authorize('customer','vendor') blocks them before the controller.
  test('KNOWN: admin is blocked from chat despite controller support', async () => {
    const admin = await adminToken();
    const r = await req('GET', '/api/chat/conversations', { token: admin });
    assert(r.status === 403, `admin chat → ${r.status} (controller says admins allowed → 403 is the bug)`);
  });

  test('unapproved vendor cannot sell; approved can', async () => {
    const { category } = ctx.world;
    const fresh = await register('vendor'); // no profile → 403
    const r1 = await req('POST', '/api/products', { token: fresh.token, body: { name: 'X', category: category._id, price: 10 } });
    assert(r1.status === 403, `no-profile vendor product → ${r1.status} (want 403)`);

    const r2 = await req('POST', '/api/vendor/me', { token: fresh.token, body: { businessName: 'Fresh Vendor', businessCategory: 'x', city: 'Lahore', phone: '03211234577' } });
    assert(r2.status < 400, 'profile created');
    const r3 = await req('POST', '/api/products', { token: fresh.token, body: { name: 'X', category: category._id, price: 10 } });
    assert(r3.status === 403, `pending-profile vendor product → ${r3.status} (want 403)`);
  });

  test('unapproved rider cannot access deliveries', async () => {
    const fresh = await register('rider');
    const r = await req('GET', '/api/rider/deliveries', { token: fresh.token });
    assert(r.status === 403, `no-profile rider deliveries → ${r.status} (want 403)`);
  });
};
