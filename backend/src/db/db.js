import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_FILE = path.join(__dirname, '../../data.json');

class JsonDb {
  constructor() {
    this.data = {
      organizations: [],
      users: [],
      featureFlags: []
    };
    this.writePromise = Promise.resolve();
  }

  async init() {
    try {
      await fs.access(DB_FILE);
      const fileContent = await fs.readFile(DB_FILE, 'utf-8');
      this.data = JSON.parse(fileContent);
      // Ensure arrays exist
      this.data.organizations = this.data.organizations || [];
      this.data.users = this.data.users || [];
      this.data.featureFlags = this.data.featureFlags || [];
    } catch (error) {
      // File doesn't exist, create it with default data
      await this.save();
    }
  }

  async save() {
    // Queue writes to prevent concurrent file corruption
    this.writePromise = this.writePromise.then(async () => {
      try {
        await fs.writeFile(DB_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
      } catch (err) {
        console.error('Failed to write to DB file:', err);
      }
    });
    return this.writePromise;
  }

  // Organizations
  async getOrganizations() {
    return this.data.organizations;
  }

  async getOrganizationById(id) {
    return this.data.organizations.find(org => org.id === id);
  }

  async getOrganizationByName(name) {
    return this.data.organizations.find(org => org.name.toLowerCase() === name.toLowerCase());
  }

  async getOrganizationBySlug(slug) {
    return this.data.organizations.find(org => org.slug === slug);
  }

  async createOrganization(name, slug) {
    const newOrg = {
      id: crypto.randomUUID(),
      name,
      slug: slug.toLowerCase(),
      createdAt: new Date().toISOString()
    };
    this.data.organizations.push(newOrg);
    await this.save();
    return newOrg;
  }

  // Users
  async getUsers() {
    return this.data.users;
  }

  async getUserById(id) {
    return this.data.users.find(u => u.id === id);
  }

  async getUserByUsername(username) {
    return this.data.users.find(u => u.username.toLowerCase() === username.toLowerCase());
  }

  async createUser(username, passwordHash, organizationId) {
    const newUser = {
      id: crypto.randomUUID(),
      username,
      passwordHash,
      organizationId,
      role: 'org_admin',
      createdAt: new Date().toISOString()
    };
    this.data.users.push(newUser);
    await this.save();
    return newUser;
  }

  // Feature Flags
  async getFeatureFlags(organizationId) {
    return this.data.featureFlags.filter(f => f.organizationId === organizationId);
  }

  async getFeatureFlagById(id) {
    return this.data.featureFlags.find(f => f.id === id);
  }

  async getFeatureFlagByKey(organizationId, featureKey) {
    return this.data.featureFlags.find(f => f.organizationId === organizationId && f.featureKey === featureKey);
  }

  async createFeatureFlag(organizationId, featureKey, description, isEnabled = false) {
    const newFlag = {
      id: crypto.randomUUID(),
      organizationId,
      featureKey,
      description,
      isEnabled: !!isEnabled,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    this.data.featureFlags.push(newFlag);
    await this.save();
    return newFlag;
  }

  async updateFeatureFlag(id, updates) {
    const flagIndex = this.data.featureFlags.findIndex(f => f.id === id);
    if (flagIndex === -1) return null;

    const updatedFlag = {
      ...this.data.featureFlags[flagIndex],
      ...updates,
      updatedAt: new Date().toISOString()
    };

    // Ensure we don't overwrite id or organizationId
    updatedFlag.id = this.data.featureFlags[flagIndex].id;
    updatedFlag.organizationId = this.data.featureFlags[flagIndex].organizationId;

    this.data.featureFlags[flagIndex] = updatedFlag;
    await this.save();
    return updatedFlag;
  }

  async deleteFeatureFlag(id) {
    const index = this.data.featureFlags.findIndex(f => f.id === id);
    if (index === -1) return false;
    this.data.featureFlags.splice(index, 1);
    await this.save();
    return true;
  }
}

const db = new JsonDb();
await db.init();

export default db;
