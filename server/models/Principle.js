const mongoose = require('mongoose');

const PrincipleSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, required: true },
    iconSvg: { type: String, required: true },
    iconColor: { type: String, default: "#38bdf8" },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Principle || mongoose.model("Principle", PrincipleSchema);
