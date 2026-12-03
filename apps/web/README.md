# Interface web

Aplicação Next.js com React e Tailwind CSS. A interface conversa com a API por HTTP/JSON e nunca acessa o PostgreSQL diretamente.

## Estrutura

- `src/app`: rotas, páginas e layout do App Router.
- `src/components`: componentes visuais reutilizados em diferentes funcionalidades.
- `src/features/<domínio>`: interface e chamadas de API específicas de cada funcionalidade.
- `src/lib`: utilitários e configuração compartilhados pela interface.
- `jest.config.ts`: configuração dos testes de componentes com Testing Library.

## Executar

Na raiz do repositório, copie `.env.example` para `.env`, inicie os serviços locais com `docker compose up -d` e execute `npm install` e `npm run dev`. A interface abre em `http://localhost:3000`.
