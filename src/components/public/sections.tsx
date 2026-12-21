import Image from "next/image";
import { Carousel } from "@/components/public/carousel";
import { ExpandableList } from "@/components/public/expandable-list";
import { BadgeCheck, Banknote, Clock, MapPin, Phone, Truck, Zap } from "lucide-react";
import { Stars } from "@/components/ui/stars";
import { GoogleIcon, InstagramIcon, WhatsappIcon } from "@/components/ui/brand-icons";
import { formatWhatsapp, whatsappUrl } from "@/lib/whatsapp";
import { publicImageUrl } from "@/services/content";
import type { Brand, Category, GoogleReview, SiteSettings } from "@/types/content";

const CATEGORY_DEFAULTS: Record<string, string> = {
  carros: "/images/categoria-carros.webp",
  motos: "/images/categoria-motos.webp",
  caminhoes: "/images/categoria-caminhoes.webp",
  estacionarias: "/images/categoria-estacionarias.webp",
  nobreaks: "/images/categoria-nobreaks.webp",
};

/** Acima disso, os cards extras ficam atrás do botão "Ver mais" (evita uma página muito longa). */
const CATEGORIES_VISIBLE = 6;

const TEL_HREF = "tel:+553432295639";

const ext = { target: "_blank", rel: "noopener noreferrer" } as const;

export function Hero({ s }: { s: SiteSettings }) {
  const img = publicImageUrl(s.hero_image_path) ?? "/images/hero-carro-estrada.webp";
  return (
    <section className="on-dark relative isolate overflow-hidden bg-ink text-white">
      <Image src={img} alt={s.hero_image_alt} fill priority fetchPriority="high" sizes="100vw" className="-z-20 object-cover object-[70%_center]" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/85 to-ink/20 sm:via-ink/70" aria-hidden="true" />
      <div className="container-page flex min-h-[34rem] flex-col justify-center py-20 sm:min-h-[40rem]">
        <span className="mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-brand/40 bg-brand/10 px-3 py-1 text-sm font-medium text-brand">
          <MapPin aria-hidden="true" className="h-4 w-4" /> {s.city}, {s.state}
        </span>
        <h1 className="max-w-2xl font-display text-4xl font-bold leading-[1.1] tracking-tight sm:text-6xl">{s.hero_title}</h1>
        <p className="mt-5 max-w-xl text-lg text-white/80 sm:text-xl">{s.hero_description}</p>
        <div className="mt-9 flex flex-col gap-3 sm:flex-row">
          <a href={whatsappUrl(s.whatsapp)} {...ext} className="btn btn-primary">
            <WhatsappIcon /> Fale pelo WhatsApp
          </a>
          <a href={TEL_HREF} className="btn btn-outline">
            <Phone aria-hidden="true" className="h-5 w-5" /> Ligar agora
          </a>
        </div>
      </div>
    </section>
  );
}

/** Destaque logo abaixo do hero: benefício que decide a compra. */
export function DeliveryBanner({ s }: { s: SiteSettings }) {
  return (
    <section aria-labelledby="entrega-gratis" className="on-dark bg-brand text-ink">
      <div className="container-page flex flex-col gap-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:py-7">
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-ink text-brand">
            <Truck aria-hidden="true" className="h-7 w-7" />
          </span>
          <div>
            <h2 id="entrega-gratis" className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Entrega e instalação grátis</h2>
            <p className="mt-1 text-[0.95rem] text-ink/80 sm:text-base">Levamos e instalamos a sua bateria sem custo em toda {s.city}.</p>
          </div>
        </div>
        <a href={whatsappUrl(s.whatsapp)} {...ext} className="btn btn-dark w-full shrink-0 sm:w-auto">
          <WhatsappIcon /> Pedir pelo WhatsApp
        </a>
      </div>
    </section>
  );
}

const FEATURES: { icon: typeof Zap; title: string; text: string; highlight?: string }[] = [
  { icon: Zap, title: "Atendimento ágil", text: "Conte com uma equipe preparada para ajudar você a encontrar a bateria ideal." },
  { icon: BadgeCheck, title: "Marcas de qualidade", text: "Trabalhamos com marcas reconhecidas no mercado de baterias." },
  { icon: Truck, title: "Entrega e instalação grátis", text: "Receba e instale sua bateria sem pagar nada a mais." },
  { icon: Banknote, title: "Pagamento facilitado", text: "Pague em dinheiro, PIX ou cartões de crédito e débito.", highlight: "Parcelamos em até 10x sem juros no cartão de crédito." },
];

