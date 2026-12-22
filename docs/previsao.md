# Integração com o serviço de previsão

O Python está em [dengue-forecast](https://github.com/FernandoTakagi-code/dengue-forecast).
O Node continua com seu banco e alertas. A nova rota apenas consulta o serviço
por HTTP; não aplica migração nem envia e-mail com previsões experimentais.

## Configurar

No ambiente local ou da hospedagem, além das variáveis existentes:

```dotenv
PREVISAO_SERVICO_URL=http://127.0.0.1:8000
PREVISAO_TEMPO_LIMITE_MS=3000
```

A URL deve ser a origem HTTP(S), sem caminho nem credenciais. O tempo limite
deve estar entre 100 e 10000 milissegundos. O padrão é 3000 (três segundos).
Se os serviços estiverem em contêineres diferentes, `localhost` não é o Python:
use o nome do serviço na rede privada, por exemplo `http://previsao:8000`.
Em hospedagens distintas, configure HTTPS e mantenha os segredos no provedor.

## Consultar

```text
GET /dengue/mogi-das-cruzes/previsao?horizontes=2,3,4&modo=referencia
```

Os parâmetros são opcionais. Os horizontes permitidos são 2, 3 e 4, sem repetir.
`referencia` repete a última contagem elegível; `exploratorio` usa o modelo
selecionado na validação, sem alegar superioridade confirmada. O Node preserva
os metadados da resposta, incluindo coleta, semana de emissão e limitações.

- 200: previsão válida do município e dos horizontes solicitados.
- 400: consulta inválida, sem chamar o Python.
- 503: Python indisponível, lento ou com resposta inválida; `Retry-After: 60`.

O serviço não inventa números quando o Python falha. Não há repetição automática
da chamada, para evitar ampliar o atraso. As outras rotas não dependem dessa
chamada. O conteúdo de erros externos e a URL interna não são expostos.

## Arquivos

- `config/previsao.ts`: valida URL e tempo limite.
- `types/previsao.schema.ts`: valida consulta e resposta externa com Zod.
- `services/previsao.service.ts`: chama `/predict`, cancela atrasos e valida contrato.
- `routes/previsao.routes.ts`: transforma sucesso ou falha em resposta HTTP.
- `tests/previsao.test.ts`: sucesso, validação, timeout, conexão recusada e resposta inválida.

## Testar sem banco ou chaves

```powershell
npm ci
npm test
```

Os testes iniciam servidores locais temporários. Não acessam InfoDengue,
PostgreSQL nem e-mail. Para verificar todos os tipos da aplicação, primeiro
gere o cliente Prisma com a configuração normal do projeto e execute:

```powershell
npx prisma generate
npm run typecheck
```

Com o FastAPI iniciado e o artefato real disponível, teste a chamada entre os
dois serviços sem depender de banco nem e-mail:

```powershell
npm run verificar:previsao
```

Esse comando usa o mesmo cliente da aplicação e imprime as previsões reais,
incluindo datas e limitações. Não inicia o agendador de alertas.

Para testar a aplicação completa, configure as variáveis já exigidas no projeto,
inicie o Python após coletar e treinar e execute `npm run dev`. Consulte a nova
rota, pare apenas o Python e repita: deve retornar 503 dentro do tempo limite.

Esta integração fica em `feat/integracao-previsao-dengue`. Não mesclar na `main`
sem aprovação do autor.
