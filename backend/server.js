// Servidor do portfólio. Usa só módulos que já vêm com o Node, então não precisa de npm install.
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORTA = process.env.PORT || 3000;
const SENHA = process.env.SENHA_EDICAO;                       // opcional
const PASTA_SITE = path.join(__dirname, '..', 'frontend');
const PASTA_DADOS = process.env.PASTA_DADOS || path.join(__dirname, 'dados');
const PASTA_UPLOADS = process.env.PASTA_UPLOADS || path.join(__dirname, 'uploads');
const ARQUIVO_DADOS = path.join(PASTA_DADOS, 'portfolio.json');

const LIMITE_DADOS = 5 * 1024 * 1024;        // 5 MB de texto
const LIMITE_ARQUIVO = 300 * 1024 * 1024;    // 300 MB por foto/vídeo/pdf

const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.gif': 'image/gif', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime',
  '.pdf': 'application/pdf'
};
const EXTENSOES_ENVIO = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.mp4', '.webm', '.mov', '.pdf'];

fs.mkdirSync(PASTA_DADOS, { recursive: true });
fs.mkdirSync(PASTA_UPLOADS, { recursive: true });

function erroHttp(status, mensagem) {
  const erro = new Error(mensagem);
  erro.status = status;
  return erro;
}

function responderJson(res, status, objeto) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(objeto));
}

function exigirSenha(req) {
  if (SENHA && req.headers['x-senha'] !== SENHA) throw erroHttp(401, 'Senha de edição incorreta.');
}

function lerCorpo(req, limite) {
  return new Promise(function (resolve, reject) {
    const pedacos = [];
    let total = 0;
    req.on('data', function (pedaco) {
      total += pedaco.length;
      if (total > limite) { reject(erroHttp(413, 'Conteúdo grande demais.')); req.destroy(); return; }
      pedacos.push(pedaco);
    });
    req.on('end', function () { resolve(Buffer.concat(pedacos)); });
    req.on('error', reject);
  });
}

function nomeSeguro(nome) {
  return path.basename(String(nome || '')).replace(/[^\w.\-]/g, '_');
}

/* ---------- rotas da API ---------- */
async function api(req, res, url) {
  const rota = url.pathname;

  if (rota === '/api/dados' && req.method === 'GET') {
    if (!fs.existsSync(ARQUIVO_DADOS)) return responderJson(res, 200, {});
    return responderJson(res, 200, JSON.parse(fs.readFileSync(ARQUIVO_DADOS, 'utf-8')));
  }

  if (rota === '/api/dados' && req.method === 'PUT') {
    exigirSenha(req);
    const corpo = await lerCorpo(req, LIMITE_DADOS);
    let dados;
    try { dados = JSON.parse(corpo.toString('utf-8')); } catch (e) { throw erroHttp(400, 'JSON inválido.'); }
    if (!dados || typeof dados !== 'object' || Array.isArray(dados)) throw erroHttp(400, 'Formato inválido.');
    // grava num arquivo temporário e troca, para nunca deixar o arquivo pela metade
    const temporario = ARQUIVO_DADOS + '.tmp';
    fs.writeFileSync(temporario, JSON.stringify(dados, null, 2), 'utf-8');
    fs.renameSync(temporario, ARQUIVO_DADOS);
    return responderJson(res, 200, { ok: true });
  }

  if (rota === '/api/arquivos' && req.method === 'POST') {
    exigirSenha(req);
    const original = nomeSeguro(url.searchParams.get('nome') || 'arquivo');
    const extensao = path.extname(original).toLowerCase();
    if (!EXTENSOES_ENVIO.includes(extensao)) throw erroHttp(400, 'Formato não aceito: ' + (extensao || 'sem extensão'));
    const base = path.basename(original, extensao).slice(0, 40);
    const nome = Date.now() + '-' + base + extensao;
    const destino = path.join(PASTA_UPLOADS, nome);

    await new Promise(function (resolve, reject) {
      const saida = fs.createWriteStream(destino);
      let total = 0;
      req.on('data', function (pedaco) {
        total += pedaco.length;
        if (total > LIMITE_ARQUIVO) { req.destroy(); saida.destroy(); reject(erroHttp(413, 'Arquivo grande demais (máximo 300 MB).')); }
      });
      req.pipe(saida);
      saida.on('finish', resolve);
      saida.on('error', reject);
      req.on('error', reject);
    }).catch(function (erro) { fs.rmSync(destino, { force: true }); throw erro; });

    if (fs.statSync(destino).size === 0) { fs.rmSync(destino, { force: true }); throw erroHttp(400, 'Arquivo vazio.'); }
    return responderJson(res, 201, { arquivo: nome });
  }

  if (rota.startsWith('/api/arquivos/') && req.method === 'DELETE') {
    exigirSenha(req);
    const nome = nomeSeguro(decodeURIComponent(rota.slice('/api/arquivos/'.length)));
    fs.rmSync(path.join(PASTA_UPLOADS, nome), { force: true });
    return responderJson(res, 200, { ok: true });
  }

  throw erroHttp(404, 'Rota não encontrada.');
}

