import { carregarDados } from './api.js';
import { estado, completar, salvarAoSair } from './estado.js';
import { ajustarCampos, el } from './ui.js';
import * as p from './paginas.js';

const app = document.getElementById('app');
const menu = document.getElementById('menu');
const botaoMenu = document.getElementById('botao-menu');

const paginas = {
  inicio: p.paginaInicio,
  disciplinas: p.paginaDisciplinas,
  midias: p.paginaMidias,
  codigos: p.paginaCodigos,
  relatorios: p.paginaRelatorios,
  aprendizagens: p.paginaAprendizagens,
  competencias: p.paginaCompetencias,
  autoavaliacao: p.paginaAutoavaliacao
};

function desenhar() {
  const partes = location.hash.replace('#', '').split('/');
  const nome = paginas[partes[0]] ? partes[0] : 'inicio';
  app.textContent = '';
  paginas[nome](app, desenhar, partes[1]);

  menu.querySelectorAll('a').forEach(function (link) {
    const ativo = link.dataset.pagina === nome;
    link.classList.toggle('ativo', ativo);
    if (ativo) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
  });
  ajustarCampos(app);   // ajusta a altura depois que os campos entram na página
}

botaoMenu.addEventListener('click', function () {
  const aberto = menu.classList.toggle('aberto');
  botaoMenu.setAttribute('aria-expanded', aberto);
});

window.addEventListener('hashchange', function () {
  menu.classList.remove('aberto');
  botaoMenu.setAttribute('aria-expanded', 'false');
  desenhar();
  window.scrollTo(0, 0);
});
window.addEventListener('resize', function () { ajustarCampos(app); });
window.addEventListener('pagehide', salvarAoSair);

// Se você usa o portfólio no celular e no computador, ao voltar para esta janela
// buscamos o que foi salvo no outro aparelho (só quando não há nada pendente aqui).
async function atualizarDoServidor() {
  if (!estado.dados || estado.pendente || estado.salvando) return;
  try {
    const novo = completar(await carregarDados());
    if (estado.pendente || estado.salvando) return;
    if (JSON.stringify(novo) !== JSON.stringify(estado.dados)) {
      estado.dados = novo;
      desenhar();
    }
  } catch (erro) {
    // sem conexão agora: tudo bem, tentamos na próxima vez
  }
}
window.addEventListener('focus', atualizarDoServidor);
document.addEventListener('visibilitychange', function () {
  if (document.hidden) salvarAoSair(); else atualizarDoServidor();
});

async function iniciar() {
  try {
    estado.dados = completar(await carregarDados());
    desenhar();
  } catch (erro) {
    const aviso = el('div', 'vazio erro-carregar');
    aviso.appendChild(el('p', '', 'Não foi possível carregar o portfólio. Confira se o servidor está rodando (node server.js na pasta backend).'));
    const tentar = el('button', 'botao', 'Tentar de novo');
    tentar.type = 'button';
    tentar.addEventListener('click', iniciar);
    aviso.appendChild(tentar);
    app.textContent = '';
    app.appendChild(aviso);
  }
}
iniciar();
