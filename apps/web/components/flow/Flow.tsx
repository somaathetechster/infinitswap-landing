"use client";

/**
 * The look of every page people reach from a private link: identity checks, face check,
 * account recovery and payment result. Same type, colours and sky as the main site, but the
 * sky here is a light picture, because these pages also run the camera and face detection.
 *
 * Nothing in this file talks to a server.
 */

import { useEffect, useId, useState, type ReactNode } from "react";
import "./flow.css";

const WHATSAPP = "447860028474";
const SKIES = ["morning", "noon", "afternoon", "dusk", "night"] as const;
export type Sky = (typeof SKIES)[number];

/** The page itself: sky, logo, headline, then whatever the step needs. */
export function Flow({
  sky = "morning",
  from,
  title,
  sub,
  steps,
  step = 0,
  camera = false,
  help = "I need help with identity verification.",
  children,
}: {
  sky?: Sky;
  /** Start under this sky and change to `sky` as the page opens. */
  from?: Sky;
  title?: ReactNode;
  sub?: ReactNode;
  steps?: string[];
  step?: number;
  /** Camera steps: one centred column, and nothing else moving on the page. */
  camera?: boolean;
  help?: string;
  children?: ReactNode;
}) {
  // Every step starts at the top, so the next thing to do is always on screen.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [step, title, camera]);
  return (
    <div className="flow" data-sky={sky} data-camera={camera || undefined}>
      <div className="skies" aria-hidden="true">
        {SKIES.map((s) => (
          <i key={s} className={`sky ${s}`} data-on={s === sky || undefined} />
        ))}
        {from ? <i className={`sky leaving ${from}`} /> : null}
      </div>
      <header className="flowbar">
        <span className="flowbrand">
          <i aria-hidden="true" />
          infinitswap
        </span>
      </header>
      <main className="flowmain">
        {title || steps ? (
          <div className="flowhead">
            {steps ? <Steps labels={steps} at={step} /> : null}
            {title ? <h1>{title}</h1> : null}
            {sub ? <p>{sub}</p> : null}
          </div>
        ) : null}
        <div className="flowbody">{children}</div>
      </main>
      <footer className="flowfoot">
        <a href="/legal/privacy" target="_blank" rel="noopener noreferrer">
          Privacy policy
        </a>
        <a
          href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(help)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Get help on WhatsApp
        </a>
      </footer>
    </div>
  );
}

function Steps({ labels, at }: { labels: string[]; at: number }) {
  return (
    <ol className="flowsteps" aria-label={`Step ${at + 1} of ${labels.length}`}>
      {labels.map((l, i) => (
        <li key={l} aria-current={i === at ? "step" : undefined} data-done={i < at || undefined}>
          {l}
        </li>
      ))}
    </ol>
  );
}

/** The white sheet, torn along the bottom like a receipt. */
export function Paper({ children }: { children: ReactNode }) {
  return (
    <div className="paperwrap">
      <div className="paper">{children}</div>
    </div>
  );
}

export function Field({
  label,
  hint,
  optional,
  children,
}: {
  label: string;
  hint?: ReactNode;
  optional?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="field">
      <label>
        <span>
          {label}
          {optional ? <em> optional</em> : null}
        </span>
        {children}
      </label>
      {hint ? <p className="hint">{hint}</p> : null}
    </div>
  );
}

/** "BVN (…) ⭐ Recommended" → "BVN (…)" */
export const plainLabel = (label: string) => label.replace(/\s*⭐\s*Recommended/, "");

/** ID types as rows to tap instead of a dropdown. */
export function Picks({
  legend,
  options,
  value,
  onPick,
}: {
  legend: string;
  options: Array<{ value: string; label: string; hint?: string }>;
  value: string;
  onPick: (value: string) => void;
}) {
  const name = useId();
  return (
    <fieldset className="picks">
      <legend>{legend}</legend>
      {options.map((o) => (
        <label key={o.value} className="pick">
          <input
            type="radio"
            name={name}
            value={o.value}
            checked={value === o.value}
            onChange={() => onPick(o.value)}
          />
          <span>
            <b>{plainLabel(o.label)}</b>
            {o.label.includes("⭐") ? <em>Recommended</em> : null}
            {value === o.value && o.hint ? <small>{o.hint}</small> : null}
          </span>
        </label>
      ))}
    </fieldset>
  );
}

/** ID number box: hidden as you type, with a button to check it. */
export function SecretField({
  label,
  hint,
  shown,
  onToggle,
  children,
}: {
  label: string;
  hint?: ReactNode;
  shown: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <div className="field">
      <label>
        <span>{label}</span>
        {children}
      </label>
      <button type="button" className="peek" onClick={onToggle} aria-pressed={shown}>
        {shown ? "Hide number" : "Show number"}
      </button>
      {hint ? <p className="hint">{hint}</p> : null}
    </div>
  );
}

export function Alert({ children }: { children: ReactNode }) {
  return children ? (
    <p className="alert" role="alert">
      {children}
    </p>
  ) : null;
}

