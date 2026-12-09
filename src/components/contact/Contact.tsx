"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy, Download, Github, Linkedin, Loader2, Mail, Send } from "lucide-react";
import { useState } from "react";
import { profile } from "@/data/portfolio";
import { sfx } from "@/lib/sound";
import { Magnetic, Reveal, SplitChars, useInPanel } from "../shared/motion";

type Status = { kind: "idle" | "sending" | "sent" | "error" | "unconfigured"; msg?: string };
type Errors = Partial<Record<"name" | "email" | "message", string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validate(v: { name: string; email: string; message: string }): Errors {
  const e: Errors = {};
  if (v.name.trim().length < 2) e.name = "Please enter your name.";
  if (!EMAIL_RE.test(v.email.trim())) e.email = "Please enter a valid email address.";
  if (v.message.trim().length < 10) e.message = "A few more words, please (10+ characters).";
  return e;
}

function ContactForm() {
  const [values, setValues] = useState({ name: "", email: "", message: "", company: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const update = (k: keyof typeof values, v: string) => {
    const next = { ...values, [k]: v };
    setValues(next);
    if (touched[k]) setErrors(validate(next));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate(values);
    setErrors(errs);
    setTouched({ name: true, email: true, message: true });
    if (Object.keys(errs).length) {
      sfx.close();
      return;
    }
    setStatus({ kind: "sending" });
    try {
      const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setStatus({ kind: "sent" });
        setValues({ name: "", email: "", message: "", company: "" });
        setTouched({});
        sfx.open();
      } else if (data.notConfigured) {
        setStatus({ kind: "unconfigured" });
      } else {
        setStatus({ kind: "error", msg: data.error || "Something went wrong." });
      }
    } catch {
      setStatus({ kind: "error", msg: "Network error. Please try again or email directly." });
    }
  };

  const mailto = `mailto:${profile.email}?subject=${encodeURIComponent(`Hello from ${values.name || "your portfolio"}`)}&body=${encodeURIComponent(values.message)}`;

  const field = (k: "name" | "email" | "message", label: string, type = "text") => (
    <label className="group block">
      <span className="font-mono text-[11px] tracking-[0.25em] text-muted">{label}</span>
      {k === "message" ? (
        <textarea
          name={k}
          rows={5}
          value={values[k]}
          onChange={(e) => update(k, e.target.value)}
          onBlur={() => {
            setTouched((t) => ({ ...t, [k]: true }));
            setErrors(validate(values));
          }}
          aria-invalid={!!(touched[k] && errors[k])}
          className="mt-2 w-full resize-none rounded-2xl border border-line bg-white/[0.03] px-4 py-3 text-fg outline-none transition-colors placeholder:text-muted/50 focus:border-violet-2 focus:bg-white/[0.05]"
          placeholder="Tell me about the role, project or idea…"
        />
      ) : (
        <input
          name={k}
          type={type}
          value={values[k]}
          autoComplete={k === "email" ? "email" : "name"}
          onChange={(e) => update(k, e.target.value)}
          onBlur={() => {
            setTouched((t) => ({ ...t, [k]: true }));
            setErrors(validate(values));
          }}
          aria-invalid={!!(touched[k] && errors[k])}
          className="mt-2 w-full rounded-2xl border border-line bg-white/[0.03] px-4 py-3 text-fg outline-none transition-colors placeholder:text-muted/50 focus:border-violet-2 focus:bg-white/[0.05]"
          placeholder={k === "email" ? "you@company.com" : "Your name"}
        />
      )}
      <AnimatePresence>
        {touched[k] && errors[k] && (
          <motion.span initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-1.5 block text-xs text-rose" role="alert">
            {errors[k]}
          </motion.span>
        )}
      </AnimatePresence>
    </label>
  );

  return (
    <form onSubmit={submit} noValidate className="glass space-y-5 rounded-3xl p-6 md:p-8">
      <div className="grid gap-5 sm:grid-cols-2">
        {field("name", "NAME")}
        {field("email", "EMAIL", "email")}
      </div>
      {field("message", "MESSAGE")}
      {/* Honeypot for bots */}
      <input type="text" name="company" value={values.company} onChange={(e) => update("company", e.target.value)} tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={status.kind === "sending"}
          className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet to-[#7b5cff] px-6 py-3 font-semibold text-white shadow-[0_0_40px_-8px_#9d5cff] transition-transform hover:scale-[1.03] disabled:opacity-60"
        >
          {status.kind === "sending" ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
          {status.kind === "sending" ? "Sending…" : "Send message"}
        </button>
        <AnimatePresence mode="wait">
          {status.kind === "sent" && (
            <motion.span key="sent" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} className="inline-flex items-center gap-1.5 text-sm text-[#36e2c4]" role="status">
              <Check size={16} /> Message delivered. I&apos;ll get back to you soon.
            </motion.span>
          )}
          {status.kind === "error" && (
            <motion.span key="err" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-sm text-rose" role="alert">
              {status.msg}
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      {status.kind === "unconfigured" && (
        <div className="rounded-2xl border border-[#ffd166]/30 bg-[#ffd166]/5 p-4 text-sm text-fg/85" role="status">
          This form isn&apos;t connected to a mail service yet, so your message was <strong>not</strong> sent.{" "}
          <a className="font-semibold text-[#ffd166] underline underline-offset-4" href={mailto}>
            Open it in your email app instead
          </a>
          .
        </div>
      )}
    </form>
  );
}

export default function Contact() {
  const inPanel = useInPanel();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      sfx.click();
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${profile.email}`;
    }
  };

  return (
    <div className={`grid gap-10 ${inPanel ? "" : "lg:grid-cols-2 lg:gap-16"}`}>
      <div>
        {inPanel && (
          <SplitChars as="h3" text="LET'S BUILD SOMETHING EXTRAORDINARY." className="mb-6 block font-display text-3xl font-semibold leading-tight" />
        )}
        <Reveal className="space-y-6" stagger={0.1}>
          <p data-reveal className="max-w-md text-lg text-fg/75">
            Open to software engineering internships and full-time roles, research collaborations and ambitious side projects. The fastest way to reach me is email.
          </p>
          <div data-reveal className="flex flex-wrap items-center gap-3">
            <a href={`mailto:${profile.email}`} className="inline-flex items-center gap-2 rounded-full border border-line px-5 py-3 font-semibold hover:border-violet-2">
              <Mail size={17} className="text-violet-2" /> {profile.email}
            </a>
            <button type="button" onClick={copy} className="grid h-12 w-12 place-items-center rounded-full border border-line hover:border-white/30" aria-label="Copy email address">
              {copied ? <Check size={16} className="text-[#36e2c4]" /> : <Copy size={16} />}
            </button>
          </div>
          <div data-reveal className="flex flex-wrap gap-3">
            <Magnetic href={profile.links.linkedin} external label="LinkedIn" className="rounded-full border border-line px-5 py-3 text-sm hover:border-neon">
              <Linkedin size={16} className="text-neon" /> LinkedIn
            </Magnetic>
            <Magnetic href={profile.links.github} external label="GitHub" className="rounded-full border border-line px-5 py-3 text-sm hover:border-white/40">
              <Github size={16} /> GitHub
            </Magnetic>
            <Magnetic href={profile.resumeUrl} download label="PDF" className="rounded-full border border-line px-5 py-3 text-sm hover:border-rose">
              <Download size={16} className="text-rose" /> Resume
            </Magnetic>
          </div>
          <div data-reveal className="font-mono text-xs text-muted">Based in {profile.location}</div>
        </Reveal>
      </div>
      <ContactForm />
    </div>
  );
}
