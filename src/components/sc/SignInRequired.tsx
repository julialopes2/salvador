import { Link } from "@tanstack/react-router";
import { Icon } from "./Icon";
import { Card, btn } from "./ui";

export function SignInRequired({ message, redirect }: { message: string; redirect: string }) {
  return (
    <Card className="mx-auto max-w-lg text-center">
      <span className="mx-auto grid size-14 place-items-center rounded-full bg-surface text-primary"><Icon name="lock_person" className="text-3xl" /></span>
      <h2 className="mt-3 text-xl font-bold">Entre para continuar</h2>
      <p className="mt-1 text-muted-foreground">{message}</p>
      <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
        <Link to="/login" search={{ redirect }} className={btn.primary}>Entrar</Link>
        <Link to="/cadastro" search={{ redirect }} className={btn.ghost}>Criar cadastro</Link>
      </div>
    </Card>
  );
}
