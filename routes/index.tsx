import { PlacePhoto } from "@/components/sc/PlacePhoto";
import { usePublicTourism } from "@/lib/data/public-tourism";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Icon } from "@/components/sc/Icon";
import { LogoMark } from "@/components/sc/Logo";
import { btn } from "@/components/sc/ui";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () => pageHead("Boas-vindas", "Descubra Salvador do seu jeito, com mais confiança: mapa de riscos, alertas, pontos de apoio e roteiros personalizados."),
  component: Welcome,
});

const FEATURES = [
  { icon: "auto_awesome", tone: "bg-gold-soft text-gold-soft-foreground", title: "Roteiros com IA", tag: "R$ 1,00", text: "Roteiro personalizado pelo Pelourinho, Orla e Rio Vermelho, com estimativa de gastos." },
  { icon: "shield_person", tone: "bg-secondary-soft text-secondary-soft-foreground", title: "Mapa de ocorrências", tag: "Gratuito", text: "Orientações preventivas por região e horário, com pontos de apoio." },
  { icon: "storefront", tone: "bg-primary-soft text-primary-deep", title: "Locais e serviços", tag: "Gratuito", text: "Pontos turísticos, gastronomia e serviços de apoio, com fontes consultáveis." },
];

function Welcome() {
  const tourism=usePublicTourism();
  const images=["Pelourinho","Farol da Barra","Basílica do Senhor do Bonfim"].map(name=>tourism.data?.places.find(p=>p.name===name)??{name});
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-8 md:px-8 lg:min-h-screen lg:grid-cols-2 lg:py-12">
        <div className="grid gap-2 rounded-[2rem] bg-surface-low p-3 shadow-2 sm:grid-cols-2"><div className="sm:col-span-2"><PlacePhoto place={images[0]} key={images[0].name} large/></div>{images.slice(1).map(p=><PlacePhoto place={p} key={p.name}/>)}</div>

        <div className="text-center lg:text-left">
          <div className="mb-4 flex justify-center lg:justify-start"><LogoMark className="size-14" /></div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary-soft px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-secondary-soft-foreground">
            <Icon name="verified_user" /> Turismo com informação
          </span>
          <h1 className="mt-4 text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">Descubra Salvador do seu jeito, com mais confiança.</h1>
          <p className="mt-3 text-lg text-muted-foreground">Orientações de segurança gratuitas, mapa de prevenção por horário e roteiros personalizados para aproveitar a Bahia.</p>

          <div className="mt-6 space-y-3 text-left">
            {FEATURES.map((f) => (
              <div key={f.title} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-3xl bg-surface-low p-4">
                <span className={`grid size-14 place-items-center rounded-full ${f.tone}`}><Icon name={f.icon} filled className="text-2xl" /></span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-bold">{f.title}</h2><span className="rounded-full bg-card px-2 py-0.5 text-[11px] font-bold text-primary">{f.tag}</span></div>
                  <p className="text-sm text-muted-foreground">{f.text}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link to="/inicio" className={`${btn.primary} flex-1`}>Começar minha viagem <Icon name="arrow_forward" /></Link>
            <Link to="/login" className={`${btn.ghost} flex-1`}>Já tenho uma conta</Link>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">Sem cadastro para consultar informações de segurança. Nenhuma plataforma garante segurança absoluta — use as orientações com atenção.</p>
        </div>
      </div>
    </div>
  );
}
