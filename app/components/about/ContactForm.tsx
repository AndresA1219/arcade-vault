"use client";

import { useEffect, useState, type FormEvent } from "react";
import { sendContactMessage } from "@/app/about/actions";
import { CONTACT_LIMITS, type ContactInput } from "@/app/about/contact";

const EMPTY: ContactInput = { name: "", email: "", msg: "", website: "" };

type Status = "idle" | "sending" | "sent" | "error";

export default function ContactForm() {
  const [form, setForm] = useState(EMPTY);
  const [status, setStatus] = useState<Status>("idle");
  const [shake, setShake] = useState(false);

  useEffect(() => {
    if (!shake) return;
    const timer = setTimeout(() => setShake(false), 400);
    return () => clearTimeout(timer);
  }, [shake]);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status === "sending") return;
    if (!form.name.trim() || !form.email.trim() || !form.msg.trim()) {
      setShake(true);
      return;
    }
    setStatus("sending");
    try {
      const { ok } = await sendContactMessage(form);
      setStatus(ok ? "sent" : "error");
    } catch {
      setStatus("error");
    }
  };

  const reset = () => {
    setStatus("idle");
    setForm(EMPTY);
  };

  const sending = status === "sending";
  const failed = status === "error";

  return (
    <form
      className={"contact-form" + (shake ? " shake" : "")}
      onSubmit={submit}
    >
      {status === "idle" || sending ? (
        <>
          <div className="field">
            <label htmlFor="contact-name">NOMBRE</label>
            <input
              id="contact-name"
              maxLength={CONTACT_LIMITS.name}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="px_kai"
            />
          </div>
          <div className="field">
            <label htmlFor="contact-email">CORREO ELECTRÓNICO</label>
            <input
              id="contact-email"
              type="email"
              maxLength={CONTACT_LIMITS.email}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="jugador@vault.gg"
            />
          </div>
          <div className="field">
            <label htmlFor="contact-msg">MENSAJE</label>
            <textarea
              id="contact-msg"
              rows={5}
              maxLength={CONTACT_LIMITS.msg}
              value={form.msg}
              onChange={(e) => setForm({ ...form, msg: e.target.value })}
              placeholder="Cuéntanos qué tienes en mente…"
            />
          </div>
          {/* Honeypot: fuera de pantalla, solo lo rellenan los bots. */}
          <input
            name="website"
            className="hp-field"
            value={form.website}
            onChange={(e) => setForm({ ...form, website: e.target.value })}
            tabIndex={-1}
            aria-hidden="true"
            autoComplete="off"
          />
          <button
            className="btn xl press"
            type="submit"
            style={{ width: "100%" }}
            disabled={sending}
          >
            {sending ? "ENVIANDO…" : "▶ ENVIAR MENSAJE"}
          </button>
        </>
      ) : (
        <div
          className={"terminal-success" + (failed ? " terminal-error" : "")}
          role={failed ? "alert" : "status"}
        >
          <div className="term-bar">
            <span className="dot r"></span>
            <span className="dot y"></span>
            <span className="dot g"></span>
            <span className="term-title">VAULT-OS // TERMINAL</span>
          </div>
          <div className="term-body">
            <div className="line">
              <span className="prompt">vault@arcade:~$</span> ./send_message
              --to=team
            </div>
            {failed ? (
              <div className="line success">
                &gt; [ERROR] NO SE PUDO ENVIAR EL MENSAJE. INTÉNTALO DE NUEVO.
                <span className="caret">_</span>
              </div>
            ) : (
              <>
                <div className="line dim">[OK] Conectando con servidor…</div>
                <div className="line dim">[OK] Validando contenido…</div>
                <div className="line dim">[OK] Transmitiendo paquete…</div>
                <div className="line success">
                  &gt; MENSAJE RECIBIDO. TE RESPONDEREMOS PRONTO. GRACIAS,{" "}
                  {form.name.trim().toUpperCase()}.
                  <span className="caret">_</span>
                </div>
              </>
            )}
            <div style={{ marginTop: 18 }}>
              {/* REINTENTAR vuelve al formulario sin borrar lo escrito. */}
              <button
                className="btn ghost"
                type="button"
                onClick={failed ? () => setStatus("idle") : reset}
              >
                {failed ? "REINTENTAR" : "ENVIAR OTRO MENSAJE"}
              </button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
