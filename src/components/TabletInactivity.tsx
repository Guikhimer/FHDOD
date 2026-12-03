"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";

// Política local de interface. Não altera o prazo/retenção de registros no backend.
const IDLE_MS = 120000;
const WARNING_SECONDS = 30;

export function TabletInactivity({
  activityKey,
  onReset,
}: {
  activityKey: number;
  onReset: () => void;
}) {
  const [warning, setWarning] = useState(false);
  const [remaining, setRemaining] = useState(WARNING_SECONDS);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (warning) return;
    let timer: ReturnType<typeof setTimeout>;
    const restart = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        setRemaining(WARNING_SECONDS);
        setWarning(true);
      }, IDLE_MS);
    };
    const events = ["pointerdown", "keydown", "input"] as const;
    restart();
    events.forEach((event) => document.addEventListener(event, restart, { passive: true }));
    return () => {
      clearTimeout(timer);
      events.forEach((event) => document.removeEventListener(event, restart));
    };
  }, [warning, activityKey]);

  useEffect(() => {
    const element = dialog.current;
    if (!warning || !element) return;
    element.showModal(); // Modal nativo mantém foco e torna o fundo indisponível.
    const deadline = Date.now() + WARNING_SECONDS * 1000;
    const interval = setInterval(
      () => setRemaining(Math.max(0, Math.ceil((deadline - Date.now()) / 1000))),
      1000,
    );
    const timeout = setTimeout(onReset, WARNING_SECONDS * 1000);
    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
      element.close();
    };
  }, [warning, onReset]);

  function keepAnswering() {
    setWarning(false);
  }

  function keepFocusInside(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== "Tab") return;
    const buttons = dialog.current?.querySelectorAll<HTMLButtonElement>("button:not([disabled])");
    const first = buttons?.[0];
    const last = buttons?.[buttons.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  }

  return (
    <dialog
      ref={dialog}
      className="tablet-idle-dialog"
      aria-labelledby="tablet-idle-title"
      aria-describedby="tablet-idle-description"
      onKeyDown={keepFocusInside}
      onCancel={(event) => {
        event.preventDefault();
        keepAnswering();
      }}
    >
      <h2 id="tablet-idle-title">Você ainda está respondendo?</h2>
      <p id="tablet-idle-description">
        Para proteger suas informações, a avaliação será apagada desta tela se você não continuar.
      </p>
      <p className="sr-only" role="status">
        Você tem {WARNING_SECONDS} segundos para continuar. Ao reiniciar, suas escolhas serão
        removidas desta tela.
      </p>
      <p aria-hidden="true">Reinício em {remaining} segundos.</p>
      <div className="tablet-idle-actions">
        <Button autoFocus onClick={keepAnswering}>
          Continuar avaliação
        </Button>
        <Button variant="outline" onClick={onReset}>
          Apagar e recomeçar
        </Button>
      </div>
    </dialog>
  );
}
