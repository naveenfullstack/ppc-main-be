#!/usr/bin/env node
import * as path from 'path';
import * as dotenv from 'dotenv';
import { execSync } from 'child_process';

// Load environment variables from .env file
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const envName = process.env.ENV || 'dev';
const stackName = `pepcut-${envName}`;

console.log(`\n🚀 Deploying stack: ${stackName}`);
console.log(`📍 Environment: ${envName}`);
console.log(`🌍 Region: ${process.env.AWS_DEFAULT_REGION || 'us-east-1'}\n`);

try {
  // Build TypeScript
  console.log('📦 Building TypeScript...');
  execSync('npm run build', { stdio: 'inherit', cwd: __dirname + '/..' });

  // Deploy stack
  console.log('\n🔨 Deploying CloudFormation stack...');
  execSync(`cdk deploy ${stackName} --require-approval=never`, {
    stdio: 'inherit',
    cwd: __dirname + '/..',
    env: { ...process.env },
  });

  console.log(`\n✅ Stack ${stackName} deployed successfully!`);
} catch (error) {
  console.error(`\n❌ Deployment failed for ${stackName}`);
  process.exit(1);
}
