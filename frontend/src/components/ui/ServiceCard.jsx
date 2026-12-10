import Card from "./Card";

// Acepta "text" (lo que pasa Home) o "description". Antes solo leía
// "description" y las tarjetas de la home salían sin texto.
const ServiceCard = ({ title, text, description, icon: Icon }) => {
  return (
    <Card className="service-card" data-reveal>
      <div className="service-icon">
        <Icon size={32} aria-hidden="true" />
      </div>

      <h3>{title}</h3>

      <p className="muted">{text ?? description}</p>
    </Card>
  );
};

export default ServiceCard;
