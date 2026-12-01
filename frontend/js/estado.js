// Guarda os dados do portfólio e cuida do salvamento automático.
import { salvarDados } from './api.js';

// As áreas do conhecimento ficam aqui. Para incluir Informática no futuro,
// é só acrescentar uma linha: { id: 'informatica', nome: 'Informática' }
export const AREAS = [
  { id: 'matematica', nome: 'Matemática' },
  { id: 'humanas', nome: 'Ciências Humanas' },
  { id: 'natureza', nome: 'Ciências da Natureza' },
  { id: 'linguagem', nome: 'Linguagens' },
  { id: 'testeFront', nome: 'Teste de Front-End' },
  { id: 'testeBack', nome: 'Teste de Back-End' },
  { id: 'intAPI', nome: 'Interação com APIs' },
  { id: 'projetoFront', nome: 'Projeto de Front-End' },
  { id: 'projetoBack', nome: 'Projeto de Back-End' },
  { id: 'desAPI', nome: 'Desenvolvimento de APIs' },
  { id: 'banco', nome: 'Banco de Dados' },
  { id: 'codBack', nome: 'Codificação para Back-End' }

];

export const estado = { dados: null, pendente: false, salvando: false, timer: null };

export function novoId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// garante que todas as listas existem, mesmo num portfólio novo
export function completar(dados) {
  if (!dados.perfil) dados.perfil = { nome: '', apresentacao: '' };
  if (!dados.disciplinas) dados.disciplinas = {};
  AREAS.forEach(function (area) {
    if (!dados.disciplinas[area.id]) dados.disciplinas[area.id] = [];
  });
  ['midias', 'codigos', 'relatorios', 'aprendizagens', 'competencias', 'autoavaliacao'].forEach(function (nome) {
    if (!dados[nome]) dados[nome] = [];
  });
  return dados;
}

function mostrar(texto, erro) {
  const aviso = document.getElementById('status');
  aviso.textContent = texto;
  aviso.classList.toggle('erro', Boolean(erro));
}

// chamada sempre que o usuário muda alguma coisa
export function mudou() {
  estado.pendente = true;
  mostrar('Salvando...');
  clearTimeout(estado.timer);
  estado.timer = setTimeout(salvar, 600);   // espera uma pausa na digitação
}

async function salvar() {
  if (estado.salvando) return;
  estado.salvando = true;
  while (estado.pendente) {
    estado.pendente = false;
    try {
      await salvarDados(estado.dados);
    } catch (erro) {
      estado.pendente = true;
      estado.salvando = false;
      mostrar('Não foi possível salvar. Tentando de novo...', true);
      setTimeout(salvar, 3000);
      return;
    }
  }
  estado.salvando = false;
  mostrar('Salvo ✓');
}

export function salvarAoSair() {
  if (!estado.pendente) return;
  clearTimeout(estado.timer);
  salvarDados(estado.dados, true).catch(function () {});
}
