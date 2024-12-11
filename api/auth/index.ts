import { api } from 'api/api';
import crypto from 'crypto';

// const secretEnv = process.env.SECRET_INGREDIENT
const {
  CLIENT_ID,
  CLIENT_PASS
} = process.env
const base64urlEncode = (value: string) => {
  return Buffer.from(value).toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
};


const secret = crypto.randomBytes(32);
const secretString = secret.toString('hex');

const codeVerifier = base64urlEncode(secretString);
const codeChallenge = base64urlEncode(crypto.createHash('sha256').update(codeVerifier).digest('hex'));

const result = await fetch(`https://www.pathofexile.com/oauth/authorize?client_id=${CLIENT_ID}
    &response_type=code
    &scope=account:profile
    &state=10ceb8104963e91e47a95f4138448ecf
    &redirect_uri=https://example.com
    &code_challenge=${codeChallenge}
    &code_challenge_method=S256
  `, {
  method: 'GET',
 
});

console.log(result);

// const oauth = await fetch('https://www.pathofexile.com/oauth/token', {
//   method: 'POST',
//   headers: {
//     'Content-Type': 'application/x-www-form-urlencoded',
//   },
//   body: `
//   client_id=${CLIENT_ID}
// &client_secret=${secretString}
// &grant_type=authorization_code
// &code=d25cc653854f1d4db9c0797a30a374c6
// &redirect_uri=https://example.com
// &scope=account:profile
// &code_verifier=${codeVerifier}
//   `,
// })

// console.log('oauth,oauth', oauth)