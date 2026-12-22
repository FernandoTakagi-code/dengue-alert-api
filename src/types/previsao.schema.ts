import { z } from "zod";

const horizonteSchema = z.union([z.literal(2), z.literal(3), z.literal(4)]);

export const consultaPrevisaoSchema = z.object({
  horizontes: z.string().max(11)
    .regex(/^[234](\s*,\s*[234])*$/)
    .default("2,3,4")
    .transform((valor) => valor.split(",").map(Number))
    .pipe(z.array(horizonteSchema).min(1).max(3))
    .refine((valores) => new Set(valores).size === valores.length),
  modo: z.enum(["referencia", "exploratorio"]).default("referencia"),
}).strict();

export type ConsultaPrevisao = z.infer<typeof consultaPrevisaoSchema>;

export const respostaPrevisaoSchema = z.object({
  codigo_ibge: z.literal(3530607),
  municipio: z.literal("Mogi das Cruzes"),
  emitido_em: z.iso.datetime({ offset: true }),
  semana_emissao: z.iso.date(),
  coletado_em: z.iso.datetime({ offset: true }),
  ultima_semana_entrada: z.iso.date(),
  versao_modelo: z.string().min(1),
  modo: z.enum(["referencia", "exploratorio"]),
  atraso_semanas: z.literal(4),
  disponibilidade_historica_comprovada: z.boolean(),
  aviso: z.string().min(1),
  previsoes: z.array(z.object({
    horizonte_semanas: horizonteSchema,
    semana_inicio: z.iso.date(),
    semana_fim: z.iso.date(),
    casos_previstos: z.number().finite().nonnegative(),
    modelo: z.string().min(1),
  })).min(1).max(3),
});

export type RespostaPrevisao = z.infer<typeof respostaPrevisaoSchema>;
