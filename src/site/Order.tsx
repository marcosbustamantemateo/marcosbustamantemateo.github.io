import { AtSign, BriefcaseBusiness, Copy as CopyIcon, Check, Download, Factory, Github, Globe, Linkedin, Mail, MessageCircle, PenLine, Send, User, Webhook, Workflow } from "lucide-react";
import { CV_FILES, EMAIL, GITHUB, LEADS_URL, LINKEDIN, PATHS, type Lang } from "./config";
import type { Copy } from "./copy";
import { BrandIcon } from "./icons";

export const KINDS = { web: Globe, api: Webhook, factory: Factory, automate: Workflow, hire: BriefcaseBusiness, other: MessageCircle };

/** El contacto es un pedido: la caja se va montando mientras se rellena el formulario. */
export function Order({ lang, t }: { lang: Lang; t: Copy }) {
  const kinds = Object.keys(KINDS) as (keyof typeof KINDS)[];
  return (
    <section id="contact" className="zone zone-yellow order" aria-labelledby="contact-title">
      <div className="wrap order-grid">
        <div className="order-side">
          <h2 id="contact-title" data-r="left">{t.contactTitle}</h2>
          <div className="parcel" id="parcel" aria-hidden="true" data-r="left">
            <svg viewBox="0 0 320 300">
              <ellipse className="p-shadow" cx="160" cy="262" rx="126" ry="26" />
              <g className="p-box">
                <path className="p-in" d="M40 120 160 60l120 60-120 60z" />
                <g className="p-goods"><rect x="118" y="34" width="84" height="104" rx="6" /><path d="M132 58h56M132 74h56M132 90h38" /></g>
                <path className="p-left" d="M40 120l120 60v104L40 224z" /><path className="p-right" d="M280 120l-120 60v104l120-60z" />
                <path className="p-flap p-flap-a" d="M40 120l120 60-34 28L4 148z" /><path className="p-flap p-flap-b" d="M280 120l-120 60 34 28 122-60z" />
                <path className="p-lid" d="M40 120 160 60l120 60-120 60z" /><path className="p-tape" d="M88 96l120 60v26l-24 12v-26L64 108z" />
              </g>
            </svg>
            <span className="p-sticker">{kinds.map((id) => { const Icon = KINDS[id]; return <Icon key={id} data-kind={id} />; })}</span>
            <span className="p-label"><b data-name>…</b><i data-mail><AtSign /></i></span>
          </div>
          <ul className="reach" data-r="up">
            <li>
              <a href={`mailto:${EMAIL}`} data-track="contact_click" data-track-id="email"><Mail /><span>{EMAIL}</span></a>
              <button type="button" data-copy={EMAIL} aria-label={t.copyEmail} title={t.copyEmail} hidden><CopyIcon /><Check /></button>
            </li>
            <li><a href={LINKEDIN} target="_blank" rel="me noopener" data-track="contact_click" data-track-id="linkedin"><Linkedin /><span>LinkedIn</span></a></li>
            <li><a href={GITHUB} target="_blank" rel="me noopener" data-track="contact_click" data-track-id="github"><Github /><span>GitHub</span></a></li>
            <li><a href={CV_FILES[lang]} data-track="cv_download" data-track-id={lang}><Download /><span>CV</span></a></li>
          </ul>
        </div>

        <form id="contact-form" data-r="right" data-url={LEADS_URL} data-lang={lang} data-email={EMAIL} data-messages={JSON.stringify(t.messages)}>
          <fieldset aria-describedby="kind-error">
            <legend>{t.form.kind}</legend>
            <div className="kinds">
              {kinds.map((id) => {
                const Icon = KINDS[id];
                return <label key={id}><input type="radio" name="kind" value={id} data-label={t.form.kinds[id]} /><Icon /><span>{t.form.kinds[id]}</span></label>;
              })}
            </div>
            <p className="error" id="kind-error" />
          </fieldset>
          <div className="pair">
            <div className="field">
              <label htmlFor="name"><User />{t.form.name}</label>
              <input id="name" name="name" type="text" autoComplete="name" required minLength={2} maxLength={100} aria-describedby="name-error" />
              <p className="error" id="name-error" />
            </div>
            <div className="field">
              <label htmlFor="email"><AtSign />{t.form.email}</label>
              <input id="email" name="email" type="email" autoComplete="email" inputMode="email" required maxLength={200} aria-describedby="email-error" />
              <p className="error" id="email-error" />
            </div>
          </div>
          <div className="field">
            <label htmlFor="message"><PenLine />{t.form.message}</label>
            <textarea id="message" name="message" rows={4} required minLength={10} maxLength={4000} placeholder={t.form.messageHint} aria-describedby="message-error" />
            <p className="error" id="message-error" />
          </div>
          <div className="trap" aria-hidden="true">
            <label htmlFor="website">{t.form.trap}</label>
            <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
          </div>
          <div className="order-end">
            {/* Lo activa src/client/contact.ts: sin JavaScript, el contacto es el email de al lado. */}
            <button className="button button-big" type="submit" disabled>{LEADS_URL ? <><Send />{t.form.submit}</> : <><PenLine />{t.form.prepare}</>}</button>
            <a href={PATHS.privacy[lang]}>{t.form.privacyLink}</a>
          </div>
          <p id="form-status" role="status" />
          {/* Para enviar el mensaje ya escrito. Lo enseña src/client/contact.ts. */}
          <p id="form-mail" hidden>
            <a className="button button-quiet" data-via="gmail" target="_blank" rel="noopener"><BrandIcon id="gmail" />Gmail</a>
            <a className="button button-quiet" data-via="mail"><Mail />{t.form.mail}</a>
          </p>
        </form>
      </div>
    </section>
  );
}
