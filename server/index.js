const express = require('express');
const path = require('path');
const fs = require('fs');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const mongoose = require('mongoose');

const { connectToDatabase } = require('./lib/mongodb');
const Product = require('./models/Product');
const Principle = require('./models/Principle');
const PageVisit = require('./models/PageVisit');
const {
  SESSION_TTL_MS,
  SECRET_IS_EPHEMERAL,
  safeEqual,
  createSessionToken,
  verifySessionToken,
  visitorHash,
} = require('./lib/session');

const app = express();
const PORT = process.env.PORT || 3000;
const COOKIE_NAME = "consoleapi_admin_session";
// Credentials come from the environment only. With no ADMIN_PASSWORD the admin login stays disabled.
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";

if (!ADMIN_PASSWORD) {
  console.warn("ADMIN_PASSWORD is not set: the backoffice login is disabled until it is configured.");
}
if (SECRET_IS_EPHEMERAL) {
  console.warn("SESSION_SECRET is not set: using a random secret, so admin sessions end when the server restarts.");
}

function isAdminRequest(req) {
  return verifySessionToken(req.cookies[COOKIE_NAME]);
}

function requireAdmin(req, res, next) {
  if (isAdminRequest(req)) return next();
  return res.status(401).json({ success: false, error: "Authentication required" });
}

// Naive in-memory throttle for login attempts: 10 failures per 15 minutes per client address.
const loginFailures = new Map();
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_FAILURES = 10;

function loginThrottled(ip) {
  const entry = loginFailures.get(ip);
  if (!entry || Date.now() - entry.first > LOGIN_WINDOW_MS) return false;
  return entry.count >= LOGIN_MAX_FAILURES;
}

function recordLoginFailure(ip) {
  const entry = loginFailures.get(ip);
  if (!entry || Date.now() - entry.first > LOGIN_WINDOW_MS) {
    loginFailures.set(ip, { first: Date.now(), count: 1 });
  } else {
    entry.count += 1;
  }
}

// Behind a reverse proxy set TRUST_PROXY=1 so req.ip / req.secure reflect the real client.
if (process.env.TRUST_PROXY) {
  app.set('trust proxy', Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);
}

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

// Page views are recorded first-party by POST /api/analytics/visit (see the ANALYTICS section below)
// and read back in the backoffice. No third-party analytics service is involved.

/* ==========================================
   API ENDPOINTS
   ========================================== */

