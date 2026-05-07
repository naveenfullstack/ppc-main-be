#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib/core';
import * as path from 'path';
import * as dotenv from 'dotenv';
import { InfraStack } from '../lib/infra-stack';

// Load environment variables from .env file
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const envName = process.env.ENV || 'dev';
const app = new cdk.App();

new InfraStack(app, `pepcut-${envName}`, envName, {
  env: {
    account: process.env.AWS_ACCOUNT_ID,
    region: process.env.AWS_DEFAULT_REGION || 'us-east-1',
  },
  description: `PepCut infrastructure for ${envName} environment`,
});
