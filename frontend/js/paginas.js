import { estado, mudou, novoId, AREAS } from './estado.js';
import { el, criarLinha, criarTexto, criarOpcoes } from './ui.js';
import { enviarArquivo, apagarArquivo } from './api.js';

/* ---------- configuração dos registros de cada aba ---------- */
const TIPOS_DISCIPLINA = ['Aprendizado', 'Atividade', 'Trabalho', 'Experiência prática', 'Produção escolar', 'Outro'];

const CONFIG = {
  disciplina: {
    adicionar: 'Adicionar registro',
    vazio: 'Nada registrado nesta área ainda. Use o botão abaixo para adicionar o que você aprendeu, atividades, trabalhos e produções.',
    campos: [
      { nome: 'tipo', tipo: 'opcoes', rotulo: 'Tipo do registro', opcoes: TIPOS_DISCIPLINA },
      { nome: 'titulo', tipo: 'linha', rotulo: 'Título', dica: 'Título do registro', grande: true },
      { nome: 'texto', tipo: 'texto', rotulo: 'Conteúdo', dica: 'Escreva aqui: o que você aprendeu, fez ou produziu...' }
    ]
  },
  aprendizagens: {
    adicionar: 'Adicionar aprendizagem',
    vazio: 'Nenhuma aprendizagem registrada ainda.',
    campos: [
      { nome: 'titulo', tipo: 'linha', rotulo: 'Título', dica: 'O que você aprendeu?', grande: true },
      { nome: 'texto', tipo: 'texto', rotulo: 'Detalhes', dica: 'Conte com as suas palavras como foi e onde você usou isso...' }
    ]
  },
  autoavaliacao: {
    adicionar: 'Adicionar reflexão',
    mostrarData: true,
    vazio: 'Nenhuma reflexão ainda. Escreva sobre conquistas, dificuldades e a sua evolução.',
    campos: [
      { nome: 'titulo', tipo: 'linha', rotulo: 'Título', dica: 'Sobre o que é esta reflexão?', grande: true },
      { nome: 'texto', tipo: 'texto', rotulo: 'Reflexão', dica: 'Escreva à vontade, o texto pode ser longo...' }
    ]
  },
  codigos: {
    adicionar: 'Adicionar código',
    vazio: 'Nenhum código registrado ainda.',
    campos: [
      { nome: 'titulo', tipo: 'linha', rotulo: 'Título', dica: 'Nome do código ou do exercício', grande: true },
      { nome: 'linguagem', tipo: 'linha', rotulo: 'Linguagem', dica: 'Linguagem (JavaScript, Python...)' },
      { nome: 'descricao', tipo: 'texto', rotulo: 'Descrição', dica: 'O que este código faz?' },
      { nome: 'texto', tipo: 'codigo', rotulo: 'Código', dica: 'Cole ou digite o código aqui' }
    ]
  },
  relatorios: {
    adicionar: 'Adicionar relatório',
    vazio: 'Nenhum relatório registrado ainda.',
    campos: [
      { nome: 'titulo', tipo: 'linha', rotulo: 'Título', dica: 'Título do relatório', grande: true },
      { nome: 'texto', tipo: 'texto', rotulo: 'Resumo', dica: 'Resuma o projeto, o método e os resultados...' },
      { nome: 'arquivo', tipo: 'arquivo', rotulo: 'Arquivo PDF', aceita: 'application/pdf' }
    ]
  },
  competencias: {
    adicionar: 'Adicionar competência',
    vazio: 'Nenhuma competência registrada ainda.',
    campos: [
      { nome: 'titulo', tipo: 'linha', rotulo: 'Competência', dica: 'Nome da competência', grande: true },
      { nome: 'categoria', tipo: 'linha', rotulo: 'Categoria', dica: 'Categoria (técnica, criativa, cognitiva, colaborativa...)' },
      { nome: 'texto', tipo: 'texto', rotulo: 'Descrição', dica: 'Como você desenvolveu e usou essa competência?' }
    ]
  }
};

/* ---------- peças reaproveitadas ---------- */
function cabecalho(titulo, intro) {
  const caixa = el('div', 'cabecalho-pagina');
  caixa.appendChild(el('h1', '', titulo));
  caixa.appendChild(el('p', '', intro));
  return caixa;
}

