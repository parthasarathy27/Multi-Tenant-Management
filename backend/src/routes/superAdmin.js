import express from 'express';
import jwt from 'jsonwebtoken';
import db from '../db/db.js';
import { JWT_SECRET, SUPER_ADMIN_USERNAME, SUPER_ADMIN_PASSWORD } from '../config/config.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = express.Router();

// Helper to generate a slug from the name
const generateSlug = (name) => {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

// 1. Super Admin Login
router.post('/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  if (username === SUPER_ADMIN_USERNAME && password === SUPER_ADMIN_PASSWORD) {
    const token = jwt.sign(
      { role: 'super_admin', username: SUPER_ADMIN_USERNAME },
      JWT_SECRET,
      { expiresIn: '24h' }
    );
    return res.json({ token, role: 'super_admin' });
  }

  return res.status(401).json({ error: 'Invalid super admin credentials' });
});

// 2. Create Organization (requires Super Admin authentication)
router.post('/organizations', authenticateToken, requireRole('super_admin'), async (req, res) => {
  const { name } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Organization name is required' });
  }

  const trimmedName = name.trim();
  const slug = generateSlug(trimmedName);

  if (!slug) {
    return res.status(400).json({ error: 'Invalid organization name' });
  }

  try {
    // Check if name or slug already exists
    const existingByName = await db.getOrganizationByName(trimmedName);
    const existingBySlug = await db.getOrganizationBySlug(slug);

    if (existingByName || existingBySlug) {
      return res.status(400).json({ error: 'Organization name already exists' });
    }

    const org = await db.createOrganization(trimmedName, slug);
    return res.status(201).json(org);
  } catch (error) {
    console.error('Error creating organization:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// 3. View list of organizations (requires Super Admin authentication)
router.get('/organizations', authenticateToken, requireRole('super_admin'), async (req, res) => {
  try {
    const orgs = await db.getOrganizations();
    return res.json(orgs);
  } catch (error) {
    console.error('Error fetching organizations:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
