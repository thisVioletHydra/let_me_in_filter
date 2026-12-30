import buffer from 'node:buffer';
import crypto from 'node:crypto';
import fsPromises from 'node:fs/promises';
import process from 'node:process';

const seedHash = () => crypto.createHash('sha256').update(process.env.GGG_REFRESH ?? '').digest('hex');
const stateKey = () => buffer.Buffer.from(process.env.GGG_STATE_KEY ?? '', 'base64');

// Смена секрета сбрасывает сохранённый сеанс.
export async function readState(stateFile) {
  const saved = await fsPromises.readFile(stateFile, 'utf8').catch((error) => {
    if (error.code === 'ENOENT') return '{}';

    throw error;
  });
  const { seed, iv, tag, data } = JSON.parse(saved);
  if (seed !== seedHash()) return {};

  const decipher = crypto.createDecipheriv('aes-256-gcm', stateKey(), buffer.Buffer.from(iv, 'base64'));
  decipher.setAuthTag(buffer.Buffer.from(tag, 'base64'));

  const raw = decipher.update(data, 'base64', 'utf8') + decipher.final('utf8');

  // В прежнем формате зашифрован только refresh_token.
  return raw.startsWith('{') ? JSON.parse(raw) : { refresh: raw };
}

export async function writeState(stateFile, state) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', stateKey(), iv);
  const data = cipher.update(JSON.stringify(state), 'utf8', 'base64') + cipher.final('base64');
  const encrypted = { seed: seedHash(), iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64'), data };
  const temp = stateFile + '.tmp';
  await fsPromises.writeFile(temp, JSON.stringify(encrypted), { mode: 0o600 });
  await fsPromises.rename(temp, stateFile);
}


// Из ключа берётся только срок действия: само значение в вывод не идёт.
export function keyExpiry(key) {
  try {
    const { exp } = JSON.parse(buffer.Buffer.from(key.split('.')[1], 'base64url').toString('utf8'));
    if (!Number.isFinite(exp)) return 'не читается';

    return `${new Date(exp * 1000).toLocaleString('ru-RU')}${exp * 1000 < Date.now() ? ' (истёк)' : ''}`;
  } catch {
    // Ключ обрезан или это не тот ключ.
    return 'не читается';
  }
}
