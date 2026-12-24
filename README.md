# 📖 Scriptorium

Biblioteca mágica e acervo literário de **Gabriel Ferreira**: um espaço para publicar, organizar e ler obras de ficção e fantasia, com visual de biblioteca impossível — pergaminho, tinta e mistério.

## Obras em destaque

- **O Canto das Araras: Os Fios do Destino**
- **O Som da Sombra**
- **A Dança do Relógio**
- **O Legado do Cristal: As Chaves do Tempo**
- **A Porta das Sombras: O Mapa da Alma**
- **A Tessitura dos Sonhos: A Canção Final**

## O que o site tem

- Home, biblioteca e página de cada livro.
- Leitura de capítulos.
- Perfil do autor, login e cadastro.
- Painel do autor para criar e editar livros e capítulos.
- Campos de escrita claros/escuros alternáveis, com preferência salva no navegador.

## Tecnologias

- Next.js 16 e React 19
- TypeScript
- Tailwind CSS 4
- Supabase

## Como rodar localmente

O aplicativo fica na pasta `scriptorium/`:

```bash
git clone https://github.com/escritor2/Scriptorium.git
cd Scriptorium/scriptorium
npm install
npm run dev
```

É necessário configurar as variáveis do Supabase em `.env.local` dentro de `scriptorium/` (esse arquivo não vai para o Git). Sem ele, as telas que dependem do banco não carregam os dados reais.

Scripts disponíveis: `npm run dev`, `npm run build`, `npm run start` e `npm run lint`.

## Estrutura

```text
scriptorium/
  app/          rotas e páginas (home, livros, leitura, autor)
  components/   componentes de interface
  lib/          integrações e utilidades (Supabase)
```
