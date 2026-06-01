FROM node:20-alpine

# Set working directory
WORKDIR /app

# Set default environment variables
ENV PORT=5000
ENV JWT_SECRET=multi_tenant_feature_flag_secret_token_2026
ENV SUPER_ADMIN_USERNAME=superadmin
ENV SUPER_ADMIN_PASSWORD=supersecure123

# Copy root package files
COPY package*.json ./

# Copy backend package files
COPY backend/package*.json ./backend/

# Install root dependencies
RUN npm install

# Install backend dependencies
RUN cd backend && npm install

# Copy the rest of the application files
COPY . .

# Expose the API server and frontend portals
# 5000: Backend API
# 3001: Super Admin Portal
# 3002: Org Admin Portal
# 3003: End User Portal
EXPOSE 5000 3001 3002 3003

# Start the application
CMD ["npm", "start"]
