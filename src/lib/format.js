export const statusLabels = {
  pendente: 'Pendente',
  confirmado: 'Confirmado',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
}

export function money(value) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
}

export function localNow() {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'medium',
  }).format(new Date())
}

export function formatDate(iso) {
  return iso.split('-').reverse().join('/')
}

export function bookingEnd(booking) {
  const [hours, minutes] = booking.horario.split(':').map(Number)
  const end = hours * 60 + minutes + Number(booking.duracao_minutos)
  const hour = String(Math.floor(end / 60)).padStart(2, '0')
  const minute = String(end % 60).padStart(2, '0')
  return `${booking.data_agendamento} ${hour}:${minute}:00`
}
