import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { CalendarCheck, House, ShieldCheck, Wrench } from 'lucide-react'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { Brand } from '../components/layout'
import { Notice } from '../components/ui'

export function Login({ register = false }) {
  const [form, setForm] = useState({ nome: '', email: '', senha: '' })
  const { token, expired, signIn } = useAuth()
  const location = useLocation()
  const action = useMutation({
    mutationFn: () => api(register ? '/auth/cadastro' : '/auth/login', { method: 'POST', body: form }),
    onSuccess: ({ token: newToken }) => signIn(newToken),
  })

  if (token) {
    const target = location.state?.from
    return <Navigate to={target || '/'} replace />
  }

  function change(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  return <main className="login-page">
    <section className="login-intro">
      <Brand />
      <div className="intro-copy">
        <span className="intro-icon"><House size={35} aria-hidden="true" /></span>
        <h1>Cuide da sua casa.<br /><em>Agende em um só lugar.</em></h1>
        <p>Escolha um serviço, encontre um profissional e acompanhe cada atendimento.</p>
        <ul className="intro-features">
          <li><Wrench size={18} /> Serviços para o dia a dia</li>
          <li><CalendarCheck size={18} /> Agendamentos com acompanhamento</li>
          <li><ShieldCheck size={18} /> Histórico e avaliações na sua conta</li>
        </ul>
      </div>
    </section>
    <section className="login-panel">
      <div className="login-card">
        <h2>{register ? 'Crie sua conta' : 'Entre na sua conta'}</h2>
        <p>{register ? 'Cadastre-se para solicitar atendimentos.' : 'Acesse seu painel de serviços residenciais.'}</p>
        {expired && <Notice>Sua sessão expirou. Faça login novamente.</Notice>}
        {action.isError && <Notice type="error">{action.error.message}</Notice>}
        <form onSubmit={(event) => { event.preventDefault(); action.mutate() }} className="form-stack">
          {register && <label>Nome completo<input name="nome" autoComplete="name" value={form.nome}
            onChange={change} minLength={2} maxLength={100} required /></label>}
          <label>E-mail<input name="email" type="email" autoComplete="email" value={form.email}
            onChange={change} maxLength={254} required placeholder="voce@exemplo.com" /></label>
          <label>Senha<input name="senha" type="password" autoComplete={register ? 'new-password' : 'current-password'}
            value={form.senha} onChange={change} minLength={8} maxLength={72} required />
            {register && <small>Use pelo menos 8 caracteres.</small>}</label>
          <button className="button primary full" disabled={action.isPending}>
            {action.isPending ? 'Aguarde…' : register ? 'Criar conta' : 'Entrar'}
          </button>
        </form>
        <p className="login-switch">{register ? 'Já tem conta?' : 'Primeira vez por aqui?'}{' '}
          <Link to={register ? '/entrar' : '/cadastro'}>{register ? 'Entrar' : 'Criar conta'}</Link>
        </p>
      </div>
    </section>
  </main>
}
