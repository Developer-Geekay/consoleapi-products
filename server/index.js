const express = require('express');
const path = require('path');
const fs = require('fs');
const cookieParser = require('cookie-parser');
const cors = require('cors');

const { connectToDatabase } = require('./lib/mongodb');
const Product = require('./models/Product');
const Principle = require('./models/Principle');
const PageVisit = require('./models/PageVisit');
const { initialProducts, initialPrinciples } = require('./seedData');

const app = express();
const PORT = process.env.PORT || 3000;
const COOKIE_NAME = "consoleapi_admin_session";
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "***REMOVED***";

app.use(cors());
app.use(express.json());
app.use(cookieParser());

// Serve static assets from public/ (robust path resolution for dev & production release)
const possiblePublicFolders = [
  path.join(__dirname, '../public'),
  path.join(__dirname, './public'),
  path.join(__dirname, 'public'),
  path.join(process.cwd(), 'public'),
];
const publicFolder = possiblePublicFolders.find((folder) => fs.existsSync(folder)) || path.join(__dirname, '../public');
app.use(express.static(publicFolder));

// Connect to MongoDB
connectToDatabase().catch((err) => {
  console.error("Initial MongoDB Connection Error:", err);
});

/* ==========================================
   ANALYTICS HELPER & SERVER MIDDLEWARE
   ========================================== */
function detectDeviceType(userAgent = '') {
  const ua = userAgent.toLowerCase();
  if (/bot|crawler|spider|crawling/i.test(ua)) return 'Bot';
  if (/ipad|tablet|playbook|silk/i.test(ua)) return 'Tablet';
  if (/mobile|iphone|ipod|android|blackberry|opera mini|iemobile|wpdesktop/i.test(ua)) return 'Mobile';
  return 'Desktop';
}

function detectBrowser(userAgent = '') {
  const ua = userAgent.toLowerCase();
  if (ua.includes('edg/')) return 'Edge';
  if (ua.includes('chrome') && !ua.includes('edg/')) return 'Chrome';
  if (ua.includes('safari') && !ua.includes('chrome')) return 'Safari';
  if (ua.includes('firefox')) return 'Firefox';
  return 'Other';
}

async function recordVisit({ path: visitPath, fullUrl, referrer, userAgent, ip }) {
  try {
    if (!visitPath || visitPath.startsWith('/api') || visitPath.includes('.')) {
      return;
    }
    await connectToDatabase();

    // Deduplication check: check if same IP visited same path within last 3 seconds
    const threeSecAgo = new Date(Date.now() - 3000);
    const existing = await PageVisit.findOne({
      ip,
      path: visitPath,
      timestamp: { $gte: threeSecAgo },
    });

    if (existing) return;

    const deviceType = detectDeviceType(userAgent);
    const browser = detectBrowser(userAgent);

    await PageVisit.create({
      path: visitPath,
      fullUrl: fullUrl || visitPath,
      referrer: referrer || '',
      userAgent: userAgent || '',
      ip: ip || '',
      deviceType,
      browser,
      timestamp: new Date(),
    });
  } catch (err) {
    console.error("Error recording page visit:", err.message);
  }
}

// Server-side page visit logger for direct HTML requests
app.use((req, res, next) => {
  if (req.method === 'GET' && !req.path.startsWith('/api')) {
    const ext = path.extname(req.path);
    if (!ext || ext === '.html') {
      const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '';
      recordVisit({
        path: req.path,
        fullUrl: req.originalUrl,
        referrer: req.headers['referer'] || req.headers['referrer'] || '',
        userAgent: req.headers['user-agent'] || '',
        ip: Array.isArray(clientIp) ? clientIp[0] : clientIp,
      });
    }
  }
  next();
});

// Dynamic rewrites for /app/:slug, /tools/:slug, /spec/:slug, /extensions/:slug
const handleSlugRewrite = (req, res, next) => {
  const slug = req.params.slug;
  const extensionIndexPath = path.join(publicFolder, 'extensions', slug, 'index.html');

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

// 8. ANALYTICS ENDPOINTS
app.post('/api/analytics/visit', async (req, res) => {
  try {
    const { path: visitPath, fullUrl, referrer } = req.body;
    const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '';

    await recordVisit({
      path: visitPath,
      fullUrl,
      referrer,
      userAgent: req.headers['user-agent'] || '',
      ip: Array.isArray(clientIp) ? clientIp[0] : clientIp,
    });

    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/admin/analytics', async (req, res) => {
  try {
    await connectToDatabase();

    const totalVisits = await PageVisit.countDocuments();
    const uniqueVisitorsArray = await PageVisit.distinct('ip');
    const uniqueVisitors = uniqueVisitorsArray.filter(Boolean).length || (totalVisits > 0 ? 1 : 0);

    const past24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const todayVisits = await PageVisit.countDocuments({ timestamp: { $gte: past24h } });

    // Top Pages
    const topPagesAgg = await PageVisit.aggregate([
      { $group: { _id: "$path", count: { $sum: 1 }, lastVisited: { $max: "$timestamp" } } },
      { $sort: { count: -1 } },
      { $limit: 15 }
    ]);

    const topPages = topPagesAgg.map((item) => ({
      path: item._id,
      count: item.count,
      percentage: totalVisits > 0 ? Math.round((item.count / totalVisits) * 100) : 0,
      lastVisited: item.lastVisited,
    }));

    // Device breakdown
    const deviceAgg = await PageVisit.aggregate([
      { $group: { _id: "$deviceType", count: { $sum: 1 } } }
    ]);
    const deviceBreakdown = {
      Desktop: 0,
      Mobile: 0,
      Tablet: 0,
      Bot: 0,
    };
    deviceAgg.forEach((d) => {
      if (d._id && deviceBreakdown.hasOwnProperty(d._id)) {
        deviceBreakdown[d._id] = d.count;
      }
    });

    // Recent 25 visits
    const recentVisits = await PageVisit.find({})
      .sort({ timestamp: -1 })
      .limit(25)
      .select('path referrer deviceType browser ip timestamp');

    return res.json({
      success: true,
      data: {
        totalVisits,
        uniqueVisitors,
        todayVisits,
        topPages,
        deviceBreakdown,
        recentVisits,
      },
    });
  } catch (error) {
    console.error("GET /api/admin/analytics Error:", error);
    return res.status(500).json({ success: false, error: error.message });
  }
});

app.delete('/api/admin/analytics', async (req, res) => {
  try {
    await connectToDatabase();
    await PageVisit.deleteMany({});
    return res.json({ success: true, message: "Analytics data cleared successfully" });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

/* ==========================================
   ANGULAR SPA CLIENT SERVING
   ========================================== */
const possibleDistFolders = [
  path.join(__dirname, '../dist/consoleapi-products/browser'),
  path.join(__dirname, '../dist/consoleapi-products'),
  path.join(__dirname, './dist/consoleapi-products/browser'),
  path.join(__dirname, 'dist/consoleapi-products/browser'),
  path.join(process.cwd(), 'dist/consoleapi-products/browser'),
  path.join(process.cwd(), 'client'),
  path.join(__dirname, '../client'),
  path.join(__dirname, 'client'),
  __dirname,
  process.cwd(),
];

let angularDistFolder = null;
for (const folder of possibleDistFolders) {
  const spaIndex = path.join(folder, 'index.html');
  if (fs.existsSync(spaIndex) && folder !== publicFolder) {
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
