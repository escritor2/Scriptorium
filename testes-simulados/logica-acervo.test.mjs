// Testes simulados da lógica pura da API do Acervo (dados falsos, sem segredos).
// Rodar: node --test testes-simulados/logica-acervo.test.mjs
// (Node >= 22.6 importa o .ts direto; nenhum acesso a banco/rede.)
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  capituloLiberado,
  chaveValida,
  hashCodigo,
  hashValido,
  livroVisivelNoAcervo,
  mapearCapituloCompleto,
  mapearLivro,
  normalizarCodigo,
  paragrafosDe,
  parseDesde,
} from "../scriptorium/lib/acervo.ts";

const AGORA = new Date("2026-12-28T12:00:00.000Z");
const cap = (extra) => ({
  id: "11111111-1111-1111-1111-111111111111",
  numero: 1,
  titulo: "Capítulo falso",
  conteudo: "Primeiro parágrafo.\n\nSegundo parágrafo.\n— Fala.",
  status: "publicado",
  publicado_em: "2026-12-27T12:00:00.000Z",
  ...extra,
});

test("publicado e liberado sai; rascunho e agendado não saem", () => {
  assert.equal(capituloLiberado(cap({}), AGORA), true);
  assert.equal(capituloLiberado(cap({ status: "rascunho" }), AGORA), false);
  assert.equal(
    capituloLiberado(cap({ publicado_em: "2026-12-29T12:00:00.000Z" }), AGORA),
    false
  );
  assert.equal(capituloLiberado(cap({ publicado_em: null }), AGORA), false);
});

test("parágrafos na mesma quebra da tela de leitura", () => {
  assert.deepEqual(paragrafosDe(cap({}).conteudo), [
    "Primeiro parágrafo.",
    "Segundo parágrafo.",
    "— Fala.",
  ]);
  const completo = mapearCapituloCompleto(cap({}));
  assert.equal(completo.paragrafos.length, 3);
  assert.equal(completo.status, "publicado");
});

test("livro só com rascunho não entra no catálogo; mapeamento sem dado privado", () => {
  const livro = {
    id: "22222222-2222-2222-2222-222222222222",
    titulo: "Livro falso",
    descricao: "Descrição curta",
    sinopse: null,
    genero: "Fantasia",
    capa_url: "https://exemplo.invalid/capa.jpg",
    criado_em: "2026-12-01T00:00:00.000Z",
    autor_id: "33333333-3333-3333-3333-333333333333",
    autor_nome: "Autora Falsa",
    status: "em_andamento",
    tags: ["fantasia"],
    num_capitulos: 2,
    ultimo_capitulo_em: "2026-12-27T12:00:00.000Z",
  };
  assert.equal(livroVisivelNoAcervo(livro), true);
  assert.equal(livroVisivelNoAcervo({ ...livro, num_capitulos: 0 }), false);
  const m = mapearLivro(livro);
  assert.equal(m.autor.nome, "Autora Falsa");
  assert.equal(m.capa, livro.capa_url);
  assert.equal(m.capitulos_count, 2);
  assert.equal(m.sinopse, "Descrição curta"); // cai para a descrição
  assert.equal(m.atualizado_em, livro.ultimo_capitulo_em);
  assert.equal("email" in m, false);
});

test("chave de integração: só a certa passa, sem env fecha", () => {
  const req = (chave) =>
    new Request("http://localhost/api/acervo/livros", {
      headers: chave ? { "x-acervo-key": chave } : {},
    });
  delete process.env.ACERVO_API_KEY;
  assert.equal(chaveValida(req("qualquer")), false);
  process.env.ACERVO_API_KEY = "chave-falsa-de-teste";
  assert.equal(chaveValida(req("chave-falsa-de-teste")), true);
  assert.equal(chaveValida(req("chave-errada-de-teste")), false);
  assert.equal(chaveValida(req(null)), false);
  delete process.env.ACERVO_API_KEY;
});

test("código de vínculo: normaliza e o hash bate com o do Acervo (sha256)", () => {
  assert.equal(normalizarCodigo(" ab12-cd34 "), "AB12-CD34");
  assert.equal(normalizarCodigo("ab12cd34"), "AB12-CD34");
  assert.equal(normalizarCodigo("curto"), null);
  assert.equal(normalizarCodigo(123), null);
  const esperado = createHash("sha256").update("AB12-CD34").digest("hex");
  assert.equal(hashCodigo("AB12-CD34"), esperado);
  assert.equal(hashValido(esperado), true);
  assert.equal(hashValido("AB12-CD34"), false);
});

test("desde das novidades: ISO válido, vazio = tudo, lixo = inválido", () => {
  assert.equal(parseDesde(null), null);
  assert.equal(parseDesde("2026-12-28T00:00:00Z"), "2026-12-28T00:00:00.000Z");
  assert.equal(parseDesde("ontem"), "invalido");
});