export function Slip({ rows }: { rows: Array<[string, ReactNode]> }) {
  return (
    <dl className="slip">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** What the person gets for finishing. */
export function Limits({ daily, monthly }: { daily: string; monthly: string }) {
  const [day, month] = [daily, monthly].map((s) => s.split(" ")[0]);
  return (
    <div className="limits">
      <h2>Your limits after this</h2>
      <p>
        <b>{day}</b> USDT a day
      </p>
      <p>
        <b>{month}</b> USDT a month
      </p>
    </div>
  );
}

export function Safe({ what }: { what: string }) {
  return (
    <p className="safe">
      {what} is sent over an encrypted connection. How long we keep it is in our{" "}
      <a href="/legal/privacy#retention" target="_blank" rel="noopener noreferrer">
        privacy policy
      </a>
      .
    </p>
  );
}

/** People who came from web chat (origin=web) go back there, so the button has to say so. */
export const backLabel = (origin: string | null) => (origin === "web" ? "Back to chat" : "Back to WhatsApp");

export function ToWhatsApp({
  href,
  note = true,
  label = "Back to WhatsApp",
}: {
  href: string;
  note?: boolean;
  label?: string;
}) {
  return (
    <>
      <a href={href} className="btn">
        {label}
      </a>
      {note ? <p className="after">You can close this page after that.</p> : null}
    </>
  );
}

/** Link problems, reviews, results: a headline on the sky and a short note on paper. */
export function Result({
  sky,
  from,
  title,
  children,
  help,
}: {
  sky: Sky;
  from?: Sky;
  title: string;
  children: ReactNode;
  help?: string;
}) {
  return (
    <Flow sky={sky} from={from} title={title} help={help}>
      <Paper>
        <div className="result" role="status">
          {children}
        </div>
      </Paper>
    </Flow>
  );
}

export function Loading() {
  return <Flow sky="morning" title="One moment" />;
}

/** Shows the picture that was just chosen. */
export function FilePreview({ file, alt }: { file: File; alt: string }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!file.type.startsWith("image/")) return setUrl("");
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt={alt} />
  ) : (
    <span className="filename">{file.name}</span>
  );
}

/** An empty ID card to fill with a photo. Goes inside a label or button. */
export function IdOutline() {
  return (
    <svg className="idoutline" viewBox="0 0 320 202" aria-hidden="true">
      <rect x="2" y="2" width="316" height="198" rx="14" />
      <path className="face" d="M78 66a27 27 0 0 1 0 54a27 27 0 0 1 0-54M36 160c4-24 20-34 42-34s38 10 42 34z" />
      <path className="lines" d="M150 62h130M150 92h96M150 122h114M150 152h70" />
    </svg>
  );
}

/** Oval path starting at the top, going clockwise. */
const OVAL = "M150 6C231 6 294 92 294 200S231 394 150 394S6 308 6 200S69 6 150 6Z";

/**
 * The camera window. The ring has one part for each thing we ask the person to do, and fills
 * as they do it. It only draws what it is told: the checks live in LivenessChallenge.
 */
export function FaceWindow({
  children,
  parts = 1,
  done = 0,
  hold = 0,
  met = false,
  lost = false,
  ask,
  cover,
}: {
  children: ReactNode;
  parts?: number;
  done?: number;
  hold?: number;
  met?: boolean;
  lost?: boolean;
  ask?: string;
  cover?: string;
}) {
  const gap = parts > 1 ? 1.6 : 0;
  const len = 100 / parts;
  return (
    <div className="facewindow" data-met={met || undefined} data-lost={lost || undefined} data-ask={ask}>
      <div className="lens">
        {children}
        {cover ? (
          <div className="cover">
            <p>{cover}</p>
          </div>
        ) : null}
      </div>
      <svg viewBox="0 0 300 400" aria-hidden="true">
        {Array.from({ length: parts }, (_, i) => {
          const fill = i < done ? 1 : i === done ? hold : 0;
          const at = i * len + gap / 2;
          const full = len - gap;
          return (
            <g key={i}>
              <path
                className="track"
                d={OVAL}
                pathLength={100}
                strokeDasharray={`${full} ${100 - full}`}
                strokeDashoffset={-at}
              />
              {fill > 0 ? (
                <path
                  className="fill"
                  d={OVAL}
                  pathLength={100}
                  strokeDasharray={`${full * fill} ${100 - full * fill}`}
                  strokeDashoffset={-at}
                />
              ) : null}
            </g>
          );
        })}
      </svg>
      <i className="way" aria-hidden="true" />
    </div>
  );
}

/** While we wait for the answer: the site's receipt printer, listing what has been sent. */
export function Printing({ lines }: { lines: string[] }) {
  return (
    <div className="printing" role="status">
      <div className="slot" />
      <div className="roll">
        <ul>
          {lines.map((l) => (
            <li key={l}>
              {l}
              <b>Sent</b>
            </li>
          ))}
          <li className="wait">
            Checking
            <b aria-hidden="true">
              <i />
              <i />
              <i />
            </b>
          </li>
        </ul>
      </div>
    </div>
  );
}
