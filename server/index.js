const express = require('express');
const path = require('path');
const fs = require('fs');
const cookieParser = require('cookie-parser');
const cors = require('cors');

const { connectToDatabase } = require('./lib/mongodb');
const Product = require('./models/Product');
const Principle = require('./models/Principle');
const { initialProducts, initialPrinciples } = require('./seedData');

const app = express();
const PORT = process.env.PORT || 3000;
const COOKIE_NAME = "consoleapi_admin_session";
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "***REMOVED***";

app.use(cors());
app.use(express.json());
app.use(cookieParser());

// Serve static assets from public/
app.use(express.static(path.join(__dirname, '../public')));

// Connect to MongoDB
connectToDatabase().catch((err) => {
  console.error("Initial MongoDB Connection Error:", err);
});

// Dynamic rewrites for /app/:slug, /tools/:slug, /spec/:slug, /extensions/:slug
const handleSlugRewrite = (req, res, next) => {
  const slug = req.params.slug;
  const extensionIndexPath = path.join(__dirname, '../public/extensions', slug, 'index.html');

  if (fs.existsSync(extensionIndexPath)) {
    return res.sendFile(extensionIndexPath);
  }
  next();
};

app.get('/app/:slug', handleSlugRewrite);
app.get('/app/:slug/*', handleSlugRewrite);
app.get('/tools/:slug', handleSlugRewrite);
app.get('/tools/:slug/*', handleSlugRewrite);
app.get('/spec/:slug', handleSlugRewrite);
app.get('/spec/:slug/*', handleSlugRewrite);
app.get('/extensions/:slug', handleSlugRewrite);
app.get('/extensions/:slug/*', handleSlugRewrite);

/* ==========================================
   API ENDPOINTS
   ========================================== */

// 1. GET /api/products
app.get('/api/products', async (req, res) => {
  try {
    await connectToDatabase();

    // Auto-seed if database is empty
    const count = await Product.countDocuments();
    if (count === 0) {
      console.log("Database empty. Auto-seeding initial products...");
      await Product.insertMany(initialProducts);
      await Principle.insertMany(initialPrinciples);
    }

    const { category, q, search } = req.query;
    const query = q || search;
    const filter = {};

    if (category && category !== "all") {
      filter.$or = [{ category: category }, { category: "all" }];
    }

    if (query) {
      const searchRegex = new RegExp(query, "i");
      filter.$and = filter.$and || [];
      filter.$and.push({
        $or: [
          { title: searchRegex },
          { description: searchRegex },
          { tags: searchRegex },
          { keywords: searchRegex },
        ],
      });
    }

    const products = await Product.find(filter).sort({ order: 1, createdAt: -1 });

    const allProducts = await Product.find({});
    const counts = {
      all: allProducts.length,
      extension: allProducts.filter((p) => p.category === "extension").length,
      cloud: allProducts.filter((p) => p.category === "cloud").length,
      ai: allProducts.filter((p) => p.category === "ai").length,
    };

    const principles = await Principle.find({}).sort({ order: 1 });

    return res.json({
      success: true,
      data: products,
      counts,
      principles,
    });
  } catch (error) {
    console.error("GET /api/products Error:", error);
    return res.status(500).json({ success: false, error: error.message || "Failed to fetch products" });
  }
});

// 2. POST /api/products
app.post('/api/products', async (req, res) => {
  try {
    await connectToDatabase();
    const body = req.body;

    if (!body.title || !body.description) {
      return res.status(400).json({ success: false, error: "Title and description are required" });
    }

    const slug =
      body.slug ||
      body.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)+/g, "");

    const newProduct = await Product.create({
      ...body,
      slug,
    });

    return res.status(201).json({ success: true, data: newProduct });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

// 3. GET /api/products/:id
app.get('/api/products/:id', async (req, res) => {
  try {
    await connectToDatabase();
    const { id } = req.params;
    const product = await Product.findOne({ $or: [{ _id: id }, { slug: id }] });
    if (!product) return res.status(404).json({ success: false, error: "Product not found" });
    return res.json({ success: true, data: product });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

// 4. PUT /api/products/:id
app.put('/api/products/:id', async (req, res) => {
  try {
    await connectToDatabase();
    const { id } = req.params;
    const updatedProduct = await Product.findByIdAndUpdate(id, req.body, { new: true, runValidators: true });
    if (!updatedProduct) return res.status(404).json({ success: false, error: "Product not found" });
    return res.json({ success: true, data: updatedProduct });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

// 5. DELETE /api/products/:id
app.delete('/api/products/:id', async (req, res) => {
  try {
    await connectToDatabase();
    const { id } = req.params;
    const deletedProduct = await Product.findByIdAndDelete(id);
    if (!deletedProduct) return res.status(404).json({ success: false, error: "Product not found" });
    return res.json({ success: true, message: "Product deleted" });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

// 6. POST /api/seed
app.post('/api/seed', async (req, res) => {
  try {
    await connectToDatabase();
    await Product.deleteMany({});
    await Principle.deleteMany({});
    const products = await Product.insertMany(initialProducts);
    const principles = await Principle.insertMany(initialPrinciples);
    return res.json({ success: true, message: "Seeded successfully", productsCount: products.length });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

// 7. AUTH ENDPOINTS
app.get('/api/admin/auth', (req, res) => {
  const token = req.cookies[COOKIE_NAME];
  if (token === "authenticated_admin_session_valid") {
    return res.json({ authenticated: true });
  }
  return res.status(401).json({ authenticated: false });
});

app.post('/api/admin/auth', (req, res) => {
  const { username, password } = req.body;
  if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
    res.cookie(COOKIE_NAME, "authenticated_admin_session_valid", {
      httpOnly: true,
      secure: false,
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7 * 1000,
    });
    return res.json({ success: true, message: "Authenticated" });
  }
  return res.status(401).json({ success: false, error: "Invalid username or password" });
});

app.delete('/api/admin/auth', (req, res) => {
  res.clearCookie(COOKIE_NAME);
  return res.json({ success: true, message: "Logged out" });
});

/* ==========================================
   ANGULAR SPA CLIENT SERVING
   ========================================== */
const possibleDistFolders = [
  path.join(__dirname, '../dist/consoleapi-products/browser'),
  path.join(__dirname, '../dist/consoleapi-products')
];

let angularDistFolder = null;
for (const folder of possibleDistFolders) {
  if (fs.existsSync(path.join(folder, 'index.html'))) {
    angularDistFolder = folder;
    break;
  }
}

if (angularDistFolder) {
  app.use(express.static(angularDistFolder));
  app.get('*', (req, res) => {
    res.sendFile(path.join(angularDistFolder, 'index.html'));
  });
} else {
  app.get('*', (req, res) => {
    res.send(`
      <!DOCTYPE html>
      <html>
      <head><title>ConsoleAPI Server Running</title></head>
      <body style="font-family:sans-serif; background:#090d16; color:#fff; padding:40px; text-align:center;">
        <h2>ConsoleAPI Server API Active</h2>
        <p>Express Backend Server Connected to MongoDB. Build the Angular app with "npm run build" to serve the SPA.</p>
        <p><a href="/api/products" style="color:#38bdf8;">View /api/products</a></p>
      </body>
      </html>
    `);
  });
}

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
