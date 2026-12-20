(() => {
  "use strict";
  const root = document.querySelector(".pa");
  if (!root) return;
  const find = selector => root.querySelector(selector);
  const mode = () => find('[name="modalidade"]:checked').value;
  const checks = [...root.querySelectorAll('#pa-items input')];
  const form = find('#pa-form');
  const day = find('#pa-date');
  const time = find('#pa-time');
  const status = find('#pa-status');
  const progress = find('#pa-progress');
  const localDate = date => {
    const pad = n => String(n).padStart(2, '0');
    return [date.getFullYear(), pad(date.getMonth()+1), pad(date.getDate())].join('-');
  };
  function refresh() {
    const current = mode();
    const visible = checks.filter(box => {
      const row = box.closest('label');
      row.hidden = !!row.dataset.mode && row.dataset.mode !== current;
      return !row.hidden;
    });
    const done = visible.filter(box => box.checked).length;
    progress.max = visible.length;
    progress.value = done;
    find('#pa-count').textContent = done === visible.length ?
      'Lista conferida. Consulte os avisos oficiais.' :
      done + ' de ' + visible.length + ' itens conferidos';
  }
  root.querySelectorAll('[name="modalidade"], #pa-items input').forEach(input => {
    input.addEventListener('change', refresh);
  });
  refresh();
  window.addEventListener('pageshow', refresh);
  find('.pa-meter').hidden = false;
  const printButton = find('#pa-print');
  printButton.hidden = false;
  printButton.addEventListener('click', () => window.print());

  // The device interprets local time. UTC stamps keep the same instant on import.
  function calendar(start, now) {
    const stamp = date => date.toISOString().replace(/[-:]/g, '').slice(0,15) + 'Z';
    return [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PINCIO//Passaporte//PT-BR',
      'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
      'UID:prenotami-' + stamp(start) + '@pincio-assessoria.vercel.app',
      'DTSTAMP:' + stamp(now), 'DTSTART:' + stamp(start),
      'DURATION:PT15M', 'SUMMARY:Consultar o Prenot@mi para passaporte italiano',
      'DESCRIPTION:Lembrete pessoal. Consulte o portal. Nenhuma vaga reservada.',
      'URL:https://prenotami.esteri.it/', 'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0S',
      'DESCRIPTION:Consultar o Prenot@mi', 'END:VALARM', 'END:VEVENT',
      'END:VCALENDAR', ''
    ].join('\r\n');
  }
  day.min = localDate(new Date());
  day.addEventListener('focus', () => {day.min = localDate(new Date());});
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (zone) find('#pa-zone').textContent = 'Fuso do dispositivo · ' + zone.replace(/_/g,' ');
  form.addEventListener('input', () => {status.textContent = '';});
  form.addEventListener('submit', event => {
    event.preventDefault();
    const now = new Date();
    const start = new Date(day.value + 'T' + time.value);
    status.dataset.error = 'true';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day.value) ||
        !/^\d{2}:\d{2}$/.test(time.value) || !Number.isFinite(start.getTime()) ||
        start <= now || localDate(start) !== day.value || start.toTimeString().slice(0,5) !== time.value) {
      status.textContent = 'Escolha uma data e um horário válidos no futuro.';
      return;
    }
    try {
      const file = new Blob([calendar(start, now)], {type:'text/calendar;charset=utf-8'});
      const url = URL.createObjectURL(file);
      const save = document.createElement('a');
      save.href = url;
      save.download = 'lembrete-passaporte-' + day.value + '.ics';
      form.append(save);
      save.click();
      save.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      delete status.dataset.error;
      status.textContent = 'Arquivo criado para ' + start.toLocaleString('pt-BR', {dateStyle:'short',timeStyle:'short'}) + '. Importe o lembrete na sua agenda.';
    } catch {
      status.textContent = 'Não foi possível gerar o arquivo. Crie um lembrete manual na sua agenda.';
    }
  });
  find('#pa-schedule').hidden = false;
})();

(() => {
  const form = document.querySelector('#pa-trial');
  if (!form) return;
  const status = document.querySelector('#trial-status');
  const button = form.querySelector('button');
  const event = name => (window.dataLayer ||= []).push({event:'passaporte_teste_' + name});
  document.querySelectorAll('a[href="#bot"]').forEach(a => a.addEventListener('click', () => event('clique')));
  form.addEventListener('input', () => event('inicio'), {once:true});
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (button.disabled || !form.reportValidity()) return;
    button.disabled = true;
    delete status.dataset.error;
    status.textContent = 'Solicitando seu acesso…';
    try {
      const response = await fetch(form.action, {
        method:'POST', credentials:'omit', redirect:'error',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({email:form.elements.email.value.trim(), aceite:form.elements.aceite.checked}),
        signal:AbortSignal.timeout(16000)
      });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error();
      status.textContent = data.demo ? 'Simulação concluída. Nenhum e-mail foi enviado.' :
        'Confira sua caixa de entrada e o spam. Se já pediu um teste, use a chave do primeiro e-mail.';
      button.textContent = 'Solicitação concluída';
      form.reset();
      if (!data.demo) event('solicitacao');
    } catch {
      status.dataset.error = '';
      status.textContent = 'Não conseguimos confirmar o envio. Tente mais tarde ou fale com a PINCIO pelo atendimento.';
      button.disabled = false;
      event('erro');
    }
  });
})();
