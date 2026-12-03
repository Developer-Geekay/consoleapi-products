const mongoose = require('mongoose');

const HEX_COLOR = /^#[0-9a-fA-F]{3,8}$/;

const SpecSchema = new mongoose.Schema(
  {
    k: { type: String, trim: true, maxlength: 40, default: "" },
    v: { type: String, trim: true, maxlength: 60, default: "" },
  },
  { _id: false }
);

// Appearance of the product card on the public site (edited in the backoffice).
const CardSchema = new mongoose.Schema(
  {
    code: { type: String, trim: true, maxlength: 24, default: "" },
    icon: { type: String, enum: ["server", "layers", "shield", "orb", "play", "clock"], default: "server" },
    accent: { type: String, match: HEX_COLOR, default: "#5ee7ff" },
    frame: { type: String, enum: ["panel", "glass", "wire", "console"], default: "panel" },
    fx: { type: String, enum: ["sweep", "glow", "none"], default: "sweep" },
    grid: { type: Boolean, default: true },
    showSpecs: { type: Boolean, default: true },
    specs: { type: [SpecSchema], default: [] },
    showMaturity: { type: Boolean, default: true },
    maturity: { type: Number, min: 0, max: 5, default: 3 },
  },
  { _id: false }
);

// Content of the product's own page (/products/:slug). Every part is optional.
const DetailSchema = new mongoose.Schema(
  {
    headline: { type: String, trim: true, maxlength: 140, default: "" },
    headlineAccent: { type: String, trim: true, maxlength: 80, default: "" },
    lead: { type: String, trim: true, maxlength: 600, default: "" },
    facts: { type: [SpecSchema], default: [] },
    image: { type: String, trim: true, maxlength: 500, default: "" },
    modules: {
      type: [
        new mongoose.Schema(
          {
            title: { type: String, trim: true, maxlength: 80, default: "" },
            description: { type: String, trim: true, maxlength: 300, default: "" },
            items: { type: [String], default: [] },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    steps: {
      type: [
        new mongoose.Schema(
          {
            title: { type: String, trim: true, maxlength: 80, default: "" },
            description: { type: String, trim: true, maxlength: 300, default: "" },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    log: { type: [String], default: [] },
  },
  { _id: false }
);

const ProductSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true },
    description: { type: String, required: true },
    category: { type: String, required: true, default: "all" },
    status: { type: String, required: true, default: "Live" },
    statusKind: { type: String, enum: ["live", "beta", "pipeline"], default: "live" },
    iconSvg: { type: String, default: "" },
    iconPath: { type: String, default: "" },
    tags: [{ type: String }],
    keywords: [{ type: String }],
    platformMeta: { type: String, default: "" },
    link: { type: String, default: "#" },
    linkText: { type: String, default: "Explore Product" },
    // Legacy theme class: only used as the fallback look when `card` is not set.
    cardStyleClass: { type: String, default: "card-hostpanel" },
    card: { type: CardSchema, default: undefined },
    detail: { type: DetailSchema, default: undefined },
    // isFeatured doubles as "visible on the public site".
    isFeatured: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Product || mongoose.model("Product", ProductSchema);
