(() => {
  'use strict';
  const root = document.querySelector('[data-capture-inbox]:not([hidden])');
  if (!root) return;
  const select = selector => root.querySelector(selector);
  const form = select('#capture-form');
  const input = select('#capture-text');
  const status = select('#capture-status');
  const sync = select('#capture-sync');
  const pending = select('#capture-pending');
  const inbox = select('#capture-items');
  const inboxStatus = select('#capture-inbox-status');
  const prefix = 'cortana-capture-v1:';
  const endpoint = '/api/captures';
  let syncing = false;
  let listVersion = 0;

  function queued() {
    return Object.keys(localStorage).filter(key => key.startsWith(prefix))
      .map(key => ({ id: key.slice(prefix.length), text: localStorage.getItem(key) }))
      .filter(note => note.text !== null);
  }

  function renderPending() {
    try {
      const notes = queued();
      pending.replaceChildren(...notes.map(note => {
        const item = document.createElement('li');
        item.textContent = note.text;
        return item;
      }));
      sync.disabled = syncing || !notes.length;
    } catch {
      status.textContent = 'El navegador no permite acceder a las ideas guardadas en este dispositivo.';
      sync.disabled = true;
    }
  }

  async function request(path, method, body) {
    const token = document.querySelector('meta[name="cortana-token"]').content;
    const response = await fetch(path, {
      method, headers: { 'X-Cortana-Token': token, 'Content-Type': 'application/json' },
      ...(body ? { body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(9000)
    });
    if (!response.ok) throw Object.assign(Error(), { status: response.status });
    return response.json();
  }

  function errorMessage(error, fallback) {
    if (error.status === 401) return 'Inicia sesión para acceder a la bandeja. Las ideas pendientes siguen en este dispositivo.';
    if (error.status === 403) return 'Recarga Cortana para recuperar el acceso a la bandeja.';
    if (error.status === 409) return 'Hay una idea distinta con el mismo identificador. Se conservó la copia local.';
    return fallback;
  }

  async function loadInbox() {
    const version = ++listVersion;
    try {
      const { items } = await request(endpoint, 'GET');
      if (version !== listVersion) return;
      inbox.replaceChildren(...items.map(note => {
        const item = document.createElement('li');
        const text = document.createElement('p');
        text.textContent = note.text;
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'quiet-button';
        remove.textContent = 'Eliminar idea';
        remove.onclick = async () => {
          if (!window.confirm('¿Eliminar esta idea de la bandeja?')) return;
          remove.disabled = true;
          try {
            await request(endpoint + '/' + encodeURIComponent(note.id), 'DELETE', {});
            await loadInbox();
            status.textContent = 'Idea eliminada de la bandeja.';
          } catch (error) {
            status.textContent = errorMessage(error, 'Borrado sin confirmar. Vuelve a abrir la bandeja para comprobarlo.');
            remove.disabled = false;
          }
        };
        const draftButton = (label, prepare) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'quiet-button';
          button.textContent = label;
          button.onclick = async () => {
            button.disabled = true;
            try { await prepare(); }
            catch (error) { status.textContent = error.message; }
            finally { button.disabled = false; }
          };
          return button;
        };
        const study = draftButton('Preparar pregunta de estudio', async () => {
          if (!window.Workspace?.prepareStudyQuestion) throw Error('Ojos de Cortana no está disponible.');
          await window.Workspace.prepareStudyQuestion(note.text);
        });
        const agenda = draftButton('Preparar en Agenda', () => {
          if (!window.AgendaPanel) throw Error('Agenda no está disponible.');
          window.AgendaPanel.useDraft({
            title: note.text.length <= 200 ? note.text : '',
            syllabus: note.text.length > 200 ? note.text : '',
            kind: 'activity', notify: true
          });
        });
        item.append(text, study, agenda, remove);
        return item;
      }));
      inboxStatus.textContent = items.length ? '' : 'Todavía no hay ideas en la bandeja.';
    } catch (error) {
      if (version !== listVersion) return;
      inbox.replaceChildren();
      inboxStatus.textContent = errorMessage(error, 'Bandeja sin conexión. Las ideas pendientes se muestran arriba.');
    }
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text || text.length > 1000) return;
    try {
      if (queued().length >= 30) {
        status.textContent = 'Envía alguna idea pendiente antes de guardar otra.';
        return;
      }
      localStorage.setItem(prefix + crypto.randomUUID(), text);
    } catch {
      status.textContent = 'No se pudo guardar. Tu texto sigue en el formulario.';
      return;
    }
    input.value = '';
    status.textContent = 'Guardada en este dispositivo. Pendiente de enviar.';
    renderPending();
  });

  sync.onclick = async () => {
    if (syncing) return;
    syncing = true;
    renderPending();
    status.textContent = 'Enviando a Cortana…';
    try {
      let received = 0;
      let deleted = 0;
      for (const note of queued()) {
        const result = await request(endpoint, 'POST', note);
        if (result.id !== note.id || !['received', 'deleted'].includes(result.status)) throw Error();
        localStorage.removeItem(prefix + note.id);
        if (result.status === 'received') received++;
        else deleted++;
      }
      status.textContent = [
        received ? 'Ideas recibidas en Cortana: ' + received + '.' : '',
        deleted ? 'Se descartaron copias de ideas ya eliminadas: ' + deleted + '.' : ''
      ].filter(Boolean).join(' ') || 'No hay ideas pendientes.';
      await loadInbox();
    } catch (error) {
      status.textContent = errorMessage(error, 'Envío sin confirmar. Puedes reintentar con las mismas ideas.');
    } finally {
      syncing = false;
      renderPending();
    }
  };

  window.addEventListener('storage', event => {
    if (!event.key || event.key.startsWith(prefix)) renderPending();
  });
  root.addEventListener('toggle', () => {
    if (root.open) { renderPending(); void loadInbox(); }
  });
  renderPending();
})();
