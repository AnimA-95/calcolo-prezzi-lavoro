import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { webcrypto, randomBytes } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { TARIFFE, calculatePrice } from '../src/index.js';

const encoder = new TextEncoder();
const source = name => readFile(new URL('../src/' + name, import.meta.url), 'utf8');
const iterations = 150_000;
const b64 = value => Buffer.from(value).toString('base64');

export async function encryptForAccount(payload, username, password) {
  const salt = randomBytes(16), iv = randomBytes(12);
  const material = await webcrypto.subtle.importKey('raw', encoder.encode(JSON.stringify([username, password])), 'PBKDF2', false, ['deriveKey']);
  const key = await webcrypto.subtle.deriveKey({name:'PBKDF2',salt,iterations,hash:'SHA-256'}, material, {name:'AES-GCM',length:256}, false, ['encrypt']);
  const encrypted = await webcrypto.subtle.encrypt({name:'AES-GCM',iv}, key, encoder.encode(JSON.stringify(payload)));
  return {salt:b64(salt),iv:b64(iv),iterations,ciphertext:b64(encrypted)};
}

export async function renderSite(env) {
  const credentials = [[env.APP_USERNAME_1,env.APP_PASSWORD_1],[env.APP_USERNAME_2,env.APP_PASSWORD_2]];
  if (credentials.some(pair => pair.some(x => typeof x !== 'string' || !x.trim()))) {
    throw new Error('Configura tutti e quattro i GitHub Secrets prima di pubblicare.');
  }
  if (credentials[0][0] === credentials[1][0]) throw new Error('Gli username dei due account devono essere diversi.');
  if (credentials.some(([u,p]) => u.length > 200 || p.length > 512)) throw new Error('Credenziali troppo lunghe.');
  const [template, style, client, html] = await Promise.all(['index.html','style.css','login.js','calculator.html'].map(source));
  const accounts = await Promise.all(credentials.map(([u,p]) => encryptForAccount({html,rates:TARIFFE}, u, p)));
  return template
    .replace('/* BUILD_STYLE */', () => style)
    .replace('/* BUILD_CALC */', () => calculatePrice.toString())
    .replace('/* BUILD_LOGIN */', () => client)
    .replace('__BUILD_ACCOUNTS__', () => JSON.stringify(accounts));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const html = await renderSite(process.env);
  await mkdir('dist', {recursive:true});
  await writeFile('dist/index.html', html);
  console.log('Sito statico generato: dist/index.html');
}
