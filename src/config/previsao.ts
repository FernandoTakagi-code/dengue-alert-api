import "dotenv/config";

export interface ConfiguracaoPrevisao {
  enderecoServico: string;
  tempoLimiteMs: number;
}

export function lerConfiguracaoPrevisao(): ConfiguracaoPrevisao {
  const endereco = new URL(process.env.PREVISAO_SERVICO_URL ?? "http://127.0.0.1:8000");
  if (!["http:", "https:"].includes(endereco.protocol) || endereco.username || endereco.password) {
    throw new Error("PREVISAO_SERVICO_URL deve ser HTTP(S), sem credenciais na URL.");
  }
  if (endereco.pathname !== "/" || endereco.search || endereco.hash) {
    throw new Error("PREVISAO_SERVICO_URL deve conter somente a origem do serviço.");
  }
  const tempoLimiteMs = Number(process.env.PREVISAO_TEMPO_LIMITE_MS ?? 3000);
  if (!Number.isInteger(tempoLimiteMs) || tempoLimiteMs < 100 || tempoLimiteMs > 10000) {
    throw new Error("PREVISAO_TEMPO_LIMITE_MS deve ser inteiro entre 100 e 10000.");
  }
  return { enderecoServico: endereco.origin, tempoLimiteMs };
}
