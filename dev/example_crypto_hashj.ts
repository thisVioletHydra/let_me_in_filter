import hash from 'node:crypto';

const secret = 'maratik_molodec';

const hash_ = hash
  .createHash('sha256')
  .update(secret)
  .digest('base64');
console.clear();
console.log('hash', hash_);
