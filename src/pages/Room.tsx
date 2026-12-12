import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Copy, Gift, Heart, Shuffle, Sparkles, UserMinus } from 'lucide-react'
import { api, errorText } from '../api'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { showDialog, closeDialog } from '../store'
import { budgetLabel } from '../types'
import Modal from '../components/Modal'

function CopyCode({ code }: { code: string }) {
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

  return <>
    <button className="outline" onClick={copy}><Copy />Код комнаты · {code}</button>
    <div className="toast" role="status">{message}</div>
  </>
}

function Reveal({ id, budget }: { id: string; budget: number }) {
  const [open, { data, isFetching, error }] = api.useLazyRecipientQuery()
  return (
    <div className="reveal" aria-live="polite">
      {data ? <>
        <Sparkles />
        <h3>Твой получатель — {data.recipient.name}!</h3>
        <p>{data.recipient.text}</p>
        <strong>{budgetLabel(budget)}</strong>
      </> : <>
        <Gift />
        <h3>Твой подарок уже кого-то ждёт…</h3>
        {error && <p role="alert">{errorText(error)}</p>}
        <button className="red" disabled={isFetching} onClick={() => open(id)}>
          {isFetching ? 'Открываем…' : 'Открыть подарок'}
        </button>
      </>}
    </div>
  )
}

