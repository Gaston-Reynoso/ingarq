import "./Card.css";

// Antes ignoraba className: los estilos .stat, .area, .cta-card, etc. nunca se aplicaban.
export default function Card({ children, className = "", ...props }) {
  return (
    <div className={`ui-card ${className}`.trim()} {...props}>
      {children}
    </div>
  );
}
