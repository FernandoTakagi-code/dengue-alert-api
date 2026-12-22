# 🦟 Dengue Alert API

> Integração experimental de previsão em branch separada:
> [configuração, contrato e testes](docs/previsao.md).

API REST de monitoramento epidemiológico de dengue para Mogi das Cruzes — SP. O sistema coleta dados oficiais do [InfoDengue](https://info.dengue.mat.br/), analisa tendências de risco com base em múltiplos indicadores epidemiológicos e dispara alertas automáticos por e-mail quando a situação se torna crítica.


---

## 📋 Índice

- [Sobre o Projeto](#sobre-o-projeto)
- [Funcionalidades](#funcionalidades)
- [Tecnologias](#tecnologias)
- [Arquitetura](#arquitetura)
- [Pré-requisitos](#pré-requisitos)
- [Instalação e Configuração](#instalação-e-configuração)
- [Endpoints](#endpoints)
- [Lógica de Alerta](#lógica-de-alerta)
- [Em Desenvolvimento](#em-desenvolvimento)
- [Autor](#autor)

---

## sobre-o-projeto

A dengue é um problema de saúde pública grave no Brasil, especialmente em cidades como Mogi das Cruzes. Informações epidemiológicas relevantes existem em fontes oficiais, mas estão dispersas e não chegam de forma ativa à população ou gestores de saúde.

Este sistema resolve esse problema ao:

- Coletar automaticamente dados oficiais do InfoDengue (Fiocruz/PROCC)
- Analisar tendências usando múltiplos indicadores epidemiológicos
- Disparar alertas automáticos por e-mail quando a situação é crítica
- Manter um histórico consultável dos dados por período, nível e número de casos

---

## Funcionalidades

- ✅ **Coleta automática de dados** — integração com a API pública do InfoDengue (Mosqlimate), autenticada via chave de API
- ✅ **Persistência histórica** — dados salvos no PostgreSQL com upsert (atualização automática quando o InfoDengue corrige dados retroativamente)
- ✅ **Análise de tendência** — sistema analisa 3 indicadores simultaneamente: nível de alerta, crescimento de casos e número reprodutivo (Rt)
- ✅ **Alertas por e-mail** — disparo automático com HTML formatado quando situação é crítica ou de atenção
- ✅ **Cron job diário** — verificação automática todo dia às 8h (horário de Brasília), sem intervenção manual
- ✅ **Histórico com filtros** — consulta de registros históricos filtrando por período, nível de alerta e número mínimo de casos
- ✅ **Validação robusta** — todos os endpoints validados com Zod, com mensagens de erro claras e estruturadas

---

## Tecnologias

| Tecnologia | Versão | Uso |
|---|---|---|
| Node.js | 20+ | Runtime |
| TypeScript | 6.x | Tipagem estática |
| Express | 5.x | Framework HTTP |
| Prisma | 7.x | ORM e migrations |
| PostgreSQL | 17 | Banco de dados |
| Zod | 3.x | Validação de schemas |
| Nodemailer | 6.x | Envio de e-mails |
| node-cron | 3.x | Agendamento de tarefas |
| Axios | 1.x | Cliente HTTP |
| tsx | - | Execução de TypeScript |

---

## Arquitetura

```
src/
├── config/
│   ├── env.ts              # Centraliza e valida variáveis de ambiente
│   └── prisma.ts           # Instância singleton do PrismaClient
├── services/
│   ├── infodengue.service.ts      # Integração com API do InfoDengue
│   ├── dengue-storage.service.ts  # Persistência no banco (upsert)
│   ├── alert.service.ts           # Lógica de análise de tendência
│   ├── email.service.ts           # Envio de alertas por e-mail
│   └── cron.service.ts            # Agendamento automático diário
├── routes/
│   └── dengue.routes.ts    # Endpoints da API
├── types/
│   ├── infodengue.ts              # Tipos da API do InfoDengue
│   ├── dengue-query.schema.ts     # Schema Zod para busca de dados
│   └── historico-query.schema.ts  # Schema Zod para histórico
└── server.ts               # Ponto de entrada
```

A arquitetura segue o princípio de **separação de responsabilidades**:
- `services/` contém toda a lógica de negócio, sem conhecimento do HTTP
- `routes/` traduz requisições HTTP em chamadas de serviço
- `types/` centraliza interfaces e schemas de validação
- `config/` centraliza configurações reutilizáveis

---

## Pré-requisitos

- Node.js 20+
- PostgreSQL 17+
- Conta no [Mosqlimate](https://mosqlimate.org) (gratuita) para gerar a chave de API
- Conta Gmail com [App Password](https://myaccount.google.com/apppasswords) configurada

---

## Instalação e Configuração

### 1. Clone o repositório

```bash
git clone https://github.com/FernandoTakagi-code/dengue-alert-api.git
cd dengue-alert-api
```

### 2. Instale as dependências

```bash
npm install
```

### 3. Configure as variáveis de ambiente

Crie um arquivo `.env` na raiz do projeto:

```env
# Servidor
PORT=3000

# Banco de dados
DATABASE_URL="postgresql://postgres:SUA_SENHA@localhost:5432/dengue_alert_db"

# API do InfoDengue (obtenha em mosqlimate.org/profile/auth)
MOSQLIMATE_API_KEY=sua_chave_aqui

# E-mail (use App Password do Gmail, não sua senha normal)
EMAIL_USER=seuemail@gmail.com
EMAIL_APP_PASSWORD=sua_app_password_de_16_caracteres
EMAIL_DESTINATARIO=destinatario@gmail.com
```

### 4. Crie o banco de dados

```bash
# No PostgreSQL, crie o banco:
CREATE DATABASE dengue_alert_db;
```

### 5. Execute as migrations

```bash
npx prisma migrate deploy
```

### 6. Inicie o servidor

```bash
npm run dev
```

O servidor estará disponível em `http://localhost:3000`.

---

## Endpoints

### Health Check

```
GET /health
```

Verifica se a API está no ar.

```json
{
  "status": "ok",
  "message": "API de alertas de dengue funcionando"
}
```

---

### Buscar e salvar dados do InfoDengue

```
GET /dengue/mogi-das-cruzes?start=YYYY-MM-DD&end=YYYY-MM-DD
```

Busca dados epidemiológicos da API do InfoDengue para o período informado e persiste no banco.

**Parâmetros obrigatórios:**

| Parâmetro | Tipo | Descrição |
|---|---|---|
| `start` | string | Data de início (YYYY-MM-DD) |
| `end` | string | Data de fim (YYYY-MM-DD) |

**Restrições:**
- `start` deve ser anterior ou igual a `end`
- Intervalo máximo de 1 ano
- `start` não pode ser anterior a 2010-01-01
- `end` não pode ser data futura

**Exemplo de resposta:**
```json
{
  "municipio": "Mogi das Cruzes",
  "periodo": { "start": "2024-01-01", "end": "2024-03-01" },
  "totalRegistros": 8,
  "salvosNoBanco": 8,
  "dados": [...]
}
```

---

### Analisar tendência e disparar alerta

```
GET /dengue/mogi-das-cruzes/analise
```

Analisa os dados mais recentes do banco, classifica o nível de risco e envia e-mail de alerta se necessário.

**Exemplo de resposta (situação crítica):**
```json
{
  "deveAlertar": true,
  "nivel": "critico",
  "mensagem": "⚠️ ALERTA CRÍTICO: Dengue em expansão em Mogi das Cruzes...",
  "dados": {
    "semanaAtual": 202409,
    "casosAtual": 1396,
    "casosAnterior": 1259,
    "variacao": 11,
    "rt": 1.53,
    "nivelAlerta": 4
  },
  "emailEnviado": true
}
```

---

### Consultar histórico

```
GET /dengue/mogi-das-cruzes/historico
```

Retorna o histórico de registros salvos no banco, com filtros opcionais.

**Parâmetros opcionais:**

| Parâmetro | Tipo | Descrição |
|---|---|---|
| `start` | string | Data de início (YYYY-MM-DD) |
| `end` | string | Data de fim (YYYY-MM-DD) |
| `nivel` | number | Nível de alerta (1, 2, 3 ou 4) |
| `casosMin` | number | Número mínimo de casos |

**Exemplos:**
```bash
# Todos os registros
GET /dengue/mogi-das-cruzes/historico

# Apenas nível crítico (4)
GET /dengue/mogi-das-cruzes/historico?nivel=4

# Mais de 500 casos em 2024
GET /dengue/mogi-das-cruzes/historico?casosMin=500&start=2024-01-01&end=2024-12-31
```

---

### Disparar verificação manual (admin)

```
GET /admin/executar-verificacao
```

Dispara manualmente o mesmo processo que o cron job executa automaticamente às 8h. Útil para testes e demonstrações.

---

## Lógica de Alerta

O sistema analisa **3 indicadores epidemiológicos simultaneamente** para classificar o risco:

| Indicador | Descrição | Threshold |
|---|---|---|
| `nivel_alerta` | Nível oficial do InfoDengue | >= 3 (laranja ou vermelho) |
| Crescimento de casos | Comparação semana atual vs anterior | casos atual > casos anterior |
| `Rt` | Número reprodutivo básico | > 1 (cada infectado infecta mais de 1 pessoa) |

**Classificação:**

| Condição | Nível | Ação |
|---|---|---|
| Nível >= 3 + crescendo + Rt > 1 | 🔴 Crítico | E-mail de alerta crítico |
| Nível >= 3 + crescendo | 🟡 Atenção | E-mail de atenção |
| Demais casos | 🟢 Normal | Nenhuma ação |

**Nota:** Os dados do InfoDengue têm um lag de aproximadamente 1-2 semanas em relação à data atual, o que é uma característica da vigilância epidemiológica brasileira, não uma limitação do sistema.

---

## Em Desenvolvimento

- 🚧 **Cadastro de destinatários** — endpoints para cadastrar/remover múltiplos destinatários de alerta no banco de dados, substituindo o e-mail fixo do `.env`
- 🚧 **Documentação Swagger/OpenAPI** — documentação interativa dos endpoints
- 🚧 **Testes automatizados** — testes unitários dos services e testes de integração das rotas
- 🚧 **Deploy em produção** — configuração para hospedagem em Railway ou Render

---

## Autor

**Fernando Takagi**
Engenharia de Software — UMC (Universidade de Mogi das Cruzes)

- GitHub: [@FernandoTakagi-code](https://github.com/FernandoTakagi-code)
- LinkedIn: [fernando-takagi-a8129525a](https://linkedin.com/in/fernando-takagi-a8129525a)

---

> Dados fornecidos pelo [InfoDengue](https://info.dengue.mat.br/) — parceria Fiocruz/PROCC e Fundação Getúlio Vargas.
