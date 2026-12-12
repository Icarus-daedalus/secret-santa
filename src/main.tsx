import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { BrowserRouter } from 'react-router-dom'
import { LucideProvider } from 'lucide-react'
import App from './App'
import { store } from './store'
import './styles/main.scss'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <LucideProvider strokeWidth={1.8}>
          <App />
        </LucideProvider>
      </BrowserRouter>
    </Provider>
  </StrictMode>,
)
