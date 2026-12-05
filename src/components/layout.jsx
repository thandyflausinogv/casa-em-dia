import { CalendarDays, House, LayoutGrid, LogOut, UsersRound, Wrench } from 'lucide-react'
import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { QueryState } from './ui'

export function Brand() {
  return <Link className="brand" to="/">
    <span className="brand-icon"><House size={21} aria-hidden="true" /></span>
    <span>Casa em Dia<small>Serviços residenciais</small></span>
  </Link>
}

export function Protected({ role }) {
  const { token, profile } = useAuth()
  const location = useLocation()
  if (!token) return <Navigate to="/entrar" replace state={{ from: location }} />
  return <QueryState query={profile}>{(user) => (
    role && user.perfil !== role ? <Navigate to="/" replace /> : <Outlet />
  )}</QueryState>
}

export function HomeRedirect() {
  const { profile } = useAuth()
  return <Navigate replace to={profile.data.perfil === 'admin' ? '/admin/servicos' : '/servicos'} />
}

const links = {
  usuario: [['/servicos', LayoutGrid, 'Catálogo'], ['/meus-agendamentos', CalendarDays, 'Meus agendamentos']],
  admin: [['/admin/servicos', Wrench, 'Serviços'], ['/admin/profissionais', UsersRound, 'Profissionais'],
    ['/admin/agendamentos', CalendarDays, 'Agenda']],
}

export function AppLayout() {
  const { profile, signOut } = useAuth()
  const user = profile.data
  return <>
    <a className="skip" href="#conteudo">Pular para o conteúdo</a>
    <header className="topbar">
      <div className="shell topbar-inner">
        <Brand />
        <nav aria-label="Menu principal">{links[user.perfil].map(([path, Icon, label]) =>
          <NavLink to={path} key={path}><Icon size={17} aria-hidden="true" />{label}</NavLink>)}</nav>
        <div className="account">
          <span className="avatar" aria-hidden="true">{user.nome.slice(0, 1).toUpperCase()}</span>
          <span className="account-name">{user.nome}<small>{user.perfil === 'admin' ? 'Administrador' : 'Usuário comum'}</small></span>
          <button className="icon-button" onClick={signOut} title="Sair da conta" aria-label="Sair da conta"><LogOut size={18} /></button>
        </div>
      </div>
    </header>
    <main id="conteudo" tabIndex={-1} className="shell main-content"><Outlet /></main>
    <footer className="shell footer">Casa em Dia <span>•</span> Projeto acadêmico</footer>
  </>
}
