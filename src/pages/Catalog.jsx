import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { CalendarDays, Clock, Drill, Droplet, Leaf, PaintRoller, Search, Sparkles, Wrench, Zap } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth, useRemote } from '../lib/auth'
import { localNow, money } from '../lib/format'
import { Empty, Notice, PageHeading, QueryState } from '../components/ui'

function serviceIcon(name) {
  const lower = name.toLowerCase()
  const icons = [['elétr', Zap], ['hidrául', Droplet], ['limpeza', Sparkles], ['móveis', Drill],
    ['pintura', PaintRoller], ['jardim', Leaf]]
  return icons.find(([word]) => lower.includes(word))?.[1] || Wrench
}

function ServiceCard({ service }) {
  const Icon = serviceIcon(service.nome)
  return <article className="service-card">
    <div className="service-top">
      <span className="tile-icon"><Icon size={23} aria-hidden="true" /></span>
      <span className="quiet"><Clock size={15} aria-hidden="true" />{service.duracao_estimada} min</span>
    </div>
    <h2>{service.nome}</h2>
    <p>{service.descricao}</p>
    <div className="service-bottom">
      <div className="price"><small>A partir de</small><strong>{money(service.preco_base)}</strong></div>
      {Boolean(service.disponivel)
        ? <Link className="button outline" to={`/agendar/${service.id_servico}`}>Agendar</Link>
        : <span className="status cancelado">Indisponível</span>}
    </div>
  </article>
}

export function Catalog() {
  const [search, setSearch] = useState('')
  const query = useRemote(['servicos'], '/servicos')
  return <>
    <section className="hero">
      <div>
        <span className="eyebrow">Catálogo de serviços</span>
        <h1>O que sua casa precisa?</h1>
        <p>Escolha um serviço e agende com um profissional no melhor horário para você.</p>
      </div>
      <Link className="button light" to="/meus-agendamentos"><CalendarDays size={18} /> Meus agendamentos</Link>
    </section>
    <section aria-label="Lista de serviços">
      <div className="section-heading">
        <h2>Serviços disponíveis</h2>
        <label className="search"><Search size={19} aria-hidden="true" />
          <input type="search" aria-label="Buscar serviço" placeholder="Buscar serviço…" value={search}
            onChange={(event) => setSearch(event.target.value)} />
        </label>
      </div>
      <QueryState query={query}>{(services) => {
        const filtered = services.filter((service) =>
          `${service.nome} ${service.descricao}`.toLocaleLowerCase('pt-BR').includes(search.trim().toLocaleLowerCase('pt-BR')),
        )
        return filtered.length ? <div className="service-grid">
          {filtered.map((service) => <ServiceCard key={service.id_servico} service={service} />)}
        </div> : <Empty icon={Search} title="Nenhum serviço encontrado">
          <p>{search ? 'Tente buscar com outro termo.' : 'O catálogo ainda está vazio.'}</p>
        </Empty>
      }}</QueryState>
    </section>
  </>
}

function BookingForm({ service }) {
  const { token } = useAuth()
  const navigate = useNavigate()
  const client = useQueryClient()
  const [form, setForm] = useState({ id_profissional: '', data_agendamento: '', horario: '' })
  const professionals = useRemote(['profissionais', service.id_servico], `/servicos/${service.id_servico}/profissionais`)
  const action = useMutation({
    mutationFn: () => api('/agendamentos', {
      method: 'POST', token, body: { ...form, id_servico: service.id_servico },
    }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ['agendamentos'] })
      navigate('/meus-agendamentos', { state: { message: 'Solicitação enviada com sucesso.' } })
    },
  })

  function changeBookingField(event) {
    const { name, value } = event.target
    setForm((previous) => {
      const updatedForm = { ...previous, [name]: value }
      if (name === 'data_agendamento') updatedForm.horario = ''
      return updatedForm
    })
  }

  function submitBooking(event) {
    event.preventDefault()
    action.mutate()
  }

  const now = localNow()
  const times = []
  for (let start = 8 * 60; start <= 18 * 60 - service.duracao_estimada; start += 30) {
    const hour = `${String(Math.floor(start / 60)).padStart(2, '0')}:${start % 60 ? '30' : '00'}`
    if (`${form.data_agendamento} ${hour}:00` > now) times.push(hour)
  }

  return <QueryState query={professionals}>{(list) => list.length ? <form className="panel form-stack"
    onSubmit={submitBooking}>
    <label>Profissional
      <select name="id_profissional" value={form.id_profissional} onChange={changeBookingField} required>
        <option value="">Selecione</option>
        {list.map((person) => <option key={person.id_profissional} value={person.id_profissional}>{person.nome} · {person.especialidade}</option>)}
      </select>
    </label>
    <div className="field-row">
      <label>Data<input type="date" name="data_agendamento" min={now.slice(0, 10)}
        value={form.data_agendamento} onChange={changeBookingField} required /></label>
      <label>Horário<select name="horario" value={form.horario} onChange={changeBookingField}
        disabled={!form.data_agendamento || !times.length} required>
        <option value="">{form.data_agendamento && !times.length ? 'Sem horários para esta data' : 'Selecione'}</option>
        {times.map((time) => <option key={time}>{time}</option>)}
      </select></label>
    </div>
    <p className="quiet">Horário de Brasília. A disponibilidade é conferida no envio.</p>
    {action.isError && <Notice type="error">{action.error.message}</Notice>}
    <div className="actions">
      <button className="button primary" disabled={action.isPending || !times.length || !form.data_agendamento}>
        {action.isPending ? 'Enviando…' : 'Solicitar atendimento'}
      </button>
      <Link className="button outline" to="/servicos">Voltar ao catálogo</Link>
    </div>
  </form> : <Empty icon={CalendarDays} title="Serviço indisponível">
    <p>O catálogo será atualizado quando houver profissionais ativos.</p>
    <Link className="button outline" to="/servicos">Voltar ao catálogo</Link>
  </Empty>}</QueryState>
}

export function BookService() {
  const { id } = useParams()
  const query = useRemote(['servicos'], '/servicos')
  return <QueryState query={query}>{(services) => {
    const service = services.find((item) => String(item.id_servico) === id)
    if (!service) return <Empty icon={Search} title="Serviço não encontrado">
      <Link className="button outline" to="/servicos">Voltar ao catálogo</Link>
    </Empty>
    return <div className="narrow">
      <PageHeading eyebrow="Novo agendamento" title={service.nome}
        description={`${service.duracao_estimada} min · A partir de ${money(service.preco_base)}`} />
      <BookingForm key={id} service={service} />
    </div>
  }}</QueryState>
}