/* ---------- arquivos do site e uploads (com suporte a vídeo "pulando" trechos) ---------- */
function enviarArquivo(req, res, caminho, tamanho, fixo) {
  const tipo = TIPOS[path.extname(caminho).toLowerCase()] || 'application/octet-stream';
  const cache = fixo ? 'public, max-age=31536000, immutable' : 'no-cache';
  const faixa = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');

  if (faixa && (faixa[1] || faixa[2])) {
    const inicio = faixa[1] ? Number(faixa[1]) : tamanho - Number(faixa[2]);
    const fim = faixa[1] && faixa[2] ? Math.min(Number(faixa[2]), tamanho - 1) : tamanho - 1;
    if (inicio > fim || inicio >= tamanho || inicio < 0) {
      res.writeHead(416, { 'Content-Range': 'bytes */' + tamanho });
      return res.end();
    }
    res.writeHead(206, {
      'Content-Type': tipo, 'Accept-Ranges': 'bytes', 'Cache-Control': cache,
      'Content-Range': 'bytes ' + inicio + '-' + fim + '/' + tamanho, 'Content-Length': fim - inicio + 1
    });
    return fs.createReadStream(caminho, { start: inicio, end: fim }).pipe(res);
  }
  res.writeHead(200, { 'Content-Type': tipo, 'Content-Length': tamanho, 'Accept-Ranges': 'bytes', 'Cache-Control': cache });
  fs.createReadStream(caminho).pipe(res);
}

function servir(req, res, url) {
  const rota = decodeURIComponent(url.pathname);
  const deUpload = rota.startsWith('/uploads/');
  const base = deUpload ? PASTA_UPLOADS : PASTA_SITE;
  const relativo = deUpload ? rota.slice('/uploads/'.length) : (rota === '/' ? 'index.html' : rota);
  const caminho = path.join(base, relativo);

  // impede que alguém peça arquivos fora das pastas do site (ex.: ../../)
  if (!caminho.startsWith(base + path.sep)) throw erroHttp(403, 'Acesso negado.');
  if (!fs.existsSync(caminho) || !fs.statSync(caminho).isFile()) throw erroHttp(404, 'Página não encontrada.');
  enviarArquivo(req, res, caminho, fs.statSync(caminho).size, deUpload);
}

const servidor = http.createServer(async function (req, res) {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname.startsWith('/api/')) await api(req, res, url);
    else servir(req, res, url);
  } catch (erro) {
    if (!erro.status) console.error(erro);
    if (res.headersSent) return res.end();
    responderJson(res, erro.status || 500, { erro: erro.status ? erro.message : 'Erro interno no servidor.' });
  }
});

servidor.listen(PORTA, function () {
  console.log('Portfólio rodando em http://localhost:' + PORTA);
  if (!SENHA) console.log('Aviso: sem senha de edição. Quem abrir o endereço pode editar.');
});
