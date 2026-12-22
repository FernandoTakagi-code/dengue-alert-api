# Dependências verificadas na integração

Em 22/12/2026, `npm ci` e `npm audit` apontaram 18 pacotes com alertas na base
existente. A atualização compatível de `package-lock.json`, sem `--force`,
reduziu o resultado para cinco alertas altos em `effect`, `@prisma/config`,
`prisma`, `mysql2` e `nodemailer`.

Os dez testes da integração e a verificação de tipos passaram após a atualização.
O cliente Prisma foi regenerado sem conexão a banco. Isso não equivale a validar
todos os fluxos antigos de banco e envio real de e-mail.

O npm sugeriu versões principais novas para as correções restantes. Elas não
foram aplicadas automaticamente: uma migração de Prisma ou Nodemailer precisa
validar os fluxos correspondentes. Os alertas devem ser revistos antes da
publicação da API Node em produção. A integração de previsão não usa MySQL.

Repetir a verificação com `npm audit`; a lista pode mudar quando novos avisos
forem publicados. O relatório reflete a data da consulta, não uma garantia
permanente de segurança.