function montarArquivo(c, registro, redesenhar) {
  const caixa = el('div', 'arquivo');
  const aviso = el('p', 'mensagem');
  aviso.setAttribute('role', 'status');
  const atual = registro[c.nome];

  if (atual) {
    const link = el('a', '', registro.nomeArquivo || 'Abrir arquivo enviado');
    link.href = '/uploads/' + atual;
    link.target = '_blank';
    link.rel = 'noopener';
    caixa.appendChild(link);
  } else {
    caixa.appendChild(el('span', 'suave', 'Nenhum arquivo enviado'));
  }

  const entrada = el('input');
  entrada.type = 'file';
  entrada.accept = c.aceita;
  entrada.hidden = true;
  entrada.addEventListener('change', async function () {
    const arquivo = entrada.files[0];
    if (!arquivo) return;
    aviso.className = 'mensagem';
    aviso.textContent = 'Enviando...';
    try {
      const r = await enviarArquivo(arquivo);
      if (atual) apagarArquivo(atual).catch(function () {});
      registro[c.nome] = r.arquivo;
      registro.nomeArquivo = arquivo.name;
      mudou();
      redesenhar();
    } catch (erro) {
      aviso.className = 'mensagem erro';
      aviso.textContent = erro.message;
    }
  });

  const enviar = el('button', 'botao claro pequeno', atual ? 'Substituir arquivo' : 'Enviar arquivo');
  enviar.type = 'button';
  enviar.addEventListener('click', function () { entrada.click(); });
  caixa.append(entrada, enviar);

  if (atual) {
    const remover = el('button', 'botao claro pequeno', 'Remover arquivo');
    remover.type = 'button';
    remover.addEventListener('click', function () {
      apagarArquivo(atual).catch(function () {});
      registro[c.nome] = '';
      registro.nomeArquivo = '';
      mudou();
      redesenhar();
    });
    caixa.appendChild(remover);
  }
  caixa.appendChild(aviso);
  return caixa;
}

function montarCampo(c, registro, redesenhar) {
  const guardar = function (valor) { registro[c.nome] = valor; mudou(); };
  if (c.tipo === 'opcoes') return criarOpcoes(registro[c.nome], c.opcoes, c.rotulo, guardar);
  if (c.tipo === 'texto') return criarTexto(registro[c.nome], c.dica, c.rotulo, guardar, false);
  if (c.tipo === 'codigo') return criarTexto(registro[c.nome], c.dica, c.rotulo, guardar, true);
  if (c.tipo === 'arquivo') return montarArquivo(c, registro, redesenhar);
  const linha = criarLinha(registro[c.nome], c.dica, c.rotulo, guardar);
  if (c.grande) linha.classList.add('grande');
  return linha;
}

function excluir(lista, registro, cfg, redesenhar) {
  const temTexto = cfg.campos.some(function (c) { return c.tipo !== 'opcoes' && registro[c.nome]; });
  if (temTexto && !confirm('Excluir este registro? Isso não pode ser desfeito.')) return;
  lista.splice(lista.indexOf(registro), 1);
  cfg.campos.forEach(function (c) {
    if (c.tipo === 'arquivo' && registro[c.nome]) apagarArquivo(registro[c.nome]).catch(function () {});
  });
  mudou();
  redesenhar();
}

function montarCartao(lista, registro, cfg, redesenhar) {
  const cartao = el('article', 'cartao');
  cartao.dataset.id = registro.id;
  const principal = cfg.campos.findIndex(function (c) { return c.tipo === 'linha' || c.tipo === 'texto' || c.tipo === 'codigo'; });

  cfg.campos.forEach(function (c, posicao) {
    const campo = montarCampo(c, registro, redesenhar);
    if (posicao === principal) campo.classList.add('principal');
    cartao.appendChild(campo);
  });

  const rodape = el('div', 'rodape-cartao');
  if (cfg.mostrarData && registro.criadoEm) {
    rodape.appendChild(el('span', 'suave', 'Escrito em ' + new Date(registro.criadoEm).toLocaleDateString('pt-BR')));
  }
  const apagar = el('button', 'botao claro pequeno', 'Excluir');
  apagar.type = 'button';
  apagar.addEventListener('click', function () { excluir(lista, registro, cfg, redesenhar); });
  rodape.appendChild(apagar);
  cartao.appendChild(rodape);
  return cartao;
}