export default function Room() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { user, dialog } = useAppSelector(state => state.app)
  const dispatch = useAppDispatch()
  const details = api.useRoomQuery(id, { pollingInterval: 5000 })
  const room = details.currentData?.room
  const members = api.useMembersQuery(id, { skip: !room, pollingInterval: room?.drawn ? 0 : 5000 })
  const people = members.currentData?.participants ?? []
  const owner = room?.id_user_main === user?.id
  // Только организатор видит ID. Остальные получают комнату, если уже вступили.
  const joined = !owner || people.some(p => p.id_user === user?.id)
  const survey = api.useSurveyQuery(id, { skip: !room || !joined || room.drawn })
  const me = survey.currentData?.ancet
  const [join] = api.useJoinMutation()
  const [save] = api.useSaveSurveyMutation()
  const [draw] = api.useDrawMutation()
  const [leave] = api.useLeaveMutation()
  const [remove] = api.useRemoveMutation()
  const close = () => dispatch(closeDialog())
  const back = <Link to="/rooms" className="button back" onClick={close}><ArrowLeft />Мои комнаты</Link>

  const error = details.error || members.error
  if (error && 'status' in error && (error.status === 403 || error.status === 404)) {
    return <Navigate to="/rooms" replace state={{ unavailable: true }} />
  }
  if (error) return <>
    {back}
    <p role="alert">{errorText(error)}</p>
    <button onClick={() => { details.refetch(); if (!members.isUninitialized) members.refetch() }}>Повторить</button>
  </>
  if (!user || !room || !members.currentData) return <>{back}<p>Загружаем комнату…</p></>
  const ready = people.length >= 2 && people.every(p => p.has_ancet)
  const label = budgetLabel(room.budget)

  return (
    <>
      {back}
      <span className="status">{room.drawn ? 'Жеребьёвка прошла' : 'Сбор участников'}</span>
      <h2>{room.name}</h2>
      <p><strong>{room.budget ? 'Подарок ' : ''}{label}</strong> · {owner ? 'Ты организатор' : 'Ты участник'}</p>
      {room.drawn ? (
        joined ? <Reveal key={id} id={id} budget={room.budget} /> :
          <div className="panel">Получатели назначены. Ты организуешь игру без участия в обмене.</div>
      ) : (
        <>
          <div className="row">
            <CopyCode code={room.invite_code} />
            <button className="outline" disabled={joined && !survey.currentData}
              onClick={() => dispatch(showDialog({ type: 'survey' }))}>
              <Heart />{!joined ? 'Участвовать в обмене' : me ? 'Моя анкета' : 'Заполнить анкету'}
            </button>
            {joined && <button onClick={() => dispatch(showDialog({ type: 'leave' }))}>Выйти из игры</button>}
          </div>
          {survey.error && joined && <p role="alert">{errorText(survey.error)}<button onClick={survey.refetch}>Повторить</button></p>}
          <small>{!joined ? 'Передай код друзьям. Чтобы тоже получить подарок, заполни анкету.'
            : me ? 'Анкета сохранена. До жеребьёвки её можно изменить.' : 'Заполни анкету, чтобы организатор мог провести жеребьёвку.'}</small>
        </>
      )}

      <div className="panel">
        <b>Участники · {people.length}</b>
        {people.map((p, index) => {
          const name = p.name || p.login || 'Участник ' + (index + 1)
          const target = p.id_user
          return (
            <div className="person" key={target ?? index}>
              <strong className="avatar">{Array.from(name)[0]}</strong>
              <span>{name}{target === user.id && ' (ты)'}</span>
              <small>{p.has_ancet ? 'Анкета готова' : 'Ждём анкету'}</small>
              {owner && target && target !== user.id && !room.drawn &&
                <button aria-label={'Удалить участника ' + name} title="Удалить из игры"
                  onClick={() => dispatch(showDialog({ type: 'remove', id: target, name }))}><UserMinus /></button>}
            </div>
          )
        })}
        {!people.length && <p>Пока никто не присоединился.</p>}
        {owner && !room.drawn && <>
          <p>Для жеребьёвки нужно хотя бы два участника. Каждый должен заполнить анкету.</p>
          <button className="red" disabled={!ready} onClick={() => dispatch(showDialog({ type: 'draw' }))}>
            <Shuffle />Провести жеребьёвку
          </button>
        </>}
      </div>

      {!room.drawn && dialog?.type === 'survey' && (!joined || survey.currentData) && (
        <Modal title="Моя анкета" submitLabel={me ? 'Сохранить' : 'Участвовать'}
          onSubmit={async ({ name, wish }, signal) => {
            if (!joined) await join({ id }).unwrap()
            await save({ id, body: { name, text: wish } }).unwrap()
            if (!signal.aborted) close()
          }}>
          <strong>{room.name}</strong> · {label}
          <label>Твоё имя<input required maxLength={48} name="name" defaultValue={me?.name ?? user.login} /></label>
          <label>О чём ты мечтаешь?
            <textarea required maxLength={800} name="wish" defaultValue={me?.text} placeholder="Что тебе понравится? Чего лучше избегать?" />
          </label>
        </Modal>
      )}
      {!room.drawn && dialog?.type === 'draw' && owner && (
        <Modal title="Провести жеребьёвку?" submitLabel="Перемешать имена"
          onSubmit={async () => { await draw(id).unwrap(); close() }}>
          <p>Участников — {people.length}. {joined ? 'Ты участвуешь в обмене.' : 'Ты останешься организатором без подарка.'}
            {' '}После распределения изменить состав и анкеты уже не получится.</p>
        </Modal>
      )}
      {!room.drawn && dialog?.type === 'leave' && (
        <Modal title="Выйти из игры?" submitLabel="Выйти из игры"
          onSubmit={async (_, signal) => {
            await leave(id).unwrap()
            if (signal.aborted) return
            close()
            if (owner) dispatch(api.util.invalidateTags(['Members']))
            else navigate('/rooms', { replace: true })
          }}>
          <p>Твоя анкета будет удалена. {owner ? 'Ты останешься организатором.' : 'До жеребьёвки можно вернуться по коду.'}</p>
        </Modal>
      )}
      {!room.drawn && dialog?.type === 'remove' && owner && (
        <Modal title="Удалить участника?" submitLabel="Удалить"
          onSubmit={async () => { await remove({ id, user: dialog.id }).unwrap(); close() }}>
          <p>Участник «{dialog.name}» выйдет из игры. Его анкета будет удалена.</p>
        </Modal>
      )}
    </>
  )
}
