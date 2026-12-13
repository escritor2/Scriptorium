export type StatusLivro = "em_andamento" | "concluido";

export type Livro = {
  id: string;
  titulo: string;
  descricao: string;
  sinopse: string | null;
  genero: string | null;
  capa_url: string | null;
  criado_em: string;
  autor_id: string | null;
  status: StatusLivro;
  tags: string[];
};

// linha da view livros_publicos (livro + autor + estatísticas)
export type LivroPublico = Livro & {
  autor_nome: string | null;
  num_capitulos: number;
  palavras: number;
  ultimo_capitulo_em: string | null;
  total_leituras: number;
  leituras_semana: number;
  media_estrelas: number;
  num_avaliacoes: number;
};

export type PerfilAutor = {
  id: string;
  nome: string;
  bio: string | null;
  criado_em: string;
};

export type Capitulo = {
  id: string;
  livro_id: string;
  numero: number;
  titulo: string;
  conteudo: string;
  status?: "rascunho" | "publicado";
  publicado_em?: string | null;
  palavras?: number;
};