function listaDeRegistros(lista, cfg, redesenhar) {
  const caixa = el('div', 'registros');
  if (lista.length === 0) caixa.appendChild(el('p', 'vazio', cfg.vazio));
  lista.forEach(function (registro) { caixa.appendChild(montarCartao(lista, registro, cfg, redesenhar)); });

  const adicionar = el('button', 'botao', '+ ' + cfg.adicionar);
  adicionar.type = 'button';
  adicionar.addEventListener('click', function () {
    const novo = { id: novoId(), criadoEm: new Date().toISOString() };
    cfg.campos.forEach(function (c) { novo[c.nome] = c.tipo === 'opcoes' ? c.opcoes[0] : ''; });
    lista.push(novo);
    mudou();
    redesenhar();
    const campo = document.querySelector('[data-id="' + novo.id + '"] .principal');
    if (campo) { campo.focus(); campo.scrollIntoView({ block: 'center' }); }
  });
  caixa.appendChild(adicionar);
  return caixa;
}

/* ---------- páginas ---------- */
export function paginaInicio(raiz) {
  const d = estado.dados;
  const capa = el('section', 'capa');
  capa.appendChild(criarLinha(d.perfil.nome, 'Seu nome', 'Seu nome', function (v) { d.perfil.nome = v; mudou(); }));
  capa.lastChild.classList.add('capa-nome');
  capa.appendChild(criarTexto(d.perfil.apresentacao, 'Escreva aqui uma apresentação sobre você e sobre o seu itinerário...', 'Apresentação', function (v) { d.perfil.apresentacao = v; mudou(); }));
  capa.lastChild.classList.add('capa-texto');
  raiz.appendChild(capa);

  function contar(lista) {
    return lista.length === 0 ? 'vazio' : lista.length + (lista.length === 1 ? ' registro' : ' registros');
  }
  let totalDisciplinas = 0;
  AREAS.forEach(function (a) { totalDisciplinas += d.disciplinas[a.id].length; });
  const itens = [
    ['disciplinas', 'Disciplinas', totalDisciplinas === 0 ? 'vazio' : totalDisciplinas + ' registros'],
    ['midias', 'Fotos e Vídeos', contar(d.midias)],
    ['codigos', 'Códigos', contar(d.codigos)],
    ['relatorios', 'Relatórios', contar(d.relatorios)],
    ['aprendizagens', 'Aprendizagens', contar(d.aprendizagens)],
    ['competencias', 'Competências', contar(d.competencias)],
    ['autoavaliacao', 'Autoavaliação', contar(d.autoavaliacao)]
  ];
  const indice = el('ul', 'indice');
  itens.forEach(function (i) {
    const item = el('li');
    const link = el('a');
    link.href = '#' + i[0];
    link.append(el('span', '', i[1]), el('span', 'suave', i[2]));
    item.appendChild(link);
    indice.appendChild(item);
  });
  raiz.appendChild(indice);
}

export function paginaDisciplinas(raiz, redesenhar, subpagina) {
  raiz.appendChild(cabecalho('Disciplinas', 'Escolha uma área e registre o que aprendeu, as atividades, os trabalhos e as produções.'));

  const area = AREAS.find(function (a) { return a.id === subpagina; }) || AREAS[0];
  const abas = el('div', 'abas');
  abas.setAttribute('role', 'tablist');
  AREAS.forEach(function (a) {
    const aba = el('a', 'aba' + (a.id === area.id ? ' ativa' : ''), a.nome);
    aba.href = '#disciplinas/' + a.id;
    aba.setAttribute('role', 'tab');
    aba.setAttribute('aria-selected', a.id === area.id);
    abas.appendChild(aba);
  });
  raiz.appendChild(abas);
  raiz.appendChild(listaDeRegistros(estado.dados.disciplinas[area.id], CONFIG.disciplina, redesenhar));
}

export function paginaAprendizagens(raiz, redesenhar) {
  raiz.appendChild(cabecalho('Aprendizagens', 'Os conhecimentos que você construiu ao longo do itinerário.'));
  raiz.appendChild(listaDeRegistros(estado.dados.aprendizagens, CONFIG.aprendizagens, redesenhar));
}
export function paginaAutoavaliacao(raiz, redesenhar) {
  raiz.appendChild(cabecalho('Autoavaliação', 'Um espaço livre para refletir sobre conquistas, dificuldades e a sua evolução.'));
  raiz.appendChild(listaDeRegistros(estado.dados.autoavaliacao, CONFIG.autoavaliacao, redesenhar));
}
export function paginaCodigos(raiz, redesenhar) {
  raiz.appendChild(cabecalho('Códigos', 'Códigos que você produziu e as tecnologias que usou.'));
  raiz.appendChild(listaDeRegistros(estado.dados.codigos, CONFIG.codigos, redesenhar));
}
export function paginaRelatorios(raiz, redesenhar) {
  raiz.appendChild(cabecalho('Relatórios', 'Documentação dos projetos, métodos e resultados.'));
  raiz.appendChild(listaDeRegistros(estado.dados.relatorios, CONFIG.relatorios, redesenhar));
}
export function paginaCompetencias(raiz, redesenhar) {
  raiz.appendChild(cabecalho('Competências', 'Habilidades técnicas, criativas, cognitivas e colaborativas que você desenvolveu.'));
  raiz.appendChild(listaDeRegistros(estado.dados.competencias, CONFIG.competencias, redesenhar));
}

