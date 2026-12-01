export function el(tag, classe, texto) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texto) e.textContent = texto;
  return e;
}

// faz o campo crescer conforme o texto digitado
export function crescer(campo) {
  campo.style.height = 'auto';
  const bordas = campo.offsetHeight - campo.clientHeight;
  campo.style.height = campo.scrollHeight + bordas + 'px';
}

export function ajustarCampos(raiz) {
  raiz.querySelectorAll('textarea').forEach(crescer);
}

export function criarLinha(valor, dica, rotulo, aoMudar) {
  const campo = el('input', 'campo');
  campo.type = 'text';
  campo.value = valor || '';
  campo.placeholder = dica || '';
  campo.setAttribute('aria-label', rotulo || dica || 'Campo de texto');
  campo.addEventListener('input', function () { aoMudar(campo.value); });
  return campo;
}

export function criarTexto(valor, dica, rotulo, aoMudar, codigo) {
  const campo = el('textarea', 'campo' + (codigo ? ' codigo' : ''));
  campo.value = valor || '';
  campo.placeholder = dica || '';
  campo.setAttribute('aria-label', rotulo || dica || 'Campo de texto');
  if (codigo) { campo.wrap = 'off'; campo.spellcheck = false; }
  campo.addEventListener('input', function () {
    aoMudar(campo.value);
    crescer(campo);
  });
  return campo;
}

export function criarOpcoes(valor, opcoes, rotulo, aoMudar) {
  const campo = el('select', 'campo opcoes');
  campo.setAttribute('aria-label', rotulo);
  opcoes.forEach(function (texto) {
    const o = el('option', '', texto);
    o.value = texto;
    campo.appendChild(o);
  });
  campo.value = valor || opcoes[0];
  campo.addEventListener('change', function () { aoMudar(campo.value); });
  return campo;
}
