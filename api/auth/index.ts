import { api } from 'api/api';
import crypto from 'crypto';

// const secretEnv = process.env.SECRET_INGREDIENT
const {
  CLIENT_ID,
  CLIENT_PASS
} = process.env
console.log('SECRET_INGREDIENT',CLIENT_ID)
const base64urlEncode = (value: string) => {
  return Buffer.from(value).toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
};


const secret = crypto.randomBytes(32);
const secretString = secret.toString('hex');
const codeVerifier = base64urlEncode(secretString);
const codeChallenge = base64urlEncode(crypto.createHash('sha256').update(codeVerifier).digest());

console.log('codeVerifier:', codeVerifier);
console.log('codeChallenge:', codeChallenge);


const result = await api.get(`
  /oauth/authorize
    ?client_id=${CLIENT_ID}
    &response_type=code
    &scope=account:profile
    &state=10ceb8104963e91e47a95f4138448ecf
    &redirect_uri=https://example.com
    &code_challenge=${codeChallenge}
    &code_challenge_method=S256
  `)


console.log(result);