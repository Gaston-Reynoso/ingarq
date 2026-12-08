import mongoose from "mongoose";

const ContactSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true },
    message: { type: String, required: true },
    // Estado de los emails: permite detectar consultas cuyo aviso no salió.
    adminNotified: { type: Boolean, default: false },
    autoreplySent: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export default mongoose.model("Contact", ContactSchema);
