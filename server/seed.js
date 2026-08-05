/**
 * Seed script -- populates the database with initial categories.
 *
 * Usage:  node seed.js
 *
 * Connects to MONGODB_URI from .env, or falls back to localhost.
 * Pass a custom URI:  node seed.js mongodb://127.0.0.1:36041/
 *                     node seed.js "mongodb+srv://..."
 */

const mongoose = require('mongoose');
const path = require('path');

// Load .env so MONGODB_URI is available
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

const Category = require('./src/models/Category');

const categories = [
  { name: 'Desserts',       slug: 'desserts',      description: 'Sweet treats and desserts',                order: 1 },
  { name: 'Jewellery',      slug: 'jewellery',     description: 'Handmade jewellery and accessories',       order: 2 },
  { name: 'Crochet',        slug: 'crochet',       description: 'Hand-crocheted items and gifts',            order: 3 },
  { name: 'Bakery & Bread', slug: 'bakery',        description: 'Fresh bread, cakes, pastries',              order: 4 },
  { name: 'Home Cooking',   slug: 'home-cooking',  description: 'Daily meals and special dishes',            order: 5 },
  { name: 'Handmade Crafts',slug: 'crafts',        description: 'Jewelry, decor, gifts',                     order: 6 },
  { name: 'Sewing & Tailoring',slug: 'sewing',     description: 'Custom clothing, alterations',              order: 7 },
  { name: 'Home & Decor',   slug: 'home-decor',    description: 'Candles, art, home accessories',            order: 8 },
  { name: 'Beauty & Care',  slug: 'beauty',        description: 'Soaps, skincare, handmade cosmetics',       order: 9 },
];

const uri = process.argv[2] || process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/hunar';

mongoose
  .connect(uri)
  .then(async () => {
    console.log(`Connected: ${mongoose.connection.host}/${mongoose.connection.db.databaseName}`);

    await Category.deleteMany({});
    const created = await Category.insertMany(categories);

    console.log(`Seeded ${created.length} categories:\n`);
    created.forEach((c) => console.log(`  [${c.order}] ${c.name}`));

    await mongoose.disconnect();
    console.log('\nDone.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Seed failed:', err.message);
    process.exit(1);
  });
