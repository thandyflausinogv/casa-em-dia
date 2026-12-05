export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export function fail(status, message) {
  throw new HttpError(status, message)
}

export function text(value, label, min, max) {
  const clean = typeof value === 'string' ? value.trim() : ''
  if (clean.length < min || clean.length > max) {
    fail(400, `${label} deve ter entre ${min} e ${max} caracteres.`)
  }
  return clean
}

export function integer(value, label, min = 1, max = Number.MAX_SAFE_INTEGER) {
  const number = Number(value)
  if (!['number', 'string'].includes(typeof value) || String(value).trim() === ''
    || !Number.isSafeInteger(number) || number < min || number > max) {
    fail(400, `${label} inválido.`)
  }
  return number
}

export function localDateTime() {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'medium',
  }).format(new Date())
}

export function bookingTime(date, hour) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)
    || typeof hour !== 'string' || !/^(0[89]|1[0-7]):(00|30)$/.test(hour)) {
    fail(400, 'Informe uma data e um horário de atendimento válidos.')
  }
  const parsed = new Date(`${date}T00:00:00Z`)
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    fail(400, 'Informe uma data válida.')
  }
  if (`${date} ${hour}:00` <= localDateTime()) fail(400, 'Escolha um horário futuro.')
  return hour
}
