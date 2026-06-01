import express from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import db from '../db/db.js';
import { JWT_SECRET } from '../config/config.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = express.Router();

// 1. Org Admin Signup
router.post('/signup', async (req, res) => {
  const { username, password, organizationId } = req.body;

  if (!username || !password || !organizationId) {
    return res.status(400).json({ error: 'Username, password, and organizationId are required' });
  }

  const trimmedUsername = username.trim();
  if (trimmedUsername.length < 3) {
    return res.status(400).json({ error: 'Username must be at least 3 characters long' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long' });
  }

  try {
    // Verify organization exists
    const organization = await db.getOrganizationById(organizationId);
    if (!organization) {
      return res.status(404).json({ error: 'Organization not found' });
    }

    // Check if user already exists
    const existingUser = await db.getUserByUsername(trimmedUsername);
    if (existingUser) {
      return res.status(400).json({ error: 'Username is already taken' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create user
    const newUser = await db.createUser(trimmedUsername, passwordHash, organizationId);
    
    // Auto-login on signup by returning token
    const token = jwt.sign(
      { id: newUser.id, username: newUser.username, role: newUser.role, organizationId: newUser.organizationId },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    return res.status(201).json({
      message: 'Signup successful',
      token,
      user: {
        id: newUser.id,
        username: newUser.username,
        role: newUser.role,
        organizationId: newUser.organizationId,
        organizationName: organization.name
      }
    });
  } catch (error) {
    console.error('Error during Org Admin signup:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// 2. Org Admin Login
router.post('/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  try {
    const user = await db.getUserByUsername(username);
    if (!user) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const isValidPassword = await bcrypt.compare(password, user.passwordHash);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const org = await db.getOrganizationById(user.organizationId);

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role, organizationId: user.organizationId },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    return res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        organizationId: user.organizationId,
        organizationName: org ? org.name : 'Unknown'
      }
    });
  } catch (error) {
    console.error('Error during Org Admin login:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Enforce auth middleware for all feature flag CRUD routes
router.use(authenticateToken, requireRole('org_admin'));

// 3. Get all feature flags for current admin's organization
router.get('/flags', async (req, res) => {
  const orgId = req.user.organizationId;
  try {
    const flags = await db.getFeatureFlags(orgId);
    return res.json(flags);
  } catch (error) {
    console.error('Error fetching feature flags:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// 4. Create feature flag
router.post('/flags', async (req, res) => {
  const orgId = req.user.organizationId;
  const { featureKey, description, isEnabled } = req.body;

  if (!featureKey || !featureKey.trim()) {
    return res.status(400).json({ error: 'Feature key is required' });
  }

  // Validate format (alphanumeric, underscores, hyphens)
  const keyRegex = /^[a-zA-Z0-9_-]+$/;
  const trimmedKey = featureKey.trim();
  if (!keyRegex.test(trimmedKey)) {
    return res.status(400).json({ error: 'Feature key must only contain alphanumeric characters, hyphens, or underscores' });
  }

  try {
    // Check if key already exists in this organization
    const existingFlag = await db.getFeatureFlagByKey(orgId, trimmedKey);
    if (existingFlag) {
      return res.status(400).json({ error: `Feature key "${trimmedKey}" already exists in this organization` });
    }

    const newFlag = await db.createFeatureFlag(orgId, trimmedKey, description, isEnabled);
    return res.status(201).json(newFlag);
  } catch (error) {
    console.error('Error creating feature flag:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// 5. Update feature flag (Enable/Disable / Edit Description)
router.put('/flags/:id', async (req, res) => {
  const orgId = req.user.organizationId;
  const { id } = req.params;
  const { description, isEnabled } = req.body;

  try {
    const flag = await db.getFeatureFlagById(id);
    if (!flag) {
      return res.status(404).json({ error: 'Feature flag not found' });
    }

    // Scoping check: must belong to the user's organization
    if (flag.organizationId !== orgId) {
      return res.status(403).json({ error: 'Forbidden: You do not own this feature flag' });
    }

    const updates = {};
    if (description !== undefined) updates.description = description;
    if (isEnabled !== undefined) updates.isEnabled = !!isEnabled;

    const updatedFlag = await db.updateFeatureFlag(id, updates);
    return res.json(updatedFlag);
  } catch (error) {
    console.error('Error updating feature flag:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// 6. Delete feature flag
router.delete('/flags/:id', async (req, res) => {
  const orgId = req.user.organizationId;
  const { id } = req.params;

  try {
    const flag = await db.getFeatureFlagById(id);
    if (!flag) {
      return res.status(404).json({ error: 'Feature flag not found' });
    }

    // Scoping check
    if (flag.organizationId !== orgId) {
      return res.status(403).json({ error: 'Forbidden: You do not own this feature flag' });
    }

    await db.deleteFeatureFlag(id);
    return res.json({ message: 'Feature flag deleted successfully', id });
  } catch (error) {
    console.error('Error deleting feature flag:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
