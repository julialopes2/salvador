import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { LogoMark } from "./Logo";
import { Icon } from "./Icon";
import { PlacePhoto } from "./PlacePhoto";

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-2">
      <div className="relative hidden lg:block">
        <div className="absolute inset-0 [&_figure]:h-full [&_figure]:mb-0 [&_figure>div]:h-[calc(100%-3rem)] [&_figcaption]:relative [&_figcaption]:z-10"><PlacePhoto place={{name:"Pelourinho"}} large/></div>
        <div className="absolute inset-0 bg-linear-to-t from-primary-deep/90 via-primary-deep/30 to-transparent" />
        <div className="absolute inset-x-10 bottom-10 text-primary-foreground">
          <p className="text-3xl font-extrabold leading-tight">Salvador te espera.<br />Explore com mais informação.</p>
        </div>
      </div>
      <div className="flex flex-col px-4 py-8 md:px-10">
        <Link to="/inicio" className="inline-flex items-center gap-1 self-start text-sm font-semibold text-primary"><Icon name="arrow_back" /> Voltar ao início</Link>
        <div className="mx-auto my-auto w-full max-w-md py-8">
          <LogoMark className="size-12" />
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight">{title}</h1>
          <p className="mt-1 text-muted-foreground">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </div>
  );
}
