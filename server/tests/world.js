// Build a realistic test world over the API: admin, approved vendors with
// products, an approved rider, and a customer. Returns tokens + ids so suites
// can run flows without re-seeding.
async function buildWorld(ctx) {
  const { req, register, adminToken } = ctx;
  const admin = await adminToken();

  const catRes = await req('POST', '/api/categories', {
    token: admin,
    body: { name: `Category ${Date.now()}` },
  });
  if (catRes.status >= 400) throw new Error(`category create failed: ${JSON.stringify(catRes.body)}`);
  const category = catRes.body.data;

  // Two vendors → one product each (finite stock for order-flow tests).
  const v1 = await register('vendor');
  const v2 = await register('vendor');
  const mkVendor = async (v, businessName, phone) => {
    const r = await req('POST', '/api/vendor/me', {
      token: v.token,
      body: { businessName, businessCategory: 'food', city: 'Lahore', phone },
    });
    if (r.status >= 400) throw new Error(`vendor profile failed: ${JSON.stringify(r.body)}`);
    return r.body.data;
  };
  const v1Profile = await mkVendor(v1, 'Vendor Alpha', '03211234561');
  const v2Profile = await mkVendor(v2, 'Vendor Beta', '03211234562');

  const vlist = await req('GET', '/api/admin/vendors?status=all', { token: admin });
  for (const p of vlist.body.data.vendors) {
    if (p.user && [v1.email, v2.email].includes(p.user.email)) {
      await req('PUT', `/api/admin/vendors/${p._id}/approve`, { token: admin });
    }
  }

  const mkProduct = async (token, name, price, stock, categoryId) => {
    const r = await req('POST', '/api/products', {
      token,
      body: { name, category: categoryId, price, stock },
    });
    if (r.status >= 400) throw new Error(`product create failed: ${JSON.stringify(r.body)}`);
    return r.body.data;
  };
  const p1 = await mkProduct(v1.token, 'Alpha Product', 300, 10, category._id);
  const p2 = await mkProduct(v2.token, 'Beta Product', 200, 5, category._id);

  const customer = await register('customer');
  const rider = await register('rider');
  const rr = await req('POST', '/api/rider/me', {
    token: rider.token,
    body: { phone: '03211234563', vehicleType: 'bike' },
  });
  if (rr.status >= 400) throw new Error(`rider profile failed: ${JSON.stringify(rr.body)}`);

  const rlist = await req('GET', '/api/admin/riders?status=all', { token: admin });
  for (const p of rlist.body.data.riders) {
    if (p.user && p.user.email === rider.email) {
      await req('PUT', `/api/admin/riders/${p._id}/approve`, { token: admin });
    }
  }

  return {
    admin,
    category,
    v1,
    v2,
    v1Profile,
    v2Profile,
    p1,
    p2,
    customer,
    rider,
  };
}

module.exports = { buildWorld };
