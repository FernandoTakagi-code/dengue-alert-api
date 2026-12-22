import { consultarPrevisao } from "../src/services/previsao.service.js";

try {
  const previsao = await consultarPrevisao({ horizontes: [2, 3, 4], modo: "referencia" });
  console.log("Integração Node → Python funcionando com o artefato real.");
  console.log(JSON.stringify(previsao, null, 2));
} catch (erro) {
  console.error(erro instanceof Error ? erro.message : "Falha ao verificar o Python.");
  process.exitCode = 1;
}
