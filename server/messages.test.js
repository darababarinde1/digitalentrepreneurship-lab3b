const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

const messages = [];
const user = { user_metadata: { name: 'Test Student' } };
const sdk = require.resolve('@supabase/supabase-js');
require(sdk);
require.cache[sdk].exports = {
    createClient: () => ({
        auth: { getUser: async () => ({ data: { user } }) },
        from: () => ({
            select: () => ({ order: () => ({ limit: async n => ({ data: messages.slice(0, n) }) }) }),
            insert: row => ({ select: () => ({ single: async () => {
                const message = { id: messages.length + 1, ...row };
                messages.unshift(message);
                return { data: message };
            } }) })
        })
    })
};
const app = require('./server');
let server;
let url;
before(async () => {
    await new Promise(resolve => { server = app.listen(0, '127.0.0.1', resolve); });
    url = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

const headers = { Authorization: 'Bearer test-session', 'Content-Type': 'application/json' };
test('posts two messages and reads the newest first', async () => {
    for (const text of ['First message', 'Second message']) {
        const response = await fetch(`${url}/messages`, { method: 'POST', headers, body: JSON.stringify({ name: 'Test Student', text }) });
        assert.equal(response.status, 201);
        assert.equal((await response.json()).text, text);
    }
    const response = await fetch(`${url}/messages`, { headers });
    assert.equal(response.status, 200);
    assert.deepEqual((await response.json()).map(row => row.text), ['Second message', 'First message']);
});
test('rejects an empty message', async () => {
    const response = await fetch(`${url}/messages`, { method: 'POST', headers, body: JSON.stringify({ text: '  ' }) });
    assert.equal(response.status, 400);
});
test('requires login to view messages', async () => {
    const response = await fetch(`${url}/messages`);
    assert.equal(response.status, 401);
});
