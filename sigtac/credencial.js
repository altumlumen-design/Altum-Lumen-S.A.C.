const aliasDomain = '@usuarios.altumlumen.local';

export function canonicalLogin(raw) {
  const id = raw.trim().toLowerCase();
  return /^[a-z0-9][a-z0-9.\-_]{1,64}$/.test(id) ? id + aliasDomain : id;
}

export async function loginProof(account, password, activation = '') {
  if (!account.endsWith(aliasDomain)) return password;
  const bytes = new TextEncoder();
  const input = await crypto.subtle.importKey('raw', bytes.encode(password + '\u0000' + activation), 'PBKDF2', false, ['deriveBits']);
  const key = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: bytes.encode('SIGTAC/acceso/v1/' + account), hash: 'SHA-256', iterations: 600000 }, input, 256);
  return btoa(String.fromCharCode(...new Uint8Array(key))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
