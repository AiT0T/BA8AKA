// Integration check against the local, synthetic fixture created by the QA runner.
// Never point this script at production: it deliberately signs in as a fixture user.
import assert from 'node:assert/strict';
const base = new URL(process.env.TEST_BASE_URL || 'http://localhost:3001');
assert.ok(['localhost', '127.0.0.1'].includes(base.hostname), 'Loopback test server required');
async function read(path, cookie) {
  const response = await fetch(new URL(path, base), { headers: cookie ? { cookie } : {} });
  assert.equal(response.status, 200);
  assert.match(response.headers.get('cache-control') || '', /no-store/);
  return (await response.json()).data;
}
const privateId = '650000000000000000000003';
const guest = await read('/api/articles/categories/stats?includeFirstArticles=1&category='+privateId);
const legacy = await read('/api/articles/categories/stats');
assert.deepEqual(guest.categories, legacy, 'Existing category response/order preserved');
assert.ok(!guest.categories.some(c => c.categoryId === privateId));
assert.notEqual(guest.categoryId, privateId, 'Forbidden preferred category must not be queried');
const existingList = await read('/api/articles?status=published&limit=100&sortBy=order&categoryId='+guest.categoryId);
assert.deepEqual(guest.articles, existingList.items, 'First list and ordering match existing endpoint');
const login = await fetch(new URL('/api/auth',base), {
  method:'POST', headers:{'content-type':'application/json'},
  body:JSON.stringify({ username:'local-qa', password:'local-fixture-only' })
});
assert.equal(login.status,200);
const cookie=login.headers.get('set-cookie').split(';')[0];
const admin=await read('/api/articles/categories/stats?includeFirstArticles=1&category='+privateId,cookie);
assert.equal(admin.categoryId,privateId);
assert.ok(admin.categories.some(c=>c.categoryId===privateId));
assert.equal(admin.articles.length,3);
assert.ok(admin.articles.every(a=>a.categoryId===privateId&&a.status==='published'));
const again=await read('/api/articles/categories/stats?includeFirstArticles=1&category='+privateId);
assert.notEqual(again.categoryId,privateId, 'Admin response must never leak to a subsequent guest');
console.log('PASS: legacy shape/order, first article list, forbidden preferred category, admin visibility, guest isolation, no-store');
