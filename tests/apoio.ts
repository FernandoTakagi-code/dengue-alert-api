import { createServer } from "node:http";
import type { RequestListener } from "node:http";
import assert from "node:assert/strict";

export async function iniciarServidor(atender: RequestListener) {
  const servidor = createServer(atender);
  await new Promise<void>((resolver) => servidor.listen(0, "127.0.0.1", resolver));
  const endereco = servidor.address();
  assert(endereco && typeof endereco !== "string");
  return {
    endereco: `http://127.0.0.1:${endereco.port}`,
    encerrar: async () => {
      servidor.closeAllConnections();
      await new Promise<void>((resolver, rejeitar) => servidor.close(
        (erro) => erro ? rejeitar(erro) : resolver(),
      ));
    },
  };
}

export function criarRespostaValida() {
  return {
    codigo_ibge: 3530607,
    municipio: "Mogi das Cruzes",
    emitido_em: "2026-12-22T12:00:00Z",
    semana_emissao: "2026-12-20",
    coletado_em: "2026-12-22T10:00:00Z",
    ultima_semana_entrada: "2026-11-15",
    versao_modelo: "versao-exclusiva-do-teste",
    modo: "referencia",
    atraso_semanas: 4,
    disponibilidade_historica_comprovada: false,
    aviso: "Dados artificiais exclusivos do teste.",
    previsoes: [
      { horizonte_semanas: 2, semana_inicio: "2027-01-03", semana_fim: "2027-01-09", casos_previstos: 12, modelo: "ingenuo" },
      { horizonte_semanas: 3, semana_inicio: "2027-01-10", semana_fim: "2027-01-16", casos_previstos: 12, modelo: "ingenuo" },
      { horizonte_semanas: 4, semana_inicio: "2027-01-17", semana_fim: "2027-01-23", casos_previstos: 12, modelo: "ingenuo" },
    ],
  };
}
