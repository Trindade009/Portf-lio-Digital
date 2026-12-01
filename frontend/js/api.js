let senha = sessionStorage.getItem('senha') || '';

async function chamar(url, opcoes) {
  opcoes.headers = Object.assign({}, opcoes.headers);
  if (senha) opcoes.headers['x-senha'] = senha;
  let resposta = await fetch(url, opcoes);

  if (resposta.status === 401) {
    const digitada = prompt('Digite a senha de edição:');
    if (!digitada) throw new Error('É preciso a senha para salvar.');
    senha = digitada;
    sessionStorage.setItem('senha', senha);
    opcoes.headers['x-senha'] = senha;
    resposta = await fetch(url, opcoes);
  }

  const corpo = await resposta.json().catch(function () { return {}; });
  if (!resposta.ok) {
    if (resposta.status === 401) { senha = ''; sessionStorage.removeItem('senha'); }
    throw new Error(corpo.erro || 'Algo deu errado.');
  }
  return corpo;
}

export function carregarDados() {
  return chamar('/api/dados', {});
}

export function salvarDados(dados, aoSair) {
  const texto = JSON.stringify(dados);
  return chamar('/api/dados', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: texto,
    keepalive: Boolean(aoSair) && texto.length < 60000   // deixa o envio terminar mesmo fechando a aba
  });
}

export function enviarArquivo(arquivo) {
  return chamar('/api/arquivos?nome=' + encodeURIComponent(arquivo.name), {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream' },
    body: arquivo
  });
}

export function apagarArquivo(nome) {
  return chamar('/api/arquivos/' + encodeURIComponent(nome), { method: 'DELETE' });
}
