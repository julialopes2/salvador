import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { AppShell } from "@/components/sc/AppShell";
import { Icon } from "@/components/sc/Icon";
import { Card, Chip, FieldError, PageTitle, btn, inputCls } from "@/components/sc/ui";
import { FOODS, INTERESTS, PERIODS, PROFILES, TRANSPORTS, itinerarySchema, type ItineraryPreferences } from "@/lib/itinerary-schema";
import { draftStore } from "@/lib/services/itinerary";
import { pageHead } from "@/lib/seo";
import { track } from "@/lib/analytics";

export const Route = createFileRoute("/roteiro/novo")({
  head: () => pageHead("Personalizar roteiro", "Conte suas preferências de viagem para montar um roteiro personalizado em Salvador."),
  component: NewItinerary,
});

const initial: ItineraryPreferences = {
  startDate: "",
  days: 3,
  travelers: 2,
  budget: 1200,
  profile: "Casal",
  interests: [],
  foods: [],
  periods: ["Manhã", "Tarde"],
  transports: ["Caminhada", "Táxi / App"],
  lodging: "",
  safety: { litRoutes: true, avoidNight: false, supportPoints: true },
};

function Section({ icon, title, hint, error, children }: { icon: string; title: string; hint: string; error?: string | undefined; children: ReactNode }) {
  return (
    <Card>
      <div className="mb-4 flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-surface text-primary"><Icon name={icon} /></span>
        <div><h2 className="text-lg font-bold">{title}</h2><p className="text-sm text-muted-foreground">{hint}</p></div>
      </div>
      {children}
      <FieldError msg={error} />
    </Card>
  );
}

