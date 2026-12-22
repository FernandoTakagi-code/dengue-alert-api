import { lerConfiguracaoPrevisao } from "../config/previsao.js";
import type { ConfiguracaoPrevisao } from "../config/previsao.js";
import { respostaPrevisaoSchema } from "../types/previsao.schema.js";
import type { ConsultaPrevisao, RespostaPrevisao } from "../types/previsao.schema.js";

export class ServicoPrevisaoIndisponivel extends Error {
  constructor() {
    super("Previsão temporariamente indisponível. Tente novamente mais tarde.");
    this.name = "ServicoPrevisaoIndisponivel";
  }
}

export async function consultarPrevisao(
  consulta: ConsultaPrevisao,
  configuracao: ConfiguracaoPrevisao = lerConfiguracaoPrevisao(),
): Promise<RespostaPrevisao> {
  const controlador = new AbortController();
  const temporizador = setTimeout(() => controlador.abort(), configuracao.tempoLimiteMs);
  temporizador.unref();
  try {
    const resposta = await fetch(`${configuracao.enderecoServico}/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ codigo_ibge: 3530607, ...consulta }),
      signal: controlador.signal,
      redirect: "error",
    });
    if (!resposta.ok) throw new ServicoPrevisaoIndisponivel();
    const dados = respostaPrevisaoSchema.parse(await resposta.json());
    const recebidos = dados.previsoes.map((previsao) => previsao.horizonte_semanas);
    if (dados.modo !== consulta.modo || recebidos.length !== consulta.horizontes.length
      || new Set(recebidos).size !== recebidos.length
      || consulta.horizontes.some((horizonte) => !recebidos.includes(horizonte))
      || dados.previsoes.some((previsao) => previsao.semana_inicio <= dados.semana_emissao
        || previsao.semana_fim < previsao.semana_inicio)) {
      throw new ServicoPrevisaoIndisponivel();
    }
    return dados;
  } catch {
    // Não propaga URL interna, detalhes de conexão ou corpo da resposta externa.
    throw new ServicoPrevisaoIndisponivel();
  } finally {
    clearTimeout(temporizador);
  }
}
