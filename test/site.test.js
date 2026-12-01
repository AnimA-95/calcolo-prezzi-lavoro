import { test } from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { TARIFFE, calculatePrice } from '../src/index.js';
import { renderSite } from '../scripts/build.mjs';

const env = {APP_USERNAME_1:'test-user-alpha',APP_PASSWORD_1:'test-pass-alpha',APP_USERNAME_2:'test-user-beta',APP_PASSWORD_2:'test-pass-beta'};
const enc = new TextEncoder();
async function decrypt(account, username, password) {
  const material = await webcrypto.subtle.importKey('raw', enc.encode(JSON.stringify([username,password])), 'PBKDF2', false, ['deriveKey']);
  const key = await webcrypto.subtle.deriveKey({name:'PBKDF2',salt:Buffer.from(account.salt,'base64'),iterations:account.iterations,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['decrypt']);
  return JSON.parse(new TextDecoder().decode(await webcrypto.subtle.decrypt({name:'AES-GCM',iv:Buffer.from(account.iv,'base64')},key,Buffer.from(account.ciphertext,'base64'))));
}
test('formula and rounding', () => {
  assert.deepEqual(calculatePrice(25,1,2,30,TARIFFE),{total:85,hourlyRate:20});
  assert.deepEqual(calculatePrice(25,2,2,30,TARIFFE),{total:122.5,hourlyRate:35});
  assert.equal(calculatePrice(0,1,0,1,TARIFFE).total,10.33);
  assert.equal(calculatePrice(0,2,0,1,TARIFFE).total,10.58);
  assert.equal(calculatePrice(12.5,2,0,0,TARIFFE).total,22.5);
});
test('reject invalid values', () => {
  for (const args of [[-1,1,1,0],[1,3,1,0],[1,1,-1,0],[1,1,1,60],[1,1,0.5,0],[NaN,1,0,0]]) assert.throws(()=>calculatePrice(...args,TARIFFE));
});
test('build refuses missing or duplicate accounts', async () => {
  await assert.rejects(renderSite({}));
  await assert.rejects(renderSite({...env,APP_USERNAME_2:env.APP_USERNAME_1}));
});
test('both logins decrypt the same calculator; invalid password fails', async () => {
  const site = await renderSite(env);
  for (const value of Object.values(env)) assert.ok(!site.includes(value));
  assert.doesNotMatch(site, /<form id="price-form"/);
  assert.doesNotMatch(site, /__BUILD_ACCOUNTS__|BUILD_LOGIN|BUILD_CALC|BUILD_STYLE/);
  const accounts = JSON.parse(site.match(/<script type="application\/json" id="accounts">([^<]+)<\/script>/)[1]);
  assert.equal(accounts.length,2);
  const a = await decrypt(accounts[0],env.APP_USERNAME_1,env.APP_PASSWORD_1);
  const b = await decrypt(accounts[1],env.APP_USERNAME_2,env.APP_PASSWORD_2);
  assert.deepEqual(a,b);
  assert.deepEqual(a.rates,TARIFFE);
  assert.match(a.html, /<form id="price-form"/);
  assert.match(a.html, /id="logout"/);
  await assert.rejects(decrypt(accounts[0],env.APP_USERNAME_1,'wrong'));
  await assert.rejects(decrypt(accounts[0],env.APP_USERNAME_2,env.APP_PASSWORD_2));
});
test('published browser script is valid JavaScript', async () => {
  const site = await renderSite(env);
  const script = site.match(/<script>\s*([\s\S]*?)<\/script>/)[1];
  assert.doesNotThrow(()=>new Function(script));
});
