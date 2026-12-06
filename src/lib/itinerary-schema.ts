import { z } from "zod";

export const INTERESTS = ["História & Arquitetura", "Gastronomia Baiana", "Praias & Litoral", "Música & Carnaval", "Artesanato Local", "Religiosidade & Fé", "Vida Noturna"] as const;
export const FOODS = ["Moqueca tradicional", "Acarajé & Street Food", "Opções vegetarianas", "Frutos do mar", "Sem restrições"] as const;
export const TRANSPORTS = ["Caminhada", "Metrô", "Táxi / App", "Carro alugado", "Passeio com guia"] as const;
export const PERIODS = ["Manhã", "Tarde", "Noite"] as const;
export const PROFILES = ["Viajando solo", "Casal", "Família com crianças", "Grupo de amigos", "Pessoa idosa / mobilidade reduzida"] as const;

export const itinerarySchema = z
  .object({
    startDate: z.string().min(1, "Informe a data de chegada"),
    days: z.number().int().min(1, "Mínimo de 1 dia").max(15, "Máximo de 15 dias"),
    travelers: z.number().int().min(1, "Mínimo de 1 viajante").max(20, "Máximo de 20 viajantes"),
    budget: z.number().min(100, "Orçamento mínimo de R$ 100").max(50000, "Orçamento máximo de R$ 50.000"),
    profile: z.string().min(1, "Escolha o perfil da viagem"),
    interests: z.array(z.string()).min(1, "Selecione ao menos um interesse"),
    foods: z.array(z.string()).min(1, "Selecione ao menos uma preferência"),
    periods: z.array(z.string()).min(1, "Selecione ao menos um horário"),
    transports: z.array(z.string()).min(1, "Selecione ao menos um meio de transporte"),
    lodging: z.string().max(120),
    safety: z.object({
      litRoutes: z.boolean(),
      avoidNight: z.boolean(),
      supportPoints: z.boolean(),
    }),
  })
  .refine((v) => new Date(v.startDate + "T12:00:00") >= new Date(new Date().toDateString()), {
    message: "A data não pode estar no passado",
    path: ["startDate"],
  });

export type ItineraryPreferences = z.infer<typeof itinerarySchema>;

export const emailSchema = z.string().trim().min(1, "Informe seu e-mail").email("E-mail inválido").max(255);
export const passwordSchema = z.string().min(8, "A senha deve ter ao menos 8 caracteres").max(72);
