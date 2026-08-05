// ── Test harness: boots the real Express app against an isolated DB ─────
// Strategy: read the production MONGODB_URI from .env, swap the database name
// (hunar -> hunar_test) so nothing touches live data, set NODE_ENV=test (which
// also disables the rate limiters), then require the real app in-process on a
// random port. All suites run over real HTTP via fetch.
const path = require('path');
const fs = require('fs');

const swapDb = (uri, newDb) => {
  const q = uri.indexOf('?');
  const base = q === -1 ? uri : uri.slice(0, q);
  const query = q === -1 ? '' : uri.slice(q);
  const schemeEnd = base.indexOf('://') + 3;
  const lastSlash = base.lastIndexOf('/');
  const newBase =
    lastSlash > schemeEnd ? base.slice(0, lastSlash + 1) + newDb : base + '/' + newDb;
  return newBase + query;
};

// ── Tiny test runner ──────────────────────────────────────────────────────
const tests = [];
let current = '';

function test(name, fn) {
  tests.push({ name: `  ${name}`, fn });
}

function section(title) {
  current = title;
  tests.push({ section: title });
}

async function runAll(opts = {}) {
  let passed = 0;
  const failures = [];
  const started = Date.now();
  for (const t of tests) {
    if (t.section) {
      console.log(`\n── ${t.section} ─${'─'.repeat(Math.max(0, 50 - t.section.length))}`);
      continue;
    }
    if (opts.filter && !t.name.includes(opts.filter)) continue;
    try {
      await t.fn();
      passed++;
      console.log(`  \x1b[32m✓\x1b[0m ${t.name.trim()}`);
    } catch (err) {
      failures.push({ name: t.name.trim(), error: err });
      console.log(`  \x1b[31m✗\x1b[0m ${t.name.trim()}`);
      const msg = String((err && err.stack) || err).split('\n').slice(0, 4).join('\n    ');
      console.log(`    ${msg}`);
    }
  }
  const total = tests.filter((t) => !t.section).length;
  console.log(`\n${'─'.repeat(56)}`);
  console.log(`\x1b[1m${passed}/${total} passed\x1b[0m in ${((Date.now() - started) / 1000).toFixed(1)}s`);
  if (failures.length) {
    console.log('\nFAILED:');
    for (const f of failures) console.log(`  - ${f.name}`);
  }
  return failures.length;
}

// ── Assertion helpers ─────────────────────────────────────────────────────
const assert = (cond, msg) => {
  if (!cond) throw new Error(`assertion failed: ${msg}`);
};
const assertEq = (actual, expected, msg) => {
  if (actual !== expected) {
    throw new Error(`${msg || 'assertEq'} — expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
};
const assertStatus = (res, expected, label) => {
  if (res.status !== expected) {
    throw new Error(
      `${label || 'request'} — expected status ${expected}, got ${res.status}: ${JSON.stringify(res.body).slice(0, 400)}`
    );
  }
};
const assertOk = (res, label) => {
  if (res.status >= 400) {
    throw new Error(
      `${label || 'request'} — expected success (2xx), got ${res.status}: ${JSON.stringify(res.body).slice(0, 400)}`
    );
  }
};

// ── HTTP client ───────────────────────────────────────────────────────────
async function init() {
  require('dotenv').config({
    path: path.join(__dirname, '../.env'),
    override: true,
  });

  const prodUri = process.env.MONGODB_URI;
  if (!prodUri) throw new Error('MONGODB_URI not found in server/.env');

  const testUri = swapDb(prodUri, 'hunar_test');
  process.env.MONGODB_URI = testUri;
  process.env.NODE_ENV = 'test';
  process.env.PORT = '0';

  const app = require('../src/app');
  const connectDB = require('../src/config/db');

  const mongoose = await connectDB();
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const models = {
    User: require('../src/models/User'),
    Product: require('../src/models/Product'),
    Category: require('../src/models/Category'),
    Order: require('../src/models/Order'),
    VendorOrder: require('../src/models/VendorOrder'),
    Delivery: require('../src/models/Delivery'),
    Cart: require('../src/models/Cart'),
    Wishlist: require('../src/models/Wishlist'),
    Address: require('../src/models/Address'),
    Review: require('../src/models/Review'),
    Message: require('../src/models/Message'),
    VendorProfile: require('../src/models/VendorProfile'),
    RiderProfile: require('../src/models/RiderProfile'),
    Payment: require('../src/models/Payment'),
    Notification: require('../src/models/Notification'),
  };

  const uploadedFiles = [];

  async function req(method, p, { token, body, headers = {}, form, rawBody } = {}) {
    const opts = { method, headers: { ...headers }, redirect: 'manual' };
    if (token) opts.headers.Authorization = `Bearer ${token}`;
    if (rawBody !== undefined) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = rawBody;
    } else if (form) {
      opts.body = form;
    } else if (body !== undefined) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
    const res = await fetch(baseUrl + p, opts);
    const ct = res.headers.get('content-type') || '';
    let data;
    if (ct.includes('application/json')) {
      data = await res.json();
    } else {
      data = await res.text();
    }
    return {
      status: res.status,
      body: data,
      headers: res.headers,
      setCookie: res.headers.get('set-cookie'),
    };
  }

  const cookieOf = (setCookie, name) => {
    if (!setCookie) return null;
    const m = setCookie.match(new RegExp(`(?:^|; )${name}=([^;]+)`));
    return m ? m[1] : null;
  };

  let seq = 0;
  async function register(role, overrides = {}) {
    seq += 1;
    const email = overrides.email || `t${seq}_${role}@test.local`;
    const password = overrides.password || 'Passw0rd!';
    const r = await req('POST', '/api/auth/register', {
      body: { name: `Test ${role} ${seq}`, email, password, role, ...overrides },
    });
    return {
      ...r,
      email,
      password,
      token: r.body && r.body.data && r.body.data.accessToken,
      user: r.body && r.body.data && r.body.data.user,
    };
  }

  // Seed an admin directly (register rejects role 'admin' by design), then log in.
  async function adminToken() {
    const email = 'admin_test@hunar.pk';
    const password = 'Passw0rd!';
    await models.User.deleteOne({ email });
    // Must go through User.create so the pre('save') hook hashes the password.
    await models.User.create({
      name: 'Test Admin',
      email,
      password,
      role: 'admin',
      isActive: true,
      isBlocked: false,
    });
    const r = await req('POST', '/api/auth/login', { body: { email, password } });
    if (r.status !== 200) throw new Error(`admin login failed: ${JSON.stringify(r.body)}`);
    return r.body.data.accessToken;
  }

  async function cleanup() {
    // Remove uploaded files created during tests
    for (const rel of uploadedFiles) {
      const abs = path.join(__dirname, '../uploads', rel.replace(/^\/uploads\//, ''));
      try { fs.rmSync(abs, { force: true }); } catch {}
    }
    try {
      await mongoose.connection.dropDatabase();
    } catch {}
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
  }

  return {
    baseUrl,
    req,
    cookieOf,
    register,
    adminToken,
    models,
    cleanup,
    trackUpload: (url) => uploadedFiles.push(url),
  };
}

module.exports = { init, test, section, runAll, assert, assertEq, assertStatus, assertOk };
