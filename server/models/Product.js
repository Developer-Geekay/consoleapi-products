const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true },
    description: { type: String, required: true },
    category: { type: String, required: true, default: "all" },
    status: { type: String, required: true, default: "Live" },
    iconSvg: { type: String, default: "" },
    iconPath: { type: String, default: "" },
    tags: [{ type: String }],
    keywords: [{ type: String }],
    platformMeta: { type: String, default: "" },
    link: { type: String, default: "#" },
    linkText: { type: String, default: "Explore Product" },
    cardStyleClass: { type: String, default: "card-hostpanel" },
    isFeatured: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Product || mongoose.model("Product", ProductSchema);
