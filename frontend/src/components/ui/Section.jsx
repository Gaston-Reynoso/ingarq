// Antes ignoraba "subtitle": los subtítulos de Servicios y Sobre no se mostraban.
const Section = ({ id, title, subtitle, children }) => {
  return (
    <section id={id}>
      <div className="container">
        <h2 className="section-title">{title}</h2>
        {subtitle && <p className="section-subtitle muted">{subtitle}</p>}
        {children}
      </div>
    </section>
  );
};

export default Section;
