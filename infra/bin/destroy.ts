#!/usr/bin/env node
import * as path from 'path';
import * as dotenv from 'dotenv';
import { execSync } from 'child_process';
import * as readline from 'readline';

// Load environment variables from .env file
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const envName = process.env.ENV || 'dev';
const stackName = `pepcut-${envName}`;

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

console.log(`\n⚠️  WARNING: You are about to DESTROY the stack: ${stackName}`);
console.log(`📍 Environment: ${envName}`);
console.log('🗑️  This will delete:');
console.log('   - DynamoDB tables (users-${envName})');
console.log('   - All associated resources');
console.log('   - CloudFormation stack\n');

if (process.argv.includes('--force')) {
  executeDestroy();
} else {
  rl.question(
    '❓ Are you absolutely sure? Type "yes" to confirm: ',
    (answer) => {
      rl.close();
      if (answer.toLowerCase() === 'yes') {
        executeDestroy();
      } else {
        console.log('\n✅ Destruction cancelled.');
        process.exit(0);
      }
    }
  );
}

function executeDestroy() {
  try {
    console.log(`\n🔨 Destroying CloudFormation stack: ${stackName}`);
    execSync(`cdk destroy ${stackName} --force`, {
      stdio: 'inherit',
      cwd: __dirname + '/..',
      env: { ...process.env },
    });

    console.log(`\n✅ Stack ${stackName} and all resources destroyed successfully!`);
  } catch (error) {
    console.error(`\n❌ Destruction failed for ${stackName}`);
    process.exit(1);
  }
}
