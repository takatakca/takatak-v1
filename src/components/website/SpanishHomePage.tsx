import Link from "next/link";

const SERVICES = [
  {
    title: "Sitios web",
    body: "Un sitio rápido, claro y preparado para convertir visitas en clientes.",
    href: "/services/websites",
  },
  {
    title: "Dominios",
    body: "Encuentre y gestione el nombre de dominio de su empresa desde TAKATAK.",
    href: "/domain",
  },
  {
    title: "Alojamiento",
    body: "Alojamiento administrado, SSL y soporte para mantener su sitio disponible.",
    href: "/hosting",
  },
  {
    title: "Marketing digital",
    body: "Campañas, contenido y medición para atraer clientes y saber qué funciona.",
    href: "/services/marketing",
  },
  {
    title: "SEO local",
    body: "Mantenga sus fichas locales actualizadas y facilite que sus clientes lo encuentren.",
    href: "/services/local-listings",
  },
  {
    title: "Reseñas",
    body: "Centralice sus reseñas y prepare respuestas útiles desde su cuenta.",
    href: "/services/reviews",
  },
] as const;

const FAQ = [
  {
    q: "¿Cómo empiezo?",
    a: "Elija un servicio o arme su plan, cree su cuenta y continúe desde el mismo panel de TAKATAK.",
  },
  {
    q: "¿Puedo empezar con un solo servicio?",
    a: "Sí. Puede comenzar con un servicio y añadir los demás cuando los necesite.",
  },
  {
    q: "¿Los precios están en dólares canadienses?",
    a: "Sí. Los precios públicos se muestran en dólares canadienses; los impuestos se calculan cuando corresponde.",
  },
  {
    q: "¿Qué es TAKATAK?",
    a: "TAKATAK reúne herramientas de inteligencia artificial para escribir, investigar y producir contenido desde su cuenta.",
  },
  {
    q: "¿Puedo hablar con una persona?",
    a: "Sí. El equipo de TAKATAK en Montreal sigue siendo responsable de la atención y la puesta en marcha de sus servicios.",
  },
] as const;

export const SPANISH_HOME_INTERNAL_LINKS = [
  "/",
  "/?lang=en",
  "/?lang=es",
  "/register",
  "/services",
  "/services/websites",
  "/domain",
  "/hosting",
  "/services/marketing",
  "/services/local-listings",
  "/services/reviews",
  "/takbot",
  "/services/voip",
  "/pricing",
] as const;

/**
 * Dedicated Spanish homepage content.
 *
 * The rest of the public site can continue using the legacy bilingual
 * FR/EN content model. This page must never advertise Spanish metadata while
 * silently rendering the English homepage body.
 */
