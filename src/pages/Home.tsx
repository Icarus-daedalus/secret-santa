import type { StartAction } from '../types'
import type { Theme } from '../store'
import type { LucideIcon } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { useNavigate } from 'react-router-dom'
import { Gift, Mail, Shuffle } from 'lucide-react'
import { landscapes, setTheme, showDialog } from '../store'

const steps: [LucideIcon, string, string][] = [
  [Gift, 'Создай игру', 'Придумай название комнаты и укажи, сколько можно потратить на подарок.'],
  [Mail, 'Пригласи друзей', 'Отправь код комнаты всем участникам. Каждый расскажет о своих желаниях.'],
  [Shuffle, 'Узнай, кому даришь', 'После жеребьёвки открой свой подарок, чтобы увидеть имя и пожелания.'],
]

const questions = [
  ['Как войти по приглашению?', 'Нажми «Войти по коду комнаты», введи логин и пароль и введи код от организатора. Заполни анкету, чтобы участвовать в игре.'],
  ['Может ли организатор участвовать?', 'Да, для этого заполни свою анкету в созданной комнате до жеребьёвки.'],
  ['Кто увидит мои желания?', 'В игре их увидит только тот, кто дарит тебе подарок. В общем списке отображаются только имена.'],
  ['Можно ли изменить пожелания?', 'До жеребьёвки открой «Моя анкета» в комнате и сохрани изменения.'],
]

function ThemePicker() {
  const theme = useAppSelector(state => state.app.theme)
  const dispatch = useAppDispatch()
  return (
    <>
      <div className="themes" role="group" aria-label="Выбери пейзаж">
        {(Object.keys(landscapes) as Theme[]).map(id => (
          <button key={id} className={id} aria-label={landscapes[id]} aria-pressed={theme === id}
            onClick={() => dispatch(setTheme(id))} />
        ))}
      </div>
      <div className="caption" aria-live="polite">{landscapes[theme]}</div>
    </>
  )
}

export default function Home() {
  const user = useAppSelector(state => state.app.user)
  const dispatch = useAppDispatch()
  const navigate = useNavigate()

  function start(next: StartAction) {
    if (user) navigate('/rooms', { state: { next } })
    else dispatch(showDialog({ type: 'auth', next }))
  }

  return (
    <main>
      <div className="stage">
        <h1>тайный санта<span aria-hidden="true">✦</span></h1>
        <button className="red" onClick={() => start('create')}><Gift />Создать игру</button>
        <button className="enter" onClick={() => start('join')}>Войти по коду комнаты</button>
        <ThemePicker />
      </div>
      <section id="how">
        <div className="wrap">
          <h2>Как это работает</h2>
          <div className="cards">
            {steps.map(([Icon, title, description], i) => (
              <article key={title}>
                <b><Icon />0{i + 1}</b>
                <h3>{title}</h3>
                {description}
              </article>
            ))}
          </div>
        </div>
      </section>
      <section id="faq" className="wrap">
        <h2>Вопросы</h2>
        {questions.map(([question, answer]) => (
          <details key={question}><summary>{question}</summary>{answer}</details>
        ))}
      </section>
      <footer><button className="red" onClick={() => start('create')}>Создать игру</button></footer>
    </main>
  )
}
