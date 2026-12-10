// Antes ignoraba "subtitle": los subtítulos de Servicios y Sobre no se mostraban.
const Section = ({ id, title, subtitle, banner, children }) => {
  return (
    <section id={id} className={banner ? "page-banner" : undefined}>
      <div className="container">
        <h2 className="section-title" data-reveal>{title}</h2>
        {subtitle && <p className="section-subtitle muted" data-reveal>{subtitle}</p>}
        {children}
      </div>
    </section>
  );
};

export default Section;
