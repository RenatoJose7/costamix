const get = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!
const number = (input: HTMLInputElement) => Number(input.value.trim().replace(',', '.'))
const format = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 6, useGrouping: false })
function validate(input: HTMLInputElement) {
  input.setCustomValidity('')
  if (!input.value) return
  if (input.inputMode === 'decimal') {
    if (
      !/^\d*([,.]\d+)?$/.test(input.value.trim()) ||
      !Number.isFinite(number(input)) ||
      number(input) <= 0
    )
      input.setCustomValidity('Informe um número maior que zero.')
  } else if (input.required && !input.value.trim()) input.setCustomValidity('Preencha este campo.')
}
export function forms() {
  const quote = get<HTMLDialogElement>('#quote'),
    preview = get('#preview')
  const request = get<HTMLFormElement>('#request'),
    calc = get<HTMLFormElement>('#calc')
  const field = (name: string) => request.elements.namedItem(name) as HTMLInputElement
  const date = field('data'),
    message = get<HTMLTextAreaElement>('textarea')
  const today = new Date()
  date.min = new Date(+today - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
  const edit = () => {
    request.hidden = false
    preview.hidden = true
  }
  function open() {
    edit()
    quote.showModal()
    quote.scrollTop = 0
  }
  document.querySelectorAll<HTMLElement>('[data-quote]').forEach((btn) => (btn.onclick = open))
  get('#story-link').onclick = () => get<HTMLDialogElement>('#story').showModal()
  document.querySelectorAll<HTMLDialogElement>('dialog').forEach((dialog) => {
    dialog.querySelector<HTMLElement>('.close')!.onclick = () => dialog.close()
    dialog.onclick = (e) => {
      const r = dialog.getBoundingClientRect()
      if (
        e.target === dialog &&
        (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      )
        dialog.close()
    }
  })
  document
    .querySelectorAll('input')
    .forEach((input) => input.addEventListener('input', () => validate(input)))
  const inputs = Array.from(calc.querySelectorAll('input')),
    result = get('output'),
    button = get('#calc button')
  let volume = ''
  function compute() {
    const [length, width, depth] = inputs.map(number)
    const total = (length * width * depth) / 100
    volume =
      inputs.every((input) => input.validity.valid) && Number.isFinite(total) && total >= 0.000001
        ? format(total)
        : ''
    result.textContent = (volume || '—') + ' m³'
    button.firstChild!.textContent = volume ? 'Solicitar orçamento ' : 'Calcular volume '
    return volume
  }
  calc.oninput = () => {
    inputs.forEach(validate)
    compute()
  }
  calc.onsubmit = (e) => {
    e.preventDefault()
    if (!compute()) {
      inputs[2].setCustomValidity('Verifique as dimensões da peça.')
      inputs[2].reportValidity()
      return
    }
    field('volume').value = volume
    validate(field('volume'))
    open()
  }
  request.onsubmit = (e) => {
    e.preventDefault()
    const value = (n: string) => field(n).value.trim()
    message.value = [
      `Olá, Costa Mix! Sou ${value('nome')} e gostaria de um orçamento de concreto usinado.`,
      'Obra em ' + value('obra'),
      'Data pretendida de ' + value('data').split('-').reverse().join('/'),
      'Volume de ' + value('volume').replace('.', ',') + ' m³',
      value('fck') && 'FCK de ' + value('fck') + ' MPa',
      'Bombeamento — ' + value('bomba'),
      value('obs'),
    ]
      .filter(Boolean)
      .join('\n')
    request.hidden = true
    preview.hidden = false
    quote.scrollTop = 0
    get('#preview [role=status]').textContent = ''
    get('#copy').focus()
  }
  get('#edit').onclick = () => {
    edit()
    field('nome').focus()
  }
  get('#copy').onclick = async () => {
    const status = get('#preview [role=status]')
    try {
      await navigator.clipboard.writeText(message.value)
      status.textContent = 'Mensagem copiada.'
    } catch {
      message.select()
      status.textContent = 'Selecione a opção de copiar do seu dispositivo.'
    }
  }
}