export function Features() {
  return (
    <section aria-labelledby="diferenciais" className="py-16 sm:py-20">
      <div className="container-page">
        <h2 id="diferenciais" className="sr-only">Diferenciais da Baterminas</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, text, highlight }) => (
            <li key={title} className="card p-6">
              <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-brand/15 text-ink">
                <Icon aria-hidden="true" className="h-6 w-6" />
              </span>
              <h3 className="font-display text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-[0.95rem] text-muted">{text}</p>
              {highlight && <p className="mt-3 rounded-lg bg-brand/20 px-3 py-2 text-[0.95rem] font-semibold text-ink">{highlight}</p>}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Categories({ items, s }: { items: Category[]; s: SiteSettings }) {
  return (
    <section id="baterias" aria-labelledby="t-baterias" className="bg-white py-16 sm:py-24">
      <div className="container-page">
        <span className="eyebrow">Aplicações</span>
        <h2 id="t-baterias" className="section-title max-w-2xl">Baterias para o seu veículo e para outras aplicações</h2>
        <ExpandableList limit={CATEGORIES_VISIBLE} className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-6">
          {items.map((c, i) => (
            <li key={c.id} className={`card flex flex-col overflow-hidden lg:col-span-2 ${items.length % 3 === 2 && i === items.length - 2 ? "lg:col-start-2" : ""}`}>
              <Image
                src={publicImageUrl(c.image_path) ?? CATEGORY_DEFAULTS[c.slug] ?? "/images/bateria-conceitual.webp"}
                alt={c.image_alt || c.title}
                width={800}
                height={600}
                sizes="(min-width:1024px) 360px, (min-width:640px) 50vw, 100vw"
                loading="lazy"
                className="aspect-[4/3] w-full object-cover"
              />
              <div className="flex flex-1 flex-col p-6">
                <h3 className="font-display text-xl font-semibold">{c.title}</h3>
                <p className="mt-2 flex-1 text-[0.95rem] text-muted">{c.description}</p>
                <a href={whatsappUrl(s.whatsapp, { category: c, message: c.whatsapp_message })} {...ext} aria-label={`Consultar disponibilidade de baterias: ${c.title}, pelo WhatsApp`} className="btn btn-dark mt-5 w-full">
                  <WhatsappIcon /> Consultar disponibilidade
                </a>
              </div>
            </li>
          ))}
        </ExpandableList>
      </div>
    </section>
  );
}

export function Brands({ items, s }: { items: Brand[]; s: SiteSettings }) {
  if (items.length === 0) return null;
  return (
    <section id="marcas" aria-labelledby="t-marcas" className="on-dark bg-ink py-16 text-white sm:py-24">
      <div className="container-page">
        <span className="mb-3 inline-block text-sm font-semibold text-brand">Marcas</span>
        <h2 id="t-marcas" className="section-title max-w-2xl">Baterias {items.map((b) => b.name).slice(0, -1).join(", ")}{items.length > 1 ? " e " : ""}{items[items.length - 1].name}</h2>
        <div className="mt-10">
          <Carousel label="Marcas de baterias" dark>
            {items.map((b) => (
              <li key={b.id} className="flex w-[78%] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-white/10 bg-ink-soft sm:w-[calc(50%-10px)] lg:w-[calc(25%-15px)]">
                <Image
                  src={publicImageUrl(b.image_path) ?? "/images/bateria-conceitual.webp"}
                  alt={b.image_alt || `Bateria da marca ${b.name}`}
                  width={800}
                  height={600}
                  sizes="(min-width:1024px) 280px, (min-width:640px) 50vw, 78vw"
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover"
                />
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="font-display text-xl font-semibold text-brand">{b.name}</h3>
                  <p className="mt-2 flex-1 text-[0.95rem] text-white/75">{b.description}</p>
                  <a
                    href={whatsappUrl(s.whatsapp, { brand: b.name, message: b.whatsapp_message })}
                    {...ext}
                    aria-label={`Consultar baterias ${b.name} pelo WhatsApp`}
                    className="btn btn-primary mt-4 w-full"
                  >
                    <WhatsappIcon /> Consultar
                  </a>
                </div>
              </li>
            ))}
          </Carousel>
        </div>
        <p className="mt-6 text-sm text-white/60">Imagens ilustrativas, sem representar produtos específicos.</p>
      </div>
    </section>
  );
}

/** Avaliações cadastradas pelo administrador (não são buscadas do Google). Some se não houver nada a mostrar. */
export function Reviews({ items, rating, s }: { items: GoogleReview[]; rating: number | null; s: SiteSettings }) {
  if (items.length === 0 && rating === null) return null;
  return (
    <section id="avaliacoes" aria-labelledby="t-avaliacoes" className="bg-white py-16 sm:py-24">
      <div className="container-page">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="eyebrow inline-flex items-center gap-2"><GoogleIcon className="h-5 w-5" /> Avaliações no Google</span>
            <h2 id="t-avaliacoes" className="section-title max-w-2xl">O que os clientes dizem sobre a loja</h2>
          </div>
          {rating !== null && (
            <div className="flex flex-col items-start gap-2 sm:items-end">
              <Stars value={rating} className="h-8 w-8" />
              {s.google_profile_url && (
                <a href={s.google_profile_url} {...ext} className="text-sm font-semibold underline underline-offset-4 hover:text-brand-dark">
                  Ver a loja no Google
                </a>
              )}
            </div>
          )}
        </div>
        {items.length > 0 && (
          <div className="mt-10">
            <Carousel label="Avaliações de clientes no Google" alwaysArrows>
              {items.map((r) => (
                <li key={r.id} className="card flex w-[85%] shrink-0 snap-start flex-col p-6 sm:w-[calc(50%-10px)] lg:w-[calc(33.333%-14px)]">
                  <Stars value={r.rating} />
                  <blockquote className="mt-4 flex-1 text-[0.95rem] text-ink/85">{r.body}</blockquote>
                  <p className="mt-5 font-display font-semibold">{r.author_name}</p>
                </li>
              ))}
            </Carousel>
          </div>
        )}
      </div>
    </section>
  );
}

export function About({ s }: { s: SiteSettings }) {
  return (
    <section id="sobre" aria-labelledby="t-sobre" className="py-16 sm:py-24">
      <div className="container-page grid items-center gap-10 lg:grid-cols-2">
        <div>
          <span className="eyebrow">Sobre a loja</span>
          <h2 id="t-sobre" className="section-title">{s.about_title}</h2>
          <p className="mt-5 text-lg text-muted">{s.about_text}</p>
          <ul className="mt-6 space-y-2 text-[0.95rem]">
            {["Atendimento presencial na loja", `Entrega em toda ${s.city}`, "Contato rápido pelo WhatsApp"].map((t) => (
              <li key={t} className="flex items-center gap-2"><BadgeCheck aria-hidden="true" className="h-5 w-5 text-brand-dark" />{t}</li>
            ))}
          </ul>
        </div>
        <Image
          src={publicImageUrl(s.about_image_path) ?? "/images/sobre-bancada-ferramentas.webp"}
          alt={s.about_image_alt}
          width={900}
          height={675}
          sizes="(min-width:1024px) 540px, 100vw"
          loading="lazy"
          className="aspect-[4/3] w-full rounded-2xl border border-ink/10 object-cover shadow-sm"
        />
      </div>
    </section>
  );
}

export function Cta({ s }: { s: SiteSettings }) {
  return (
    <section aria-labelledby="t-cta" className="on-dark bg-brand py-16 text-ink sm:py-20">
      <div className="container-page flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
        <div>
          <h2 id="t-cta" className="section-title">{s.cta_title}</h2>
          <p className="mt-3 max-w-xl text-lg text-ink/80">{s.cta_description}</p>
        </div>
        <a href={whatsappUrl(s.whatsapp)} {...ext} className="btn btn-dark !min-h-14 w-full !px-8 text-lg lg:w-auto">
          <WhatsappIcon className="h-6 w-6" /> Consultar pelo WhatsApp
        </a>
      </div>
    </section>
  );
}

function instagramHandle(url: string): string {
  const user = url.split("?")[0].split("/").filter(Boolean).pop();
  return user ? `@${user}` : "Instagram";
}

export function Location({ s }: { s: SiteSettings }) {
  const address = `${s.address_line}${s.address_complement ? `, ${s.address_complement}` : ""} - ${s.neighborhood}, ${s.city} - ${s.state}`;
  return (
    <section id="contato" aria-labelledby="t-contato" className="py-16 sm:py-24">
      <div className="container-page">
        <span className="eyebrow">Localização e contato</span>
        <h2 id="t-contato" className="section-title">Visite a loja ou fale com a gente</h2>
        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          <ul className="card divide-y divide-ink/10">
            <li className="flex gap-4 p-5"><Phone aria-hidden="true" className="mt-1 h-5 w-5 shrink-0 text-brand-dark" /><div><p className="font-semibold">Telefone</p><a href={TEL_HREF} className="text-muted underline-offset-2 hover:underline">{s.phone}</a></div></li>
            <li className="flex gap-4 p-5"><WhatsappIcon className="mt-1 h-5 w-5 shrink-0 text-brand-dark" /><div><p className="font-semibold">WhatsApp</p><a href={whatsappUrl(s.whatsapp)} {...ext} className="text-muted underline-offset-2 hover:underline">{formatWhatsapp(s.whatsapp)}</a></div></li>
            <li className="flex gap-4 p-5"><InstagramIcon className="mt-1 h-5 w-5 shrink-0 text-brand-dark" /><div><p className="font-semibold">Instagram</p><p className="text-muted">{instagramHandle(s.instagram_url)}</p></div></li>
            <li className="flex gap-4 p-5">
              <Clock aria-hidden="true" className="mt-1 h-5 w-5 shrink-0 text-brand-dark" />
              <div>
                <p className="font-semibold">Horário de funcionamento</p>
                {s.opening_hours.length > 0 ? (
                  <ul className="text-muted">{s.opening_hours.map((h) => <li key={h.label}>{h.label}: {h.hours}</li>)}</ul>
                ) : (
                  <p className="text-muted">Consulte nossos horários pelo WhatsApp.</p>
                )}
                {s.hours_note && <p className="mt-1 text-sm text-muted">{s.hours_note}</p>}
              </div>
            </li>
          </ul>
          <div className="on-dark flex flex-col justify-between rounded-2xl bg-ink p-8 text-white">
            <div>
              <h3 className="font-display text-2xl font-semibold">Onde estamos</h3>
              <p className="mt-3 text-white/75">{address}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
