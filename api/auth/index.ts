import crypto from 'crypto';

const secretEnv = process.env.SECRET_INGREDIENT

console.log('secretEnv',secretEnv)
const base64urlEncode = (value: string) => {
  return Buffer.from(value).toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
};


const secret = crypto.randomBytes(32);
console.log('secret',secret)
const codeVerifier = base64urlEncode(secret);
const codeChallenge = base64urlEncode(crypto.createHash('sha256').update(codeVerifier).digest());

console.log('codeVerifier:', codeVerifier);
console.log('codeChallenge:', codeChallenge);
