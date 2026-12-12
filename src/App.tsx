import { useEffect } from 'react'
import { useAppDispatch, useAppSelector } from './store/hooks'
import { Link, Navigate, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Gift, LogOut, User } from 'lucide-react'
import { closeDialog, showDialog } from './store'
import { api, endSession, errorText } from './api'
import Dialogs from './components/Dialogs'
import Home from './pages/Home'
import Rooms from './pages/Rooms'
import Room from './pages/Room'

function Landscape() {
  return (
    <div className="landscape" aria-hidden="true">
      <div className="art day" />
      <div className="art dusk" />
      <div className="art night" />
      <div className="snow">
        {Array.from({ length: 80 }, (_, i) => <i key={i} />)}
      </div>
    </div>
  )
}

function Header() {
  const { pathname } = useLocation()
  const user = useAppSelector(state => state.app.user)
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const home = pathname === '/'

  const [sendLogout, logoutState] = api.useLogoutMutation()
  async function logout() {
    await sendLogout()
    dispatch(endSession())
    navigate('/', { replace: true })
  }

  return (
    <header>
      <Link to="/" className="button logo" onClick={() => window.scrollTo(0, 0)}>
        <Gift />тайный санта
      </Link>
      {home && (
        <nav>
          <a href="#how">Как играть</a>
          <a href="#faq">Вопросы</a>
        </nav>
      )}
      {!user ? (
        <button className="account" onClick={() => dispatch(showDialog({ type: 'auth' }))}>
          <User />Войти
        </button>
      ) : home ? (
        <Link className="button account" to="/rooms">Мои комнаты</Link>
      ) : (
        <button className="account" disabled={logoutState.isLoading} onClick={logout}><LogOut />Выйти</button>
      )}
    </header>
  )
}

function PrivateLayout() {
  const user = useAppSelector(state => state.app.user)
  const { pathname } = useLocation()
  if (!user) return <Navigate to="/" state={{ from: pathname }} replace />
  return <main className="wrap workspace"><Outlet /></main>
}

export default function App() {
  const { token, user, theme, storageError } = useAppSelector(state => state.app)
  const dispatch = useAppDispatch()
  const profile = api.useMeQuery(undefined, { skip: !token || !!user })
  const { pathname, state, hash } = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [pathname, hash])

  useEffect(() => {
    if (state?.unavailable) dispatch(closeDialog())
    if (state?.next || state?.from) {
      dispatch(showDialog(state.from ? { type: 'auth', from: state.from } : { type: state.next }))
      navigate(pathname, { replace: true, state: null })
    }
  }, [state, pathname, dispatch, navigate])

  useEffect(() => {
    const onBack = () => dispatch(closeDialog())
    window.addEventListener('popstate', onBack)
    return () => window.removeEventListener('popstate', onBack)
  }, [dispatch])

  if (token && !user) return (
    <main className="wrap workspace">
      {profile.isError ? <>
        <p role="alert">{errorText(profile.error)}</p>
        <button onClick={profile.refetch}>Повторить</button>
        <button onClick={() => dispatch(endSession())}>Выйти</button>
      </> : 'Проверяем вход…'}
    </main>
  )

  return (
    <div className={pathname === '/' ? 'santa' : 'santa inside'} data-world={theme}>
      <Landscape />
      <Header />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/rooms" element={<PrivateLayout />}>
          <Route index element={<Rooms />} />
          <Route path=":id" element={<Room />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Dialogs />
      {storageError && <div role="alert" className="toast">Разреши сохранение данных в браузере.</div>}
    </div>
  )
}
