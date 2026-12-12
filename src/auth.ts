// Локальный деморежим, совместимый с форматом аккаунтов исходного сайта.
async function passwordHash(password: string, salt: number[]) {
  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'],
  )
  const bits = await crypto.subtle.deriveBits({
    name: 'PBKDF2', hash: 'SHA-256', iterations: 600000, salt: new Uint8Array(salt),
  }, key, 256)
  return btoa(String.fromCharCode(...new Uint8Array(bits)))
}

export async function authenticate(login: string, password: string, register: boolean, signal: AbortSignal) {
  const name = login.normalize('NFC')
  const key = name.toLowerCase()
  const storageKey = 'santa.auth.v1:' + key
  const record: { name: string; hash: string; salt: number[] } | null =
    JSON.parse(localStorage.getItem(storageKey) ?? 'null')
  const taken = 'Логин уже занят. Войди с паролем или выбери другой логин.'
  if (register && record) return { error: taken }
  if (register && (password.length < 6 || !password.trim())) {
    return { error: 'Придумай пароль от 6 символов. Одних пробелов недостаточно.' }
  }

  const salt = record?.salt ?? Array.from(crypto.getRandomValues(new Uint8Array(16)))
  const hash = await passwordHash(password, salt)
  if (signal.aborted) return
  if (register) {
    if (localStorage.getItem(storageKey)) return { error: taken }
    localStorage.setItem(storageKey, JSON.stringify({ name, salt, hash }))
  } else if (record?.hash !== hash) {
    return { error: 'Неверный логин или пароль. Попробуй ещё раз.' }
  }
  return { user: { name: record?.name ?? name, key: key === 'demo' || key.includes('@') ? key : 'user:' + key } }
}
