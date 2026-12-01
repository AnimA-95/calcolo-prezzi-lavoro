import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker, { TARIFFE, calculatePrice } from '../src/index.js';

// Only fictitious test data, never deployed.
const env = { APP_USERNAME: 'test-user', APP_PASSWORD: 'test-password-not-real', SESSION_SECRET: 'test-secret-not-real-0000000000000000000000000000' };
const base = 'https://test.example';
const req = (path, options = {}, secrets = env) => worker.fetch(new Request(base + path, options), secrets);
function login(username = env.APP_USERNAME, password = env.APP_PASSWORD, origin = base) {
  return req('/login', {method:'POST', headers:{Origin:origin}, body:new URLSearchParams({username,password})});
}
function cookieFrom(res) { return res.headers.get('set-cookie').split(';')[0]; }

test('formula: 1 and 2 workers, including fractional hours', () => {
  assert.deepEqual(calculatePrice(25,1,2,30,TARIFFE), { total:85, hourlyRate:20 });
  assert.deepEqual(calculatePrice(25,2,2,30,TARIFFE), { total:122.5, hourlyRate:35 });
  assert.equal(calculatePrice(0,1,0,1,TARIFFE).total, 10.33);
  assert.equal(calculatePrice(0,2,0,1,TARIFFE).total, 10.58);
  assert.equal(calculatePrice(12.5,2,0,0,TARIFFE).total, 22.5);
  assert.equal(calculatePrice(10,2,1,0,{...TARIFFE,duePersone:40}).total, 60);
});
test('reject invalid input', () => {
  for (const args of [[-1,1,1,0],[1,3,1,0],[1,1,-1,0],[1,1,1,60],[1,1,0.5,0],[NaN,1,0,0],[1,1,1,0.5]]) assert.throws(() => calculatePrice(...args,TARIFFE));
});
test('fails closed without configuration', async () => {
  const res = await req('/',{},{});
  assert.equal(res.status,503);
  assert.doesNotMatch(await res.text(), /price-form/);
});
test('unauthed visitors never receive calculator or rates', async () => {
  const res = await req('/');
  assert.equal(res.status,303); assert.equal(res.headers.get('location'),'/login');
  const page = await req('/login'); const body = await page.text();
  assert.equal(page.status,200); assert.doesNotMatch(body,/price-form|unaPersona|test-password-not-real|test-secret-not-real/);
  assert.match(page.headers.get('cache-control'), /no-store/);
});
test('wrong credentials and foreign origin are rejected', async () => {
  const fail = await login(env.APP_USERNAME,'wrong');
  assert.equal(fail.status,401); assert.equal(fail.headers.get('set-cookie'),null);
  assert.equal((await login(env.APP_USERNAME,env.APP_PASSWORD,'https://evil.example')).status,403);
});
test('valid login, cookie security, and protected page', async () => {
  const success = await login();
  assert.equal(success.status,303);
  const cookie = success.headers.get('set-cookie');
  for (const value of ['HttpOnly','Secure','SameSite=Strict','Max-Age=43200','Path=/']) assert.ok(cookie.includes(value));
  const page = await req('/',{headers:{Cookie:cookieFrom(success)}});
  assert.equal(page.status,200);
  const html = await page.text();
  assert.match(html,/id="price-form"/);
  assert.doesNotMatch(html,/test-password-not-real|test-secret-not-real|test-user/);
  assert.match(page.headers.get('content-security-policy'),/script-src 'nonce-/);
  assert.match(page.headers.get('cache-control'),/no-store/);
});
test('tampered and old-password cookies are rejected', async () => {
  const success = await login();
  const cookie = cookieFrom(success);
  const invalid = cookie.replace(/(\.[A-Za-z0-9_-]{24}\.)[A-Za-z0-9_-]/, (_,p) => p + (cookie.split('.').at(-1)[0] === 'A' ? 'B':'A'));
  assert.equal((await req('/',{headers:{Cookie:invalid}})).status,303);
  assert.equal((await req('/',{headers:{Cookie:cookie}}, {...env,APP_PASSWORD:'different-password'})).status,303);
});
test('logout deletes session cookie', async () => {
  const res = await req('/logout',{method:'POST',headers:{Origin:base,Cookie:cookieFrom(await login())}});
  assert.equal(res.status,303); assert.equal(res.headers.get('location'),'/login');
  assert.match(res.headers.get('set-cookie'),/Max-Age=0/);
});
