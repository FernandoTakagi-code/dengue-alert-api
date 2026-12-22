import { Router } from "express";
import { consultarPrevisao } from "../services/previsao.service.js";
import { consultaPrevisaoSchema } from "../types/previsao.schema.js";

export function criarRoteadorPrevisao(consultar: typeof consultarPrevisao = consultarPrevisao) {
  const roteador = Router();
  roteador.get("/mogi-das-cruzes/previsao", async (requisicao, resposta) => {
    const validacao = consultaPrevisaoSchema.safeParse(requisicao.query);
    if (!validacao.success) {
      resposta.status(400).json({
        erro: "Parâmetros inválidos. Use horizontes=2,3,4 e modo=referencia ou exploratorio.",
      });
      return;
    }
    try {
      resposta.json(await consultar(validacao.data));
    } catch {
      resposta.setHeader("Retry-After", "60");
      resposta.status(503).json({
        codigo: "PREVISAO_INDISPONIVEL",
        erro: "Previsão temporariamente indisponível. Histórico e demais serviços continuam disponíveis.",
      });
    }
  });
  return roteador;
}
