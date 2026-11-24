# TRIVENA Admin Console — Production Deployment Guide

## Table of Contents
- [1. Deployment Architecture Options](#1-deployment-architecture-options)
- [2. Pre-Deployment Build Checklist](#2-pre-deployment-build-checklist)
- [3. Option A: Full-Stack Node.js Production Server](#3-option-a-full-stack-nodejs-production-server)
- [4. Option B: AWS S3 + CloudFront + Lambda (Serverless)](#4-option-b-aws-s3--cloudfront--lambda-serverless)
- [5. Option C: Docker Containerization](#5-option-c-docker-containerization)
- [6. Production Environment Variables Checklist](#6-production-environment-variables-checklist)
- [7. Web Server Configuration (Nginx / Caddy)](#7-web-server-configuration-nginx--caddy)
- [8. Performance Tuning & Asset Caching](#8-performance-tuning--asset-caching)
- [9. Production Health Checks & CloudWatch Monitoring](#9-production-health-checks--cloudwatch-monitoring)
- [10. Post-Launch Verification Checklist](#10-post-launch-verification-checklist)

---

## 1. Deployment Architecture Options

The TRIVENA Admin Console consists of a compiled React 19 single-page application (SPA) and a lightweight Node.js API router executing AWS SDK v3 DynamoDB commands.

Three deployment architectures are supported:

```mermaid
graph TD
    subgraph ArchitectureA [Option A: Node.js Monolith / VM]
        VMServer[Ubuntu VM / EC2 / DigitalOcean]
        VMServer --> NodeApp[Node.js Server: Express + Static dist/]
        NodeApp --> AWSCloud1[AWS DynamoDB: ap-south-1]
    end

    subgraph ArchitectureB [Option B: Serverless Cloud Native]
        CloudFront[AWS CloudFront CDN]
        S3Bucket[Amazon S3: Static dist/]
        APIGateway[Amazon API Gateway /api/dynamo/*]
        Lambda[AWS Lambda Router Node.js 20]
        CloudFront --> S3Bucket
        CloudFront --> APIGateway --> Lambda --> AWSCloud2[AWS DynamoDB: ap-south-1]
    end

    subgraph ArchitectureC [Option C: Docker Container]
        DockerEngine[Docker Engine / AWS ECS]
        DockerEngine --> TrivenaContainer[trivena:latest]
        TrivenaContainer --> AWSCloud3[AWS DynamoDB: ap-south-1]
    end
```

---

## 2. Pre-Deployment Build Checklist

Before creating a release:
1. Ensure all verification tests pass:
   ```bash
   node tests/run-tests.mjs
   ```
2. Compile and type-check the production bundle:
   ```bash
   npm run build
   ```
3. Inspect the compiled output in `dist/`:
   - `dist/index.html` exists.
   - `dist/assets/index-[hash].js` and `dist/assets/index-[hash].css` are generated without errors.

---

## 3. Option A: Full-Stack Node.js Production Server

This is the fastest and most common deployment method for dedicated VPS instances (e.g., AWS EC2, DigitalOcean Droplet, Hetzner):

### Server Setup with PM2
1. Install PM2 globally:
   ```bash
   npm install -g pm2
   ```
2. Create `ecosystem.config.cjs` in the project root:
   ```javascript
   module.exports = {
     apps: [
       {
         name: 'trivena-admin',
         script: 'src/server/productionServer.js',
         instances: 'max',
         exec_mode: 'cluster',
         env: {
           NODE_ENV: 'production',
           PORT: 3000,
         },
       },
     ],
   };
   ```
3. Start the application under PM2 process supervision:
   ```bash
   pm2 start ecosystem.config.cjs
   pm2 save
   pm2 startup
   ```

---

## 4. Option B: AWS S3 + CloudFront + Lambda

For maximum scalability with zero idle server cost:

1. **Static Hosting on S3**:
   - Create an S3 bucket (e.g., `trivena-admin-console`).
   - Sync the build output:
     ```bash
     aws s3 sync dist/ s3://trivena-admin-console --delete
     ```
2. **CloudFront CDN Distribution**:
   - Create a CloudFront distribution pointing to the S3 bucket origin.
   - Set Default Root Object to `index.html`.
   - Configure custom error response: Redirect HTTP 404 to `/index.html` with HTTP 200 (for SPA routing).
3. **Backend API Lambda**:
   - Wrap `src/server/dynamoBackend.ts` as an AWS Lambda function.
   - Add a CloudFront cache behavior routing `/api/dynamo/*` to the Lambda function.

---

## 5. Option C: Docker Containerization

Deploy TRIVENA as a portable, hardened Docker image.

### `Dockerfile`
```dockerfile
# Stage 1: Build Frontend Assets
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: Production Runtime
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --only=production
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/src/server ./src/server
COPY --from=builder /app/src/services ./src/services
COPY --from=builder /app/src/config ./src/config

EXPOSE 3000
CMD ["node", "src/server/productionServer.js"]
```

### Build & Run
```bash
docker build -t trivena-admin:latest .
docker run -d -p 3000:3000 --env-file .env --name trivena-app trivena-admin:latest
```

---

## 6. Production Environment Variables Checklist

Ensure these variables are injected into your production environment:

| Variable | Environment | Example Value | Description |
|---|---|---|---|
| `NODE_ENV` | Server | `production` | Enables production optimizations in Node |
| `PORT` | Server | `3000` | Port for the backend HTTP server |
| `AWS_REGION` | Server | `ap-south-1` | AWS DynamoDB region (Mumbai) |
| `AWS_ACCESS_KEY_ID` | Server | `AKIAIOSFODNN7EXAMPLE` | IAM access key |
| `AWS_SECRET_ACCESS_KEY` | Server | `wJalrXUtnFEMI...` | IAM secret access key |
| `DYNAMODB_TABLE_NAME` | Server | `trivena_master` | Target Single-Table name |
| `VITE_SUPABASE_URL` | Build-time | `https://xyz.supabase.co` | Supabase project URL for Auth |
| `VITE_SUPABASE_ANON_KEY` | Build-time | `eyJhbGciOi...` | Supabase public anonymous key |

---

## 7. Web Server Configuration (Nginx)

When deploying behind an Nginx reverse proxy:

```nginx
server {
    listen 80;
    server_name admin.trivena.in;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name admin.trivena.in;

    ssl_certificate /etc/letsencrypt/live/admin.trivena.in/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/admin.trivena.in/privkey.pem;

    # Gzip Compression
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml image/svg+xml;

    # Immutable Static Asset Caching
    location /assets/ {
        root /var/www/trivena/dist;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # Backend API Proxy
    location /api/dynamo/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # SPA Fallback
    location / {
        root /var/www/trivena/dist;
        try_files $uri $uri/ /index.html;
    }
}
```

---

## 8. Performance Tuning & Asset Caching

1. **Cache Control for `/assets/*`**: Fingerprinted build files (`index-[hash].js`, `index-[hash].css`) should be served with `Cache-Control: public, max-age=31536000, immutable`.
2. **No-Cache for `index.html`**: The root HTML file must be served with `Cache-Control: no-cache, must-revalidate` so clients receive updates immediately upon deployment.
3. **HTTP/2**: Multiplexes asset delivery over a single TCP connection, drastically improving load speed on mobile cellular networks.

---

## 9. Production Health Checks & CloudWatch Monitoring

- **Health Probe Endpoint**: Configure your load balancer or uptime monitor to ping `GET /api/dynamo/status` every 30 seconds.
- **CloudWatch Alarms**:
  - `ConsumedReadCapacityUnits` $> 80\%$ (if using provisioned capacity).
  - `SystemErrors` $> 0$ for 5 consecutive minutes.
  - `SuccessfulRequestLatency` $> 50\,\text{ms}$.

---

## 10. Post-Launch Verification Checklist

After deploying to production:
- [ ] Verify `GET /api/dynamo/status` returns HTTP 200 and `"status": "ONLINE"`.
- [ ] Confirm Topbar loads user profile without authentication errors.
- [ ] Test inward saree creation (`+ Add Saree`) and confirm record persists.
- [ ] Test retail checkout transaction and verify single-sale locking.
- [ ] Verify price tag printing canvas renders correctly on target thermal printer.
- [ ] Confirm automated backup (PITR) is active on `trivena_master`.
