import type { Fields } from './Modal'
import { useState } from 'react'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { closeDialog, signedIn } from '../store'
import { api } from '../api'
import Modal from './Modal'

export default function AuthDialog() {
  const dialog = useAppSelector(state => state.app.dialog)
  const { next, from } = dialog?.type === 'auth' ? dialog : {}
  const [register, setRegister] = useState(false)
  const [login, setLogin] = useState('')
  const [visible, setVisible] = useState(false)
  const dispatch = useAppDispatch()
  const navigate = useNavigate()

  const [create] = api.useRegisterMutation()
  const [signIn] = api.useLoginMutation()

  async function submit({ login, password }: Fields, signal: AbortSignal) {
    if (new TextEncoder().encode(password).length > 72) return 'Пароль превышает 72 байта. Сократи его.'
    if (register) {
      if (password.length < 6 || !password.trim()) return 'Придумай пароль от 6 символов.'
      await create({ login, password }).unwrap()
      if (signal.aborted) return
    }
    const session = await signIn({ login, password }).unwrap()
    if (signal.aborted) return
    dispatch(signedIn(session))
    dispatch(closeDialog())
    navigate(from || '/rooms', { state: next ? { next } : null })
  }

  function switchMode() {
    setVisible(false)
    setRegister(!register)
  }

  return (
    <Modal key={String(register)} title={register ? 'Регистрация' : 'Вход'}
      submitLabel={register ? 'Зарегистрироваться' : 'Войти'}
      pendingLabel={register ? 'Создаём профиль…' : 'Проверяем…'} onSubmit={submit}
      secondary={
        <button type="button" onClick={switchMode}>
          {register ? 'Уже есть аккаунт? Войти' : 'Зарегистрироваться'}
        </button>
      }>
      <label>Логин
        <input name="login" required maxLength={48} value={login} onChange={e => setLogin(e.target.value)}
          placeholder="Например, Ян" autoComplete="username" autoCapitalize="off" spellCheck={false} />
      </label>
      <label htmlFor="password">Пароль</label>
      <div className="pass">
        <input id="password" name="password" required type={visible ? 'text' : 'password'} maxLength={128}
          autoComplete={register ? 'new-password' : 'current-password'}
          placeholder={register ? 'Минимум 6 символов' : 'Введи пароль'} />
        <button type="button" aria-label={visible ? 'Скрыть пароль' : 'Показать пароль'}
          onClick={() => setVisible(!visible)}>
          {visible ? <EyeOff /> : <Eye />}
        </button>
      </div>
      <small>{register
        ? 'От 6 символов до 72 байт. Русские буквы занимают по два байта.'
        : 'Впервые здесь? Зарегистрируйся один раз.'}</small>
    </Modal>
  )
}
