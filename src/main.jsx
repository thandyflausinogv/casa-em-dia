import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './lib/auth'
import { AppLayout, HomeRedirect, Protected } from './components/layout'
import { Empty } from './components/ui'
import { Login } from './pages/Login'
import { BookService, Catalog } from './pages/Catalog'
import { Bookings } from './pages/Bookings'
import { AdminCatalog } from './pages/AdminCatalog'
import './styles.css'

const client = new QueryClient({
  defaultOptions: { queries: { staleTime: 10_000, retry: false } },
})

function App() {
  return <Routes>
    <Route path="/entrar" element={<Login key="login" />} />
    <Route path="/cadastro" element={<Login key="cadastro" register />} />
    <Route element={<Protected />}>
      <Route element={<AppLayout />}>
        <Route index element={<HomeRedirect />} />
        <Route element={<Protected role="usuario" />}>
          <Route path="/servicos" element={<Catalog />} />
          <Route path="/agendar/:id" element={<BookService />} />
          <Route path="/meus-agendamentos" element={<Bookings key="usuario" />} />
        </Route>
        <Route element={<Protected role="admin" />}>
          <Route path="/admin/servicos" element={<AdminCatalog key="servicos" entity="servicos" />} />
          <Route path="/admin/profissionais" element={<AdminCatalog key="profissionais" entity="profissionais" />} />
          <Route path="/admin/agendamentos" element={<Bookings key="admin" admin />} />
        </Route>
        <Route path="*" element={<Empty title="Página não encontrada">
          <Link className="button outline" to="/">Voltar ao início</Link>
        </Empty>} />
      </Route>
    </Route>
  </Routes>
}

createRoot(document.getElementById('root')).render(
  <StrictMode><QueryClientProvider client={client}>
    <BrowserRouter><AuthProvider><App /></AuthProvider></BrowserRouter>
  </QueryClientProvider></StrictMode>,
)
