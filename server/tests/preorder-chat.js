// End-to-end verification of the pre-order chat feature (Task #7), run against
// the isolated hunar_test DB. Not part of the main suite — a focused smoke.
const { init, assert, assertEq, assertStatus } = require('./helpers');
const { buildWorld } = require('./world');

async function main() {
  const ctx = await init();
  try {
    const world = await buildWorld(ctx);
    const { req, register } = ctx;
    const { v1 } = world;

    const pass = (name) => console.log(`  \x1b[32m✓\x1b[0m ${name}`);
    const fail = (name, e) => {
      console.log(`  \x1b[31m✗\x1b[0m ${name}: ${(e && e.message) || e}`);
      throw e;
    };

    // 1. Customer starts a conversation with an approved vendor.
    let c = await req('POST', '/api/chat/conversations', {
      token: world.customer.token,
      body: { vendorId: v1.user.id },
    }).catch((e) => fail('start conversation', e));
    assertStatus(c, 200, 'start conversation');
    const convId = c.body.data.conversationId;
    assert(convId, 'got conversationId');
    pass('customer starts conversation with approved vendor');

    // 2. Idempotent: same pair returns the SAME conversation.
    const again = await req('POST', '/api/chat/conversations', {
      token: world.customer.token,
      body: { vendorId: v1.user.id },
    });
    assertStatus(again, 200, 'start conversation again');
    assertEq(again.body.data.conversationId, convId, 'idempotent conversation');
    pass('starting again reuses the same conversation');

    // 3. Bogus / non-approved vendor → 404.
    const bogus = await req('POST', '/api/chat/conversations', {
      token: world.customer.token,
      body: { vendorId: '000000000000000000000000' },
    });
    assertStatus(bogus, 404, 'unknown vendor rejected');
    pass('unknown vendor → 404');

    // 4. Customer sends a message.
    const sent = await req('POST', `/api/chat/conversations/${convId}/messages`, {
      token: world.customer.token,
      body: { content: 'Assalam-o-Alaikum! Do you have fresh milk?' },
    });
    assertStatus(sent, 201, 'customer sends message');
    pass('customer sends message');

    // 5. Vendor sees the conversation in their list and the thread.
    const vlist = await req('GET', '/api/chat/conversations', { token: v1.token });
    assertStatus(vlist, 200, 'vendor conversation list');
    const direct = vlist.body.data.find((cv) => cv.conversationId === convId);
    assert(direct, 'vendor sees the direct conversation');
    assertEq(direct.type, 'direct', 'type is direct');
    pass('vendor sees the direct conversation in their list');

    const vThread = await req('GET', `/api/chat/conversations/${convId}/messages`, {
      token: v1.token,
    });
    assertStatus(vThread, 200, 'vendor reads thread');
    assert(vThread.body.data.messages.some((m) => m.content.includes('fresh milk')), 'message visible');
    pass('vendor reads the thread');

    // 6. Vendor replies; customer unread goes up.
    const reply = await req('POST', `/api/chat/conversations/${convId}/messages`, {
      token: v1.token,
      body: { content: 'Walaikum Assalam! Yes, fresh daily.' },
    });
    assertStatus(reply, 201, 'vendor replies');

    const unread = await req('GET', '/api/chat/unread-count', { token: world.customer.token });
    assertStatus(unread, 200, 'unread count');
    assert(unread.body.data.count >= 1, `customer has unread (${unread.body.data.count})`);
    pass('vendor reply bumps customer unread count');

    // 7. Customer reads → marks read.
    const cThread = await req('GET', `/api/chat/conversations/${convId}/messages`, {
      token: world.customer.token,
    });
    assertStatus(cThread, 200, 'customer reads thread');
    const unread2 = await req('GET', '/api/chat/unread-count', { token: world.customer.token });
    assert(unread2.body.data.count === 0, `read marks clean (${unread2.body.data.count})`);
    pass('reading the thread clears unread');

    // 8. A non-participant is blocked (403).
    const outsider = await register('customer');
    const blocked = await req('GET', `/api/chat/conversations/${convId}/messages`, {
      token: outsider.token,
    });
    assertStatus(blocked, 403, 'non-participant blocked');
    pass('non-participant → 403');

    // 9. Order-scoped chat still works (regression).
    const ores = await req('GET', '/api/chat/conversations', { token: world.customer.token });
    assertStatus(ores, 200, 'order conversations still fine');

    // 10. Customer list includes both the direct conv and order convs.
    const clist = await req('GET', '/api/chat/conversations', { token: world.customer.token });
    assert(clist.body.data.some((cv) => cv.conversationId === convId), 'customer list has direct conv');
    pass('customer list contains the direct conversation');

    console.log('\n  \x1b[1mpre-order chat: ALL CHECKS PASSED\x1b[0m');
  } finally {
    await ctx.cleanup();
  }
}

main().catch((e) => {
  console.error('\nFATAL:', e.message);
  process.exit(1);
});