/* ---------- fotos e vídeos ---------- */
let filtroMidia = 'todos';

function idDoYoutube(link) {
  try {
    const u = new URL(link.trim());
    let id = null;
    if (u.hostname === 'youtu.be') id = u.pathname.slice(1);
    else if (u.hostname.endsWith('youtube.com')) {
      if (u.pathname === '/watch') id = u.searchParams.get('v');
      const m = u.pathname.match(/^\/(embed|shorts)\/([\w-]+)/);
      if (m) id = m[2];
    }
    return id && /^[\w-]{6,20}$/.test(id) ? id : null;
  } catch (erro) {
    return null;
  }
}

function tipoDoArquivo(arquivo) {
  if (arquivo.type.startsWith('image/')) return 'foto';
  if (arquivo.type.startsWith('video/')) return 'video';
  return null;
}

export function paginaMidias(raiz, redesenhar) {
  const lista = estado.dados.midias;
  raiz.appendChild(cabecalho('Fotos e Vídeos', 'Registros de atividades, experiências, trabalhos e projetos.'));

  const aviso = el('p', 'mensagem');
  aviso.setAttribute('role', 'status');

  // adicionar arquivos
  const entrada = el('input');
  entrada.type = 'file';
  entrada.accept = 'image/*,video/*';
  entrada.multiple = true;
  entrada.hidden = true;
  entrada.addEventListener('change', async function () {
    const arquivos = Array.from(entrada.files);
    const recusados = [];
    let enviados = 0;
    for (let i = 0; i < arquivos.length; i++) {
      const tipo = tipoDoArquivo(arquivos[i]);
      if (!tipo) { recusados.push(arquivos[i].name); continue; }
      aviso.className = 'mensagem';
      aviso.textContent = 'Enviando ' + (i + 1) + ' de ' + arquivos.length + ': ' + arquivos[i].name;
      try {
        const r = await enviarArquivo(arquivos[i]);
        lista.push({ id: novoId(), tipo: tipo, titulo: '', legenda: '', arquivo: r.arquivo });
        enviados++;
        mudou();
      } catch (erro) {
        recusados.push(arquivos[i].name + ' (' + erro.message + ')');
      }
    }
    if (recusados.length) {
      aviso.className = 'mensagem erro';
      aviso.textContent = 'Não foi possível enviar: ' + recusados.join('; ');
      if (enviados) setTimeout(redesenhar, 0);
    } else {
      redesenhar();
    }
  });
  const botaoArquivo = el('button', 'botao', '+ Adicionar fotos ou vídeos');
  botaoArquivo.type = 'button';
  botaoArquivo.addEventListener('click', function () { entrada.click(); });

  // adicionar link do YouTube
  const campoLink = el('input', 'campo');
  campoLink.type = 'text';
  campoLink.placeholder = 'Ou cole um link do YouTube';
  campoLink.setAttribute('aria-label', 'Link do YouTube');
  const botaoLink = el('button', 'botao claro', 'Adicionar link');
  botaoLink.type = 'button';
  function adicionarLink() {
    const id = idDoYoutube(campoLink.value);
    if (!id) {
      aviso.className = 'mensagem erro';
      aviso.textContent = 'Esse link não parece ser do YouTube. Copie o endereço da barra do navegador.';
      return;
    }
    lista.push({ id: novoId(), tipo: 'youtube', titulo: '', legenda: '', embed: id });
    mudou();
    redesenhar();
  }
  botaoLink.addEventListener('click', adicionarLink);
  campoLink.addEventListener('keydown', function (e) { if (e.key === 'Enter') adicionarLink(); });

  const barra = el('div', 'barra-midias');
  barra.append(botaoArquivo, entrada, campoLink, botaoLink);
  raiz.append(barra, aviso);

  // filtro
  const filtros = el('div', 'filtros');
  [['todos', 'Tudo'], ['foto', 'Fotos'], ['video', 'Vídeos']].forEach(function (f) {
    const b = el('button', 'filtro' + (filtroMidia === f[0] ? ' ativo' : ''), f[1]);
    b.type = 'button';
    b.setAttribute('aria-pressed', filtroMidia === f[0]);
    b.addEventListener('click', function () { filtroMidia = f[0]; redesenhar(); });
    filtros.appendChild(b);
  });
  raiz.appendChild(filtros);

  // janela para ampliar foto
  const janela = el('dialog', 'ampliada');
  const grande = el('img');
  const fechar = el('button', 'botao', 'Fechar');
  fechar.type = 'button';
  fechar.addEventListener('click', function () { janela.close(); });
  janela.append(grande, fechar);
  raiz.appendChild(janela);

  const visiveis = lista.filter(function (m) {
    return filtroMidia === 'todos' || (filtroMidia === 'foto' ? m.tipo === 'foto' : m.tipo !== 'foto');
  });
  if (visiveis.length === 0) {
    raiz.appendChild(el('p', 'vazio', lista.length ? 'Nada nesta seleção.' : 'Nenhuma foto ou vídeo ainda. Use o botão acima para adicionar.'));
    return;
  }

  const grade = el('div', 'grade-midias');
  visiveis.forEach(function (m) {
    const cartao = el('article', 'cartao midia');
    cartao.dataset.id = m.id;
    cartao.appendChild(previa(m, grande, janela));
    const titulo = criarLinha(m.titulo, 'Título', 'Título', function (v) { m.titulo = v; mudou(); });
    titulo.classList.add('grande');
    cartao.append(titulo, criarTexto(m.legenda, 'Legenda: o que aparece aqui?', 'Legenda', function (v) { m.legenda = v; mudou(); }, false));

    const rodape = el('div', 'rodape-cartao');
    if (m.tipo !== 'youtube') {
      const troca = el('input');
      troca.type = 'file';
      troca.accept = 'image/*,video/*';
      troca.hidden = true;
      troca.addEventListener('change', async function () {
        const arquivo = troca.files[0];
        if (!arquivo) return;
        const tipo = tipoDoArquivo(arquivo);
        if (!tipo) { aviso.className = 'mensagem erro'; aviso.textContent = 'Escolha uma foto ou um vídeo.'; return; }
        aviso.className = 'mensagem';
        aviso.textContent = 'Enviando ' + arquivo.name + '...';
        try {
          const r = await enviarArquivo(arquivo);
          apagarArquivo(m.arquivo).catch(function () {});
          m.arquivo = r.arquivo;
          m.tipo = tipo;
          mudou();
          redesenhar();
        } catch (erro) {
          aviso.className = 'mensagem erro';
          aviso.textContent = erro.message;
        }
      });
      const substituir = el('button', 'botao claro pequeno', 'Substituir');
      substituir.type = 'button';
      substituir.addEventListener('click', function () { troca.click(); });
      rodape.append(troca, substituir);
    }
    const apagar = el('button', 'botao claro pequeno', 'Excluir');
    apagar.type = 'button';
    apagar.addEventListener('click', function () {
      if (!confirm('Excluir este item? Isso não pode ser desfeito.')) return;
      lista.splice(lista.indexOf(m), 1);
      if (m.arquivo) apagarArquivo(m.arquivo).catch(function () {});
      mudou();
      redesenhar();
    });
    rodape.appendChild(apagar);
    cartao.appendChild(rodape);
    grade.appendChild(cartao);
  });
  raiz.appendChild(grade);
}

function previa(m, grande, janela) {
  if (m.tipo === 'foto') {
    const botao = el('button', 'previa');
    botao.type = 'button';
    botao.setAttribute('aria-label', 'Ampliar foto');
    const img = el('img');
    img.src = '/uploads/' + m.arquivo;
    img.alt = m.titulo || 'Foto';
    img.loading = 'lazy';
    botao.appendChild(img);
    botao.addEventListener('click', function () { grande.src = img.src; grande.alt = img.alt; janela.showModal(); });
    return botao;
  }
  if (m.tipo === 'video') {
    const v = el('video', 'previa');
    v.src = '/uploads/' + m.arquivo;
    v.controls = true;
    v.preload = 'metadata';
    v.playsInline = true;
    return v;
  }
  const quadro = el('iframe', 'previa');
  quadro.src = 'https://www.youtube-nocookie.com/embed/' + m.embed;
  quadro.title = m.titulo || 'Vídeo do YouTube';
  quadro.loading = 'lazy';
  quadro.allowFullscreen = true;
  return quadro;
}
