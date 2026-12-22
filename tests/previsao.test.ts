import assert from "node:assert/strict";
import test from "node:test";
import express from "express";
import { criarRoteadorPrevisao } from "../src/routes/previsao.routes.js";
import { consultarPrevisao } from "../src/services/previsao.service.js";
import { criarRespostaValida, iniciarServidor } from "./apoio.js";

test("rota Node consulta o Python e preserva metadados", async (contexto) => {
  let pedidoRecebido: unknown;
  const origem = express();
  origem.use(express.json());
  origem.post("/predict", (requisicao, resposta) => {
    pedidoRecebido = requisicao.body;
    resposta.json(criarRespostaValida());
  });
  const python = await iniciarServidor(origem);
  contexto.after(python.encerrar);
  const aplicacao = express();
  aplicacao.use("/dengue", criarRoteadorPrevisao((consulta) => consultarPrevisao(
    consulta, { enderecoServico: python.endereco, tempoLimiteMs: 1000 },
  )));
  const node = await iniciarServidor(aplicacao);
  contexto.after(node.encerrar);
  const resposta = await fetch(`${node.endereco}/dengue/mogi-das-cruzes/previsao`);
  assert.equal(resposta.status, 200);
  assert.deepEqual(pedidoRecebido, { codigo_ibge: 3530607, horizontes: [2, 3, 4], modo: "referencia" });
  assert.deepEqual(await resposta.json(), criarRespostaValida());
});

test("consulta inválida não aciona o serviço externo", async (contexto) => {
  let chamadas = 0;
  const aplicacao = express();
  aplicacao.use("/dengue", criarRoteadorPrevisao(async () => {
    chamadas++;
    throw new Error("Não deveria ser chamado");
  }));
  const node = await iniciarServidor(aplicacao);
  contexto.after(node.encerrar);
  for (const consulta of ["horizontes=1", "horizontes=2,2", "modo=outro", "campo=extra", "horizontes=2&horizontes=3"]) {
    const resposta = await fetch(`${node.endereco}/dengue/mogi-das-cruzes/previsao?${consulta}`);
    assert.equal(resposta.status, 400);
  }
  assert.equal(chamadas, 0);
});

for (const cenario of ["fora_do_ar", "json_invalido", "municipio_errado", "casos_negativos", "horizonte_ausente", "modo_errado"]) {
  test(`resposta externa ${cenario} produz 503 e preserva outras rotas`, async (contexto) => {
    const origem = express();
    origem.post("/predict", (_requisicao, resposta) => {
      const dados = criarRespostaValida();
      if (cenario === "fora_do_ar") { resposta.status(503).send("falha interna que não deve vazar"); return; }
      if (cenario === "json_invalido") { resposta.type("json").send("{invalido"); return; }
      if (cenario === "municipio_errado") dados.codigo_ibge = 3550308;
      if (cenario === "casos_negativos") dados.previsoes[0]!.casos_previstos = -1;
      if (cenario === "horizonte_ausente") dados.previsoes.pop();
      if (cenario === "modo_errado") dados.modo = "exploratorio";
      resposta.json(dados);
    });
    const python = await iniciarServidor(origem);
    contexto.after(python.encerrar);
    const aplicacao = express();
    aplicacao.get("/health", (_requisicao, resposta) => { resposta.json({ situacao: "ativo" }); });
    aplicacao.use("/dengue", criarRoteadorPrevisao((consulta) => consultarPrevisao(
      consulta, { enderecoServico: python.endereco, tempoLimiteMs: 1000 },
    )));
    const node = await iniciarServidor(aplicacao);
    contexto.after(node.encerrar);
    const resposta = await fetch(`${node.endereco}/dengue/mogi-das-cruzes/previsao`);
    assert.equal(resposta.status, 503);
    assert.equal(resposta.headers.get("Retry-After"), "60");
    assert.equal((await resposta.json()).codigo, "PREVISAO_INDISPONIVEL");
    assert.equal((await fetch(`${node.endereco}/health`)).status, 200);
  });
}

test("tempo limite cancela conexão que não responde", async (contexto) => {
  const python = await iniciarServidor(() => { /* Simula serviço travado. */ });
  contexto.after(python.encerrar);
  const inicio = performance.now();
  await assert.rejects(consultarPrevisao(
    { horizontes: [2, 3, 4], modo: "referencia" },
    { enderecoServico: python.endereco, tempoLimiteMs: 100 },
  ), { name: "ServicoPrevisaoIndisponivel" });
  assert(performance.now() - inicio < 1500);
});

test("conexão recusada vira indisponibilidade controlada", async () => {
  const encerrado = await iniciarServidor(() => {});
  await encerrado.encerrar();
  await assert.rejects(consultarPrevisao(
    { horizontes: [2, 3, 4], modo: "referencia" },
    { enderecoServico: encerrado.endereco, tempoLimiteMs: 300 },
  ), { name: "ServicoPrevisaoIndisponivel" });
});
