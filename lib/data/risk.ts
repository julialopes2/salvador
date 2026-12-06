/**
 * Zonas e níveis DEMONSTRATIVOS para o layout do mapa. Não são dados oficiais
 * de criminalidade. A fonte oficial será conectada na integração de mapas.
 */
export type RiskLevel = "low" | "moderate" | "high" | "critical" | "none";
export type TimeSlot = "manha" | "tarde" | "noite" | "madrugada";

export const RISK_LEVELS: { id: RiskLevel; label: string; desc: string; cls: string }[] = [
  { id: "low", label: "Baixo", desc: "Áreas movimentadas, com apoio e monitoramento", cls: "bg-risk-low" },
  { id: "moderate", label: "Moderado", desc: "Aglomerações ou horários de transição", cls: "bg-risk-moderate" },
  { id: "high", label: "Elevado", desc: "Vias isoladas ou pouco movimentadas", cls: "bg-risk-high" },
  { id: "critical", label: "Crítico", desc: "Evite: ocorrências ou interdições", cls: "bg-risk-critical" },
  { id: "none", label: "Sem dados", desc: "Região ainda sem informação suficiente", cls: "bg-risk-none" },
];

export const TIME_SLOTS: { id: TimeSlot; label: string; range: string; icon: string }[] = [
  { id: "manha", label: "Manhã", range: "6h–12h", icon: "wb_twilight" },
  { id: "tarde", label: "Tarde", range: "12h–18h", icon: "sunny" },
  { id: "noite", label: "Noite", range: "18h–0h", icon: "bedtime" },
  { id: "madrugada", label: "Madrugada", range: "0h–6h", icon: "dark_mode" },
];

export type Zone = { id: string; name: string; x: number; y: number; levels: Record<TimeSlot, RiskLevel>; tip: string };

export const ZONES: Zone[] = [
  { id: "pelourinho", name: "Pelourinho", x: 46, y: 40, levels: { manha: "low", tarde: "low", noite: "moderate", madrugada: "high" }, tip: "Combine valores de serviços antes; à noite prefira ruas principais." },
  { id: "barra", name: "Barra", x: 34, y: 72, levels: { manha: "low", tarde: "low", noite: "moderate", madrugada: "moderate" }, tip: "Orla movimentada; atenção a pertences na praia." },
  { id: "rio-vermelho", name: "Rio Vermelho", x: 58, y: 78, levels: { manha: "low", tarde: "low", noite: "moderate", madrugada: "high" }, tip: "Vida noturna intensa; volte de táxi ou aplicativo." },
  { id: "comercio", name: "Comércio", x: 40, y: 30, levels: { manha: "moderate", tarde: "moderate", noite: "high", madrugada: "high" }, tip: "Área esvazia após o horário comercial." },
  { id: "bonfim", name: "Bonfim", x: 30, y: 12, levels: { manha: "low", tarde: "moderate", noite: "none", madrugada: "none" }, tip: "Visite preferencialmente durante o dia." },
  { id: "itapua", name: "Itapuã", x: 86, y: 60, levels: { manha: "low", tarde: "low", noite: "none", madrugada: "none" }, tip: "Informação ainda limitada para o período noturno." },
];

export const SUPPORT_POINTS = [
  { name: "Polícia Militar", phone: "190", icon: "local_police" },
  { name: "SAMU", phone: "192", icon: "emergency" },
  { name: "Bombeiros", phone: "193", icon: "fire_truck" },
  { name: "Disque Denúncia", phone: "181", icon: "support_agent" },
];

export const SCAM_TIPS = [
  { title: "Fitinhas do Bonfim", text: "Recuse com educação quando alguém amarrar fitinhas no seu pulso sem você pedir — pode haver cobrança depois." },
  { title: "Fotos e pinturas", text: "Combine o valor antes de posar para fotos com personagens ou fazer pinturas corporais." },
  { title: "Transporte", text: "Use táxis identificados ou aplicativos e confira placa e motorista antes de entrar." },
  { title: "Cartão e Pix", text: "Confira o valor na maquininha e o nome do recebedor do Pix antes de confirmar." },
];