export function SpanishHomePage() {
  return (
    <div data-home-language="es" lang="es" className="bg-white text-slate-950">
      <div className="border-b border-slate-200 bg-slate-950 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
          <Link href="/" className="font-semibold tracking-wide">TAKATAK</Link>
          <nav aria-label="Idiomas" className="flex items-center gap-3">
            <Link href="/">Français</Link>
            <Link href="/?lang=en">English</Link>
            <Link href="/?lang=es" aria-current="page" className="font-semibold">Español</Link>
          </nav>
        </div>
      </div>

      <section aria-labelledby="es-home-title" className="bg-slate-950 text-white">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:py-28">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-sky-300">TAKATAK · Montreal</p>
          <h1 id="es-home-title" className="mt-4 max-w-5xl text-balance text-4xl font-semibold tracking-tight sm:text-6xl">
            Todo lo que su negocio necesita para crecer en línea.
          </h1>
          <p className="mt-6 max-w-3xl text-lg leading-8 text-slate-300">
            Sitios web, dominios, alojamiento, marketing digital, redes sociales y herramientas de IA en una sola cuenta.
            Elija lo que necesita hoy y añada más servicios cuando su empresa crezca.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/register" className="rounded-full bg-white px-6 py-3 font-semibold text-slate-950">Crear mi cuenta</Link>
            <Link href="/services" className="rounded-full border border-white/30 px-6 py-3 font-semibold text-white">Ver todos los servicios</Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="es-services-title" className="mx-auto max-w-7xl px-4 py-16 sm:py-20">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-blue-700">Servicios</p>
        <h2 id="es-services-title" className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          Elija los servicios que su empresa necesita.
        </h2>
        <p className="mt-4 max-w-3xl text-lg leading-8 text-slate-600">
          Cada servicio se conecta a la misma cuenta TAKATAK para que pueda administrar su presencia digital desde un solo lugar.
        </p>
        <div className="mt-9 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((service) => (
            <article key={service.href} className="rounded-3xl border border-slate-200 p-6">
              <h3 className="text-xl font-semibold">{service.title}</h3>
              <p className="mt-3 leading-7 text-slate-600">{service.body}</p>
              <Link href={service.href} className="mt-5 inline-flex font-semibold text-blue-700">
                Ver detalles<span className="sr-only"> de {service.title}</span>
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="es-plan-title" className="bg-slate-50">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-16 sm:py-20 lg:grid-cols-2">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-blue-700">Su plan</p>
            <h2 id="es-plan-title" className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Arme su plan a su ritmo.</h2>
            <p className="mt-4 text-lg leading-8 text-slate-600">
              Empiece con un sitio web, un dominio o marketing. Puede añadir alojamiento, SEO local, reseñas y otras herramientas más adelante.
            </p>
            <Link href="/register" className="mt-6 inline-flex rounded-full bg-slate-950 px-6 py-3 font-semibold text-white">Empezar mi plan</Link>
          </div>
          <div className="rounded-3xl bg-slate-950 p-7 text-white">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-sky-300">TAKATAK</p>
            <h2 className="mt-3 text-3xl font-semibold">Herramientas de IA dentro de su cuenta.</h2>
            <p className="mt-4 leading-7 text-slate-300">
              Escriba, investigue y cree contenido con herramientas de IA desde TAKATAK. El costo en créditos se muestra antes de cada solicitud.
            </p>
            <Link href="/takbot" className="mt-6 inline-flex rounded-full bg-white px-5 py-3 font-semibold text-slate-950">Descubrir TAKATAK</Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="es-phone-title" className="mx-auto max-w-7xl px-4 py-16 sm:py-20">
        <div className="grid gap-8 lg:grid-cols-2">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-blue-700">Telefonía</p>
            <h2 id="es-phone-title" className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              Su empresa, disponible donde esté.
            </h2>
            <p className="mt-4 text-lg leading-8 text-slate-600">
              Número empresarial, llamadas, mensajes, video y funciones de IA para trabajar desde el teléfono o la computadora.
            </p>
            <Link href="/services/voip" className="mt-6 inline-flex font-semibold text-blue-700">Ver telefonía empresarial</Link>
          </div>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-blue-700">Precios</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Precios claros antes de empezar.</h2>
            <p className="mt-4 text-lg leading-8 text-slate-600">
              Consulte los precios públicos en dólares canadienses y compare las opciones disponibles para su empresa.
            </p>
            <Link href="/pricing" className="mt-6 inline-flex font-semibold text-blue-700">Consultar precios</Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="es-faq-title" className="bg-slate-50">
        <div className="mx-auto max-w-5xl px-4 py-16 sm:py-20">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-blue-700">Ayuda</p>
          <h2 id="es-faq-title" className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Preguntas frecuentes.</h2>
          <div className="mt-8 divide-y divide-slate-200 border-y border-slate-200">
            {FAQ.map((item) => (
              <article key={item.q} className="py-6">
                <h3 className="text-lg font-semibold">{item.q}</h3>
                <p className="mt-2 leading-7 text-slate-600">{item.a}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="es-final-title" className="bg-blue-700 text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 text-center sm:py-20">
          <h2 id="es-final-title" className="text-3xl font-semibold tracking-tight sm:text-4xl">Empiece hoy con TAKATAK.</h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg leading-8 text-blue-100">
            Cree su cuenta, elija sus servicios y avance con un equipo de Montreal que puede atenderle en francés o inglés.
          </p>
          <Link href="/register" className="mt-7 inline-flex rounded-full bg-white px-6 py-3 font-semibold text-blue-800">Crear mi cuenta</Link>
        </div>
      </section>
    </div>
  );
}