function NewItinerary() {
  const navigate = useNavigate();
  const [v, setV] = useState<ItineraryPreferences>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  useEffect(() => {
    const d = draftStore.load();
    if (d) setV(d);
    void track("form_started");
  }, []);

  const toggle = (key: "interests" | "foods" | "periods" | "transports", item: string) =>
    setV((s) => ({ ...s, [key]: s[key].includes(item) ? s[key].filter((x) => x !== item) : [...s[key], item] }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const p = itinerarySchema.safeParse(v);
    if (!p.success) {
      const errs: Record<string, string> = {};
      for (const i of p.error.issues) errs[String(i.path[0])] ??= i.message;
      setErrors(errs);
      document.getElementById(`sec-${Object.keys(errs)[0]}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    draftStore.save(p.data);
    void track("form_completed", { days: p.data.days, travelers: p.data.travelers });
    navigate({ to: "/roteiro/previa" });
  };

  const today = new Date().toISOString().slice(0, 10);

  return (
    <AppShell>
      <PageTitle eyebrow="Passo 1 de 3 · Preferências" title="Suas preferências para Salvador" subtitle="Usamos estas respostas para montar a prévia do seu roteiro. Você pode ajustar depois." back={{ to: "/inicio", label: "Início" }} />
      <div className="mb-6 h-2 overflow-hidden rounded-full bg-surface"><div className="h-full w-1/3 rounded-full bg-linear-to-r from-secondary to-gold" /></div>

      <form onSubmit={submit} noValidate className="grid gap-5 md:grid-cols-2">
        <div id="sec-startDate" className="md:col-span-2">
          <Section icon="calendar_month" title="Data e duração" hint="Quando você chega e quantos dias vai ficar?" error={errors["startDate"] ?? errors["days"]}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="startDate" className="mb-1.5 block text-sm font-semibold">Data de chegada</label>
                <input id="startDate" type="date" min={today} className={inputCls} aria-invalid={!!errors["startDate"]} value={v.startDate} onChange={(e) => setV({ ...v, startDate: e.target.value })} />
              </div>
              <div>
                <span className="mb-1.5 block text-sm font-semibold">Duração</span>
                <div className="grid grid-cols-4 gap-2">
                  {[1, 3, 5, 7].map((d) => (
                    <button key={d} type="button" aria-pressed={v.days === d} onClick={() => setV({ ...v, days: d })} className={`h-[52px] rounded-2xl border text-sm font-bold transition ${v.days === d ? "border-secondary-deep bg-secondary-soft text-secondary-soft-foreground" : "border-border bg-surface-low"}`}>
                      {d === 7 ? "7+" : d} {d === 1 ? "dia" : "dias"}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </Section>
        </div>

        <div id="sec-travelers">
          <Section icon="group" title="Viajantes" hint="Quantas pessoas vão no passeio?" error={errors["travelers"]}>
            <div className="flex items-center justify-between rounded-2xl bg-surface-low p-2">
              <button type="button" aria-label="Diminuir viajantes" onClick={() => setV({ ...v, travelers: Math.max(1, v.travelers - 1) })} className="grid size-12 place-items-center rounded-full bg-card shadow-1"><Icon name="remove" /></button>
              <span className="text-2xl font-extrabold" aria-live="polite">{v.travelers} {v.travelers === 1 ? "pessoa" : "pessoas"}</span>
              <button type="button" aria-label="Aumentar viajantes" onClick={() => setV({ ...v, travelers: Math.min(20, v.travelers + 1) })} className="grid size-12 place-items-center rounded-full bg-card shadow-1"><Icon name="add" /></button>
            </div>
          </Section>
        </div>

        <div id="sec-budget">
          <Section icon="payments" title="Orçamento total" hint="Alimentação, passeios e deslocamentos" error={errors["budget"]}>
            <div className="rounded-2xl bg-surface-low p-4">
              <p className="text-xs font-semibold text-muted-foreground">Valor estimado total</p>
              <p className="text-2xl font-extrabold">{v.budget.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 })}</p>
              <input type="range" min={100} max={10000} step={100} aria-label="Orçamento total" value={v.budget} onChange={(e) => setV({ ...v, budget: Number(e.target.value) })} className="mt-3 w-full accent-primary" />
              <div className="flex justify-between text-xs text-muted-foreground"><span>R$ 100</span><span>R$ 10.000</span></div>
            </div>
          </Section>
        </div>

        <div id="sec-profile" className="md:col-span-2">
          <Section icon="diversity_3" title="Perfil do turista" hint="Ajusta o ritmo e o tipo de parada" error={errors["profile"]}>
            <div className="flex flex-wrap gap-2">{PROFILES.map((p) => <Chip key={p} active={v.profile === p} onClick={() => setV({ ...v, profile: p })}>{p}</Chip>)}</div>
          </Section>
        </div>

        <div id="sec-interests" className="md:col-span-2">
          <Section icon="interests" title="Interesses turísticos" hint="Selecione o que mais te fascina" error={errors["interests"]}>
            <div className="flex flex-wrap gap-2">{INTERESTS.map((p) => <Chip key={p} active={v.interests.includes(p)} onClick={() => toggle("interests", p)}>{p}</Chip>)}</div>
          </Section>
        </div>

        <div id="sec-foods">
          <Section icon="restaurant" title="Sabores e culinária" hint="Pratos que você quer provar" error={errors["foods"]}>
            <div className="flex flex-wrap gap-2">{FOODS.map((p) => <Chip key={p} active={v.foods.includes(p)} onClick={() => toggle("foods", p)}>{p}</Chip>)}</div>
          </Section>
        </div>

        <div id="sec-periods">
          <Section icon="schedule" title="Horários disponíveis" hint="Quando você prefere passear?" error={errors["periods"]}>
            <div className="flex flex-wrap gap-2">{PERIODS.map((p) => <Chip key={p} active={v.periods.includes(p)} onClick={() => toggle("periods", p)}>{p}</Chip>)}</div>
          </Section>
        </div>

        <div id="sec-transports">
          <Section icon="directions_bus" title="Meios de transporte" hint="Como prefere circular pela capital?" error={errors["transports"]}>
            <div className="flex flex-wrap gap-2">{TRANSPORTS.map((p) => <Chip key={p} active={v.transports.includes(p)} onClick={() => toggle("transports", p)}>{p}</Chip>)}</div>
          </Section>
        </div>

        <div id="sec-lodging">
          <Section icon="hotel" title="Ponto de partida" hint="Bairro da hospedagem (opcional)" error={errors["lodging"]}>
            <input aria-label="Bairro da hospedagem" placeholder="Ex.: Barra, Rio Vermelho" maxLength={120} className={inputCls} value={v.lodging} onChange={(e) => setV({ ...v, lodging: e.target.value })} />
          </Section>
        </div>

        <div className="md:col-span-2">
          <Section icon="shield_with_heart" title="Preferências de segurança" hint="Orientações preventivas que o roteiro deve priorizar">
            <div className="space-y-2">
              {([
                ["litRoutes", "Priorizar vias movimentadas e bem iluminadas"],
                ["avoidNight", "Evitar deslocamentos a pé após as 20h"],
                ["supportPoints", "Incluir pontos de apoio próximos a cada parada"],
              ] as const).map(([k, label]) => (
                <label key={k} className="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-2xl bg-surface-low px-4">
                  <span className="text-sm font-medium">{label}</span>
                  <input type="checkbox" className="size-5 accent-secondary" checked={v.safety[k]} onChange={(e) => setV({ ...v, safety: { ...v.safety, [k]: e.target.checked } })} />
                </label>
              ))}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">As orientações reduzem riscos, mas não garantem segurança absoluta.</p>
          </Section>
        </div>

        <div className="md:col-span-2">
          <button type="submit" className={`${btn.primary} w-full text-lg`}><Icon name="auto_awesome" filled /> Gerar prévia do roteiro</button>
          <p className="mt-2 text-center text-xs text-muted-foreground">A prévia é gratuita. O roteiro completo custa R$ 1,00, em pagamento único.</p>
        </div>
      </form>
    </AppShell>
  );
}