// 1. GET /api/products
app.get('/api/products', async (req, res) => {
  try {
    await connectToDatabase();

    const { category, q, search } = req.query;
    const query = q || search;
    const filter = {};

    // Hidden products (isFeatured === false) are drafts: only the backoffice may list them.
    const includeHidden = req.query.includeHidden === "true" && isAdminRequest(req);
    const visibility = includeHidden ? {} : { isFeatured: { $ne: false } };
    Object.assign(filter, visibility);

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

    const allProducts = await Product.find(visibility);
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
app.post('/api/products', requireAdmin, async (req, res) => {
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
    // A slug is not a valid ObjectId, so only query _id when the value could be one.
    const match = mongoose.isValidObjectId(id) ? { $or: [{ _id: id }, { slug: id }] } : { slug: id };
    const product = await Product.findOne(match);
    // Drafts (isFeatured === false) are only visible to an admin session.
    if (!product || (product.isFeatured === false && !isAdminRequest(req))) {
      return res.status(404).json({ success: false, error: "Product not found" });
    }
    return res.json({ success: true, data: product });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

// 4. PUT /api/products/:id
app.put('/api/products/:id', requireAdmin, async (req, res) => {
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
app.delete('/api/products/:id', requireAdmin, async (req, res) => {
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


// 7. AUTH ENDPOINTS
app.get('/api/admin/auth', (req, res) => {
  if (isAdminRequest(req)) {
    return res.json({ authenticated: true });
  }
  return res.status(401).json({ authenticated: false });
});

app.post('/api/admin/auth', (req, res) => {
  if (!ADMIN_PASSWORD) {
    return res.status(503).json({ success: false, error: "Admin login is not configured on this server" });
  }
  if (loginThrottled(req.ip)) {
    return res.status(429).json({ success: false, error: "Too many attempts. Try again later." });
  }

  const { username, password } = req.body || {};
  const valid =
    typeof username === 'string' &&
    typeof password === 'string' &&
    safeEqual(username, ADMIN_USERNAME) &&
    safeEqual(password, ADMIN_PASSWORD);

  if (!valid) {
    recordLoginFailure(req.ip);
    return res.status(401).json({ success: false, error: "Invalid username or password" });
  }

  res.cookie(COOKIE_NAME, createSessionToken(username), {
    httpOnly: true,
    // Behind a TLS-terminating proxy (set TRUST_PROXY) the cookie is only sent over HTTPS.
    secure: req.secure,
    sameSite: "lax",
    maxAge: SESSION_TTL_MS,
  });
  return res.json({ success: true, message: "Authenticated" });
});

app.delete('/api/admin/auth', (req, res) => {
  res.clearCookie(COOKIE_NAME);
  return res.json({ success: true, message: "Logged out" });
});

// 8. ANALYTICS (first-party and privacy-friendly: no cookies, no IP addresses stored)
const TRACK_SKIP = /^\/(api|admin)(\/|$)/;
const clip = (value, max = 80) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

function referrerHost(value) {
  try {
    return new URL(value).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

app.post('/api/analytics/visit', async (req, res) => {
  try {
    const body = req.body || {};
    const visitPath = clip(typeof body.path === 'string' ? body.path.split(/[?#]/)[0] : '', 200);
    const userAgent = req.get('user-agent') || '';
    const deviceType = detectDeviceType(userAgent);

    const skip =
      !visitPath.startsWith('/') ||
      TRACK_SKIP.test(visitPath) ||
      /\.[a-z0-9]{2,5}$/i.test(visitPath) ||
      deviceType === 'Bot';
    if (skip) return res.status(204).end();

    await connectToDatabase();
    const now = new Date();
    const day = now.toISOString().slice(0, 10);
    const visitorId = visitorHash(req.ip, userAgent, day);

    // Ignore a repeat of the same page by the same visitor within 3 seconds (reloads, double fires).
    const repeat = await PageVisit.exists({
      visitorId,
      path: visitPath,
      timestamp: { $gte: new Date(now.getTime() - 3000) },
    });
    if (!repeat) {
      const referrer = referrerHost(body.referrer);
      await PageVisit.create({
        path: visitPath,
        referrer: referrer && referrer !== req.hostname ? referrer : '',
        utmSource: clip(body.utm_source),
        utmMedium: clip(body.utm_medium),
        utmCampaign: clip(body.utm_campaign),
        deviceType,
        browser: detectBrowser(userAgent),
        visitorId,
        day,
        timestamp: now,
      });
    }
    return res.status(204).end();
  } catch (error) {
    console.error("POST /api/analytics/visit Error:", error.message);
    return res.status(204).end(); // tracking must never break the page
  }
});

app.get('/api/admin/analytics', requireAdmin, async (req, res) => {
  try {
    await connectToDatabase();
    const days = Math.min(Math.max(parseInt(req.query.days, 10) || 30, 1), 365);
    const dayMs = 24 * 60 * 60 * 1000;
    const today = new Date().toISOString().slice(0, 10);
    const sinceDay = new Date(Date.now() - (days - 1) * dayMs).toISOString().slice(0, 10);
    const match = { $match: { day: { $gte: sinceDay } } };
    const top = (field, limit = 8) => [
      match,
      { $group: { _id: field, views: { $sum: 1 } } },
      { $sort: { views: -1 } },
      { $limit: limit },
    ];

    const [daily, pages, sources, devices, browsers] = await Promise.all([
      PageVisit.aggregate([
        match,
        { $group: { _id: '$day', views: { $sum: 1 }, visitors: { $addToSet: '$visitorId' } } },
        { $project: { views: 1, visitors: { $size: '$visitors' } } },
      ]),
      PageVisit.aggregate(top('$path', 10)),
      PageVisit.aggregate([
        match,
        {
          $addFields: {
            source: {
              $cond: [{ $ne: ['$utmSource', ''] }, '$utmSource', { $cond: [{ $ne: ['$referrer', ''] }, '$referrer', 'Direct'] }],
            },
          },
        },
        { $group: { _id: '$source', views: { $sum: 1 } } },
        { $sort: { views: -1 } },
        { $limit: 8 },
      ]),
      PageVisit.aggregate(top('$deviceType', 4)),
      PageVisit.aggregate(top('$browser', 6)),
    ]);

    // One entry per day in the range, zero-filled, so the chart has no gaps.
    const byDay = new Map(daily.map((d) => [d._id, d]));
    const series = Array.from({ length: days }, (_, i) => {
      const date = new Date(Date.now() - (days - 1 - i) * dayMs).toISOString().slice(0, 10);
      const entry = byDay.get(date);
      return { date, views: entry ? entry.views : 0, visitors: entry ? entry.visitors : 0 };
    });

    return res.json({
      success: true,
      data: {
        days,
        views: series.reduce((sum, d) => sum + d.views, 0),
        // Visitor ids rotate daily, so this is the sum of each day's unique visitors.
        visitors: series.reduce((sum, d) => sum + d.visitors, 0),
        todayViews: (byDay.get(today) || { views: 0 }).views,
        series,
        topPages: pages.map((p) => ({ path: p._id, views: p.views })),
        sources: sources.map((s) => ({ source: s._id, views: s.views })),
        devices: Object.fromEntries(devices.map((d) => [d._id, d.views])),
        browsers: browsers.map((b) => ({ name: b._id, views: b.views })),
      },
    });
  } catch (error) {
    console.error("GET /api/admin/analytics Error:", error);
    return res.status(500).json({ success: false, error: "Failed to load analytics" });
  }
});

app.delete('/api/admin/analytics', requireAdmin, async (req, res) => {
  try {
    await connectToDatabase();
    await PageVisit.deleteMany({});
    return res.json({ success: true });
  } catch (error) {
    return res.status(500).json({ success: false, error: "Failed to clear analytics" });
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
