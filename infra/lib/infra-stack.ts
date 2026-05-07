import * as cdk from 'aws-cdk-lib/core';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import { Construct } from 'constructs';

export class InfraStack extends cdk.Stack {
  public readonly stageName: string;

  constructor(scope: Construct, id: string, stageName: string, props?: cdk.StackProps) {
    super(scope, id, props);
    this.stageName = stageName;
    
    // Create Users DynamoDB Table
    const usersTable = new dynamodb.Table(this, 'UsersTable', {
      tableName: `users-${this.stageName}`,
      partitionKey: {
        name: 'userId',
        type: dynamodb.AttributeType.STRING,
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: this.stageName === 'prod' 
        ? cdk.RemovalPolicy.RETAIN 
        : cdk.RemovalPolicy.DESTROY,
      pointInTimeRecovery: this.stageName === 'prod',
    });

    // Output table name
    new cdk.CfnOutput(this, 'UsersTableName', {
      value: usersTable.tableName,
      description: 'Users DynamoDB Table Name',
      exportName: `users-table-${this.stageName}`,
    });

    new cdk.CfnOutput(this, 'UsersTableArn', {
      value: usersTable.tableArn,
      description: 'Users DynamoDB Table ARN',
      exportName: `users-table-arn-${this.stageName}`,
    });
  }
}
