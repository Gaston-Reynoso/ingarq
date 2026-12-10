// Antes ignoraba "subtitle": los subtítulos de Servicios y Sobre no se mostraban.
const Section = ({ id, title, subtitle, banner, children }) => {
  // La franja de título es el encabezado principal de su página.
  const Heading = banner ? "h1" : "h2";

  return (
    <section id={id} className={banner ? "page-banner" : undefined}>
      <div className="container">
        <Heading className="section-title" data-reveal>{title}</Heading>
        {subtitle && <p className="section-subtitle muted" data-reveal>{subtitle}</p>}
        {children}
      </div>
    </section>
  );
};

export default Section;
