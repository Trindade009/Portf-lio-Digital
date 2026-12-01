# Portfólio do Itinerário Integrado

## Como rodar
1. Instale o Node.js (versão LTS) em nodejs.org.
2. Abra um terminal na pasta `backend` e rode:
   ```
   node server.js
   ```
   (não precisa de `npm install`: o servidor usa só o que já vem com o Node)
3. Abra http://localhost:3000 no navegador.

## Como usar
Não existe modo de edição: clique em qualquer texto e escreva. Tudo é salvo sozinho
(o aviso "Salvo ✓" aparece no topo). Os botões "+ Adicionar" criam novos registros;
"Excluir" apaga um registro.

- **Disciplinas**: quatro áreas (Matemática, Ciências Humanas, Ciências da Natureza e Linguagens), cada uma com os seus registros.
- **Fotos e Vídeos**: envie arquivos do computador/celular ou cole um link do YouTube.
- Também há Códigos, Relatórios (com PDF), Aprendizagens, Competências e Autoavaliação.

## Onde ficam os dados
- Textos: `backend/dados/portfolio.json`
- Fotos, vídeos e PDFs: `backend/uploads/`
Faça cópia dessas duas coisas para guardar um backup.

## Adicionar Informática depois
Em `frontend/js/estado.js`, na lista `AREAS`, acrescente uma linha:
`{ id: 'informatica', nome: 'Informática' }`

## Senha (se for publicar na internet)
Sem senha, qualquer pessoa que abrir o endereço pode editar.
```
SENHA_EDICAO=suasenha node server.js          (Mac/Linux)
set SENHA_EDICAO=suasenha && node server.js   (Windows, cmd)
```

## Estrutura
- `frontend/js/app.js`: escolhe a página e desenha.
- `frontend/js/paginas.js`: o conteúdo de cada página.
- `frontend/js/estado.js`: dados e salvamento automático.
- `frontend/js/api.js`: conversa com o servidor.
- `backend/server.js`: servidor.
