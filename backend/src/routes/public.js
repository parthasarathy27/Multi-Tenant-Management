import express from 'express';
import db from '../db/db.js';

const router = express.Router();

// 1. Fetch public list of organizations (to populate signup/selection dropdowns)
router.get('/organizations', async (req, res) => {
  try {
    const orgs = await db.getOrganizations();
    // Expose only safe fields
    const publicOrgs = orgs.map(org => ({
      id: org.id,
      name: org.name,
      slug: org.slug
    }));
    return res.json(publicOrgs);
  } catch (error) {
    console.error('Error fetching public organizations:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// 2. Check feature flag status (accessible by end users without auth)
router.post('/check-flag', async (req, res) => {
  const { organizationId, organizationSlug, featureKey } = req.body;

  if (!featureKey || !featureKey.trim()) {
    return res.status(400).json({ error: 'Feature key is required' });
  }

  if (!organizationId && !organizationSlug) {
    return res.status(400).json({ error: 'Organization ID or Slug is required' });
  }

  try {
    let orgId = organizationId;

    // Resolve organization ID from slug if slug was provided
    if (!orgId && organizationSlug) {
      const org = await db.getOrganizationBySlug(organizationSlug.trim());
      if (!org) {
        return res.status(404).json({ error: 'Organization not found' });
      }
      orgId = org.id;
    } else {
      const org = await db.getOrganizationById(orgId);
      if (!org) {
        return res.status(404).json({ error: 'Organization not found' });
      }
    }

    const flag = await db.getFeatureFlagByKey(orgId, featureKey.trim());

    return res.json({
      featureKey: featureKey.trim(),
      isEnabled: flag ? flag.isEnabled : false,
      exists: !!flag
    });
  } catch (error) {
    console.error('Error checking feature flag status:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
