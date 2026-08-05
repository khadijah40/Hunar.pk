const { test, section, assert, assertEq, assertStatus } = require('../helpers');

module.exports = function (ctx) {
  const { req, world } = ctx;
  const { category, v1, v2, p1, p2, v1Profile, v2Profile } = world;

  section('Public browsing');
  test('categories list + detail', async () => {
    const list = await req('GET', '/api/categories');
    assertStatus(list, 200, 'categories');
    assert(list.body.data.some((c) => c._id === category._id), 'created category present');
    const one = await req('GET', `/api/categories/${category._id}`);
    assertStatus(one, 200, 'category detail');
  });

  test('products list contains seeded products', async () => {
    const r = await req('GET', '/api/products');
    assertStatus(r, 200, 'products');
    const ids = r.body.data.products.map((p) => p._id);
    assert(ids.includes(p1._id) && ids.includes(p2._id), 'both products present');
  });

  test('product filters: search, category slug, price range, vendor', async () => {
    const bySearch = await req('GET', `/api/products?search=${encodeURIComponent('Alpha')}`);
    assert(bySearch.body.data.products.some((p) => p._id === p1._id), 'search finds p1');

    const byCat = await req('GET', `/api/products?category=${encodeURIComponent(category.slug)}`);
    assert(byCat.body.data.products.some((p) => p._id === p1._id), 'category slug filter works');

    const byPrice = await req('GET', '/api/products?minPrice=250&maxPrice=350');
    assert(byPrice.body.data.products.some((p) => p._id === p1._id), 'price range finds p1');
    assert(!byPrice.body.data.products.some((p) => p._id === p2._id), 'price range excludes p2');

    const byVendor = await req('GET', `/api/products/vendor/${v1.user.id}`);
    assert(byVendor.body.data.products.some((p) => p._id === p1._id), 'vendor products');
  });

  test('product detail', async () => {
    const r = await req('GET', `/api/products/${p1._id}`);
    assertStatus(r, 200, 'product detail');
    assertEq(r.body.data.name, p1.name, 'name');
    assertStatus(await req('GET', '/api/products/000000000000000000000000'), 404, 'missing product');
  });

  test('vendor list only shows approved, top vendors work', async () => {
    const r = await req('GET', '/api/vendors');
    assertStatus(r, 200, 'vendors');
    const names = r.body.data.vendors.map((v) => v.businessName);
    assert(names.includes(v1Profile.businessName), 'approved vendor visible');
    const top = await req('GET', '/api/vendors/top');
    assertStatus(top, 200, 'top vendors');
  });

  test('vendor page works by slug AND by _id (regression: CastError fix)', async () => {
    const bySlug = await req('GET', `/api/vendors/${v1Profile.slug}`);
    assertStatus(bySlug, 200, `vendor by slug "${v1Profile.slug}"`);
    assertEq(bySlug.body.data.vendor.slug, v1Profile.slug, 'slug round-trip');
    assert(Array.isArray(bySlug.body.data.products), 'products included');

    const byId = await req('GET', `/api/vendors/${v1Profile._id}`);
    assertStatus(byId, 200, 'vendor by _id');

    const bogus = await req('GET', '/api/vendors/not-a-real-slug-here');
    assertStatus(bogus, 404, 'bogus slug → 404 (not 400 CastError)');
  });

  test('unapproved/pending vendors are NOT publicly listed', async () => {
    const { adminToken, req: rq } = ctx;
    // register + profile but do NOT approve
    const fresh = await ctx.register('vendor');
    await rq('POST', '/api/vendor/me', {
      token: fresh.token,
      body: { businessName: 'Pending Vendor X', businessCategory: 'x', city: 'Lahore', phone: '03211234588' },
    });
    const list = await rq('GET', '/api/vendors');
    assert(!list.body.data.vendors.some((v) => v.businessName === 'Pending Vendor X'), 'pending vendor hidden');
    void adminToken;
  });

  test('public product listing excludes inactive/unavailable', async () => {
    const r = await req('PUT', `/api/products/${p2._id}`, { token: v2.token, body: { isAvailable: false } });
    assertStatus(r, 200, 'deactivate p2');
    const list = await req('GET', '/api/products');
    assert(!list.body.data.products.some((p) => p._id === p2._id), 'deactivated product hidden');
    // restore
    await req('PUT', `/api/products/${p2._id}`, { token: v2.token, body: { isAvailable: true } });
  });
};
