import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { ArrowLeft, Copy, Gift, Heart, Shuffle, Sparkles } from 'lucide-react'
import { showDialog } from '../store'
import { addGuests, hasAccess, openGift } from '../store/rooms'

function CopyCode() {
  const { code = '' } = useParams()
  const [message, setMessage] = useState('')
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(''), 2400)
    return () => clearTimeout(timer)
  }, [message])

  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setMessage('Код скопирован!')
    } catch {
      setMessage('Код комнаты — ' + code)
    }
  }

  return (
    <>
      <button className="outline" onClick={copy}><Copy />Код комнаты · {code}</button>
      <div className="toast" role="status">{message}</div>
    </>
  )
}

function Reveal() {
  const { code = '' } = useParams()
  const room = useAppSelector(state => state.rooms[code])
  const key = useAppSelector(state => state.app.user?.key)
  const dispatch = useAppDispatch()
  if (!key || !room.pairs) return null
  const me = room.people.find(p => p.key === key)
  if (!me) return <div className="panel">Получатели назначены. Ты организуешь игру без участия в обмене.</div>
  const recipientKey = room.pairs[key]
  const recipient = room.people.find(p => p.key === recipientKey)
  if (!recipient) return null
  return (
    <div className="reveal" aria-live="polite">
      {me.opened ? (
        <>
          <Sparkles />
          <h3>Твой получатель — {recipient.name}!</h3>
          <p>{recipient.wish}</p>
          <strong>Бюджет до {room.price} ₽</strong>
        </>
      ) : (
        <>
          <Gift />
          <h3>Твой подарок уже кого-то ждёт…</h3>
          <button className="red" onClick={() => dispatch(openGift({ code, key }))}>Открыть подарок</button>
        </>
      )}
    </div>
  )
}

function Participants() {
  const { code = '' } = useParams()
  const { owner, people, pairs } = useAppSelector(state => state.rooms[code])
  const user = useAppSelector(state => state.app.user)
  const dispatch = useAppDispatch()
  if (!user) return null
  return (
    <div className="panel">
      <b>Участники · {people.length}</b>
      {people.map(p => (
        <div className="person" key={p.key}>
          <strong className="avatar">{Array.from(p.name)[0]}</strong>
          <span>{p.name}{p.key === user.key && ' (ты)'}</span>
          <small>{p.key === owner ? 'Организатор' : 'Анкета готова'}</small>
        </div>
      ))}
      {!people.length && <p>Пока никто не присоединился.</p>}
      {owner === user.key && !pairs && (
        <>
          <p>Для жеребьёвки нужно хотя бы два участника.</p>
          <div className="row">
            <button className="red" disabled={people.length < 2}
              onClick={() => dispatch(showDialog({ type: 'draw', code }))}>
              <Shuffle />Провести жеребьёвку
            </button>
            {!people.some(p => p.key === 'a') && (
              <button onClick={() => dispatch(addGuests(code))}>Добавить демо-участников</button>
            )}
          </div>
        </>
      )}
    </div>
  )
}

export default function Room() {
  const { code = '' } = useParams()
  const room = useAppSelector(state => state.rooms[code])
  const user = useAppSelector(state => state.app.user)
  const dispatch = useAppDispatch()
  if (!user || !hasAccess(room, user.key)) return <Navigate to="/rooms" replace />
  const owner = room.owner === user.key
  const joined = room.people.some(p => p.key === user.key)

  return (
    <>
      <Link to="/rooms" className="button back"><ArrowLeft />Мои комнаты</Link>
      <span className="status">{room.pairs ? 'Жеребьёвка прошла' : 'Сбор участников'}</span>
      <h2>{room.title}</h2>
      <p>Подарок до <strong>{Number(room.price).toLocaleString('ru')} ₽</strong> · {owner ? 'Ты организатор' : 'Ты участник'}</p>
      {room.pairs ? <Reveal /> : (
        <>
          <div className="row">
            <CopyCode />
            <button className="outline" onClick={() => dispatch(showDialog({ type: 'survey', code }))}>
              <Heart />{joined ? 'Моя анкета' : 'Участвовать в обмене'}
            </button>
          </div>
          <small>{owner
            ? 'Передай код друзьям. Чтобы тоже получить подарок, заполни анкету.'
            : 'Когда организатор проведёт жеребьёвку, здесь появится твой получатель.'}</small>
        </>
      )}
      <Participants />
    </>
  )
}
