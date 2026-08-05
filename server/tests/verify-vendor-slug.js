// Quick regression check for the vendor slug CastError fix.
const { init, assert, assertEq, assertStatus } = require('./helpers');

async function main() {
  const ctx = await init();
  const { req, register, adminToken } = ctx;

  const admin = await adminToken();
  const v = await register('vendor');
  await req('POST', '/api/vendor/me', {
    token: v.token,
    body: { businessName: "Alizeh and X's Kitchen", businessCategory: 'food', city: 'Lahore', phone: '03001234567' },
  });
  const list = await req('GET', '/api/admin/vendors', { token: admin });
  const profile = list.body.data.vendors.find((p) => p.user && p.user.email === v.email);
  if (!profile) throw new Error('vendor profile not found in admin list');
  await req('PUT', `/api/admin/vendors/${profile._id}/approve`, { token: admin });

  const slug = profile.slug || 'alizeh-and-xs-kitchen';

  const bySlug = await req('GET', `/api/vendors/${slug}`);
  assertStatus(bySlug, 200, `by slug (${slug})`);
  assertEq(bySlug.body.data.vendor.slug, slug, 'slug round-trip');

  const byId = await req('GET', `/api/vendors/${profile._id}`);
  assertStatus(byId, 200, 'by _id');

  const bogus = await req('GET', '/api/vendors/not-a-real-id');
  assertStatus(bogus, 404, 'bogus slug → 404 not 400');

  console.log('\n✓ vendor slug lookup fixed (slug → 200, _id → 200, bogus → 404)');
  await ctx.cleanup();
  process.exit(0);
}

main().catch((e) => {
  console.error('VERIFY FAILED:', e.message);
  process.exit(1);
});
