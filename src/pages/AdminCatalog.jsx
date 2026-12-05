import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus, Trash2, UsersRound, Wrench } from 'lucide-react'
import { api } from '../lib/api'
import { useAuth, useRemote } from '../lib/auth'
import { money } from '../lib/format'
import { Empty, Notice, PageHeading, QueryState } from '../components/ui'

const settings = {
  servicos: {
    title: 'Serviços', single: 'serviço', icon: Wrench, id: 'id_servico',
    description: 'Cadastre os serviços oferecidos, seus preços e a duração prevista.',
    fields: [['nome', 'Nome', 100], ['descricao', 'Descrição', 500], ['preco_base', 'Preço base (R$)'],
      ['duracao_estimada', 'Duração estimada (minutos)']],
    initial: { nome: '', descricao: '', preco_base: '', duracao_estimada: '60', ativo: true },
  },
  profissionais: {
    title: 'Profissionais', single: 'profissional', icon: UsersRound, id: 'id_profissional',
    description: 'Cadastre profissionais e defina os serviços que cada pessoa atende.',
    fields: [['nome', 'Nome', 100], ['especialidade', 'Especialidade', 80], ['telefone', 'Telefone', 30]],
    initial: { nome: '', especialidade: '', telefone: '', ativo: true, servicos_ids: [] },
  },
}

const numeric = {
  preco_base: { min: 0, max: 99999999.99, step: 0.01 },
  duracao_estimada: { min: 15, max: 480, step: 1 },
}

function RecordForm({ config, record, serviceQuery, professional, save, busy, close }) {
  const [form, setForm] = useState({ ...config.initial, ...record, ativo: record ? Boolean(record.ativo) : true })
  function change(event) {
    const { name, type, value, checked } = event.target
    setForm((previous) => ({ ...previous, [name]: type === 'checkbox' ? checked : value }))
  }

  function toggleService(id, checked) {
    setForm((previous) => ({
      ...previous, servicos_ids: checked
        ? [...previous.servicos_ids, id] : previous.servicos_ids.filter((value) => value !== id),
    }))
  }

  return <form className="panel form-stack admin-form" onSubmit={(event) => {
    event.preventDefault()
    save(form)
  }}>
    <h2>{record ? 'Editar' : 'Novo'} {config.single}</h2>
    {config.fields.map(([key, title, max]) => <label key={key}>{title}
      {key === 'descricao'
        ? <textarea name={key} value={form[key]} onChange={change} maxLength={max} rows={3} required />
        : <input type={numeric[key] ? 'number' : key === 'telefone' ? 'tel' : 'text'}
          name={key} value={form[key]} onChange={change} maxLength={max} {...numeric[key]} required />}
    </label>)}
    {professional && <fieldset><legend>Serviços atendidos</legend>
      <QueryState query={serviceQuery}>{(services) => services.length ? <div className="checkbox-grid">
        {services.map((service) => <label className="checkbox" key={service.id_servico}>
          <input type="checkbox" checked={form.servicos_ids.includes(service.id_servico)}
            onChange={(event) => toggleService(service.id_servico, event.target.checked)} />
          {service.nome}{service.ativo ? '' : ' (inativo)'}</label>)}
      </div> : <p>Cadastre um serviço para criar vínculos.</p>}</QueryState>
    </fieldset>}
    <label className="checkbox"><input type="checkbox" name="ativo" checked={form.ativo} onChange={change} /> Registro ativo</label>
    <div className="actions">
      <button className="button primary" disabled={busy || (professional && !serviceQuery.isSuccess)}>
        {busy ? 'Salvando…' : 'Salvar'}
      </button>
      <button type="button" className="button outline" onClick={close} disabled={busy}>Cancelar edição</button>
    </div>
  </form>
}

export function AdminCatalog({ entity }) {
  const config = settings[entity]
  const professional = entity === 'profissionais'
  const { token } = useAuth()
  const client = useQueryClient()
  const query = useRemote([entity], `/${entity}`)
  const serviceQuery = useRemote(['servicos'], professional ? '/servicos' : null)
  const [form, setForm] = useState(null)
  const [message, setMessage] = useState('')
  const action = useMutation({
    mutationFn: ({ method, id, body }) => api(`/${entity}${id ? `/${id}` : ''}`, { token, method, body }),
    onSuccess: async (_, request) => {
      setForm(null)
      setMessage(request.method === 'DELETE' ? 'Registro excluído com sucesso.' : 'Registro salvo com sucesso.')
      await Promise.all([
        client.invalidateQueries({ queryKey: ['servicos'] }),
        client.invalidateQueries({ queryKey: ['profissionais'] }),
      ])
    },
  })

  function open(record) {
    action.reset()
    setMessage('')
    setForm({ record })
  }

  function close() {
    action.reset()
    setForm(null)
  }

  function remove(id) {
    if (!window.confirm('Excluir este registro?')) return
    setMessage('')
    action.mutate({ method: 'DELETE', id })
  }

  return <>
    <PageHeading eyebrow="Administração" title={config.title} description={config.description}
      action={<button className="button primary" disabled={action.isPending} onClick={() => open(null)}>
        <Plus size={18} /> Novo {config.single}
      </button>} />
    {message && <Notice type="success">{message}</Notice>}
    {action.isError && <Notice type="error">{action.error.message}</Notice>}
    {form && <RecordForm key={form.record?.[config.id] || 'new'} config={config} record={form.record}
      professional={professional} serviceQuery={serviceQuery} busy={action.isPending} close={close}
      save={(body) => action.mutate({
        method: form.record ? 'PUT' : 'POST', id: form.record?.[config.id], body,
      })} />}
    <QueryState query={query}>{(items) => items.length ? <div className="panel records">
      {items.map((item) => <article className="record" key={item[config.id]}>
        <span className="tile-icon"><config.icon size={21} aria-hidden="true" /></span>
        <div className="record-copy"><h2>{item.nome}</h2>
          <p>{professional ? `${item.especialidade} · ${item.telefone}`
            : `${money(item.preco_base)} · ${item.duracao_estimada} min`}</p>
          {professional && <small>{item.servicos_ids.length} serviço(s) vinculado(s)</small>}
        </div>
        <span className={`status ${item.ativo ? 'concluido' : 'cancelado'}`}>{item.ativo ? 'Ativo' : 'Inativo'}</span>
        <div className="actions">
          <button className="icon-button" disabled={action.isPending} onClick={() => open(item)}
            aria-label={`Editar ${item.nome}`} title="Editar"><Pencil size={18} /></button>
          <button className="icon-button delete" disabled={action.isPending} onClick={() => remove(item[config.id])}
            aria-label={`Excluir ${item.nome}`} title="Excluir"><Trash2 size={18} /></button>
        </div>
      </article>)}
    </div> : <Empty icon={config.icon} title="Nenhum registro cadastrado">
      <p>Use o botão de cadastro acima para começar.</p>
    </Empty>}</QueryState>
  </>
}
