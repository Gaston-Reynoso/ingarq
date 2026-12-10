import { Link } from "react-router-dom";
import Button from "../components/ui/Button";
import "./NotFound.css";

const NotFound = () => (
  <section className="not-found">
    <h1>Página no encontrada</h1>
    <p className="muted">La dirección que buscás no existe o cambió de lugar.</p>
    <div className="not-found-actions">
      <Button as={Link} to="/">
        Volver al inicio
      </Button>
      <Button variant="ghost" as={Link} to="/contacto">
        Contactanos
      </Button>
    </div>
  </section>
);

export default NotFound;
