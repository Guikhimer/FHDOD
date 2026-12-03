import { Brand } from "@/components/Brand";

export function ServiceUnavailable() {
  return (
    <div className="auth-shell">
      <header>
        <Brand />
      </header>
      <main id="main" className="auth-card">
        <h1>Serviço temporariamente indisponível</h1>
        <p role="alert">Não é possível receber avaliações ou acessar o painel neste momento.</p>
        <p>Tente novamente mais tarde ou peça orientação à equipe do hospital.</p>
      </main>
    </div>
  );
}
