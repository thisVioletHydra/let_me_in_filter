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

const apiUrl =  `https://www.pathofexile.com`
const clientId= `&client_id=${CLIENT_ID}`
const responseType = `&response_type=code`
const scope= `&scope=account:profile`
const state= `&state=10ceb8104963e91e47a95f4138448ecf`
const redirectUri= `&redirect_uri=https://example.com`
const codeChallengeQuery= `&code_challenge=${codeChallenge}`
const codeChallengeMethod= `&code_challenge_method=S256`


const result = await fetch(apiUrl + '/oauth/authorize' + '?' + clientId + responseType + scope + state + redirectUri + codeChallengeQuery + codeChallengeMethod)

if (result.ok) {
  console.log('result.ok', result);
}

switch(result.status) {
  case 400: {
    console.error('result.status', result);
  }
}

// console.log(result);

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