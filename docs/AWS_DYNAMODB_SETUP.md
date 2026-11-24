# TRIVENA Admin Console — AWS DynamoDB Setup Guide

## Table of Contents
- [1. Prerequisites & Account Preparation](#1-prerequisites--account-preparation)
- [2. AWS CLI Single-Table Creation Command](#2-aws-cli-single-table-creation-command)
- [3. AWS Management Console Step-by-Step](#3-aws-management-console-step-by-step)
  - [3.1 Creating Table `trivena_master`](#31-creating-table-trivena_master)
  - [3.2 Provisioning Global Secondary Indexes (GSIs)](#32-provisioning-global-secondary-indexes-gsis)
  - [3.3 Setting Billing Mode to Pay-Per-Request](#33-setting-billing-mode-to-pay-per-request)
- [4. Least-Privilege IAM Policy Configuration](#4-least-privilege-iam-policy-configuration)
- [5. Creating IAM Programmatic Access User](#5-creating-iam-programmatic-access-user)
- [6. Application Environment Variables Setup](#6-application-environment-variables-setup)
- [7. Post-Provisioning Verification Commands](#7-post-provisioning-verification-commands)
- [8. Production Maintenance & Monitoring (PITR)](#8-production-maintenance--monitoring-pitr)

---

## 1. Prerequisites & Account Preparation

Before provisioning AWS DynamoDB for TRIVENA:
1. An active **Amazon Web Services (AWS) Account**.
2. **AWS CLI v2** installed and configured (`aws configure`).
3. Administrative privileges to create DynamoDB tables and IAM policies.
4. Target AWS Region selected (recommended: `ap-south-1` Mumbai, India for minimum latency to Indian boutiques).

---

## 2. AWS CLI Single-Table Creation Command

Execute the following AWS CLI command in your terminal to provision the complete `trivena_master` table along with its two required Global Secondary Indexes in a single step:

```bash
aws dynamodb create-table \
    --table-name trivena_master \
    --attribute-definitions \
        AttributeName=PK,AttributeType=S \
        AttributeName=SK,AttributeType=S \
        AttributeName=GSI1PK,AttributeType=S \
        AttributeName=GSI1SK,AttributeType=S \
        AttributeName=GSI2PK,AttributeType=S \
        AttributeName=GSI2SK,AttributeType=S \
    --key-schema \
        AttributeName=PK,KeyType=HASH \
        AttributeName=SK,KeyType=RANGE \
    --billing-mode PAY_PER_REQUEST \
    --global-secondary-indexes \
        "[
            {
                \"IndexName\": \"GSI1\",
                \"KeySchema\": [
                    {\"AttributeName\":\"GSI1PK\",\"KeyType\":\"HASH\"},
                    {\"AttributeName\":\"GSI1SK\",\"KeyType\":\"RANGE\"}
                ],
                \"Projection\": {\"ProjectionType\":\"ALL\"}
            },
            {
                \"IndexName\": \"GSI2\",
                \"KeySchema\": [
                    {\"AttributeName\":\"GSI2PK\",\"KeyType\":\"HASH\"},
                    {\"AttributeName\":\"GSI2SK\",\"KeyType\":\"RANGE\"}
                ],
                \"Projection\": {\"ProjectionType\":\"ALL\"}
            }
        ]" \
    --region ap-south-1
```

---

## 3. AWS Management Console Step-by-Step

If you prefer using the AWS Web Console:

### 3.1 Creating Table `trivena_master`
1. Navigate to **AWS Console** $\rightarrow$ **DynamoDB** $\rightarrow$ **Tables**.
2. Click **Create table**.
3. **Table name**: Enter `trivena_master`.
4. **Partition key**: Enter `PK` (Type: `String`).
5. **Sort key**: Enter `SK` (Type: `String`).
6. Under **Table settings**, select **Customize settings**.

### 3.2 Provisioning Global Secondary Indexes (GSIs)
Scroll down to the **Global secondary indexes** section and click **Create index** twice:

#### Index 1 (`GSI1`):
- **Partition key**: `GSI1PK` (String)
- **Sort key**: `GSI1SK` (String)
- **Index name**: `GSI1`
- **Attribute projections**: `All`
- Click **Create index**.

#### Index 2 (`GSI2`):
- **Partition key**: `GSI2PK` (String)
- **Sort key**: `GSI2SK` (String)
- **Index name**: `GSI2`
- **Attribute projections**: `All`
- Click **Create index**.

### 3.3 Setting Billing Mode to Pay-Per-Request
1. In the **Read/write capacity settings** section, select **On-demand** (`PAY_PER_REQUEST`).
2. Keep default AWS KMS table encryption enabled (`aws/dynamodb`).
3. Click **Create table**. The table will reach `ACTIVE` state within 30–60 seconds.

---

## 4. Least-Privilege IAM Policy Configuration

Create a dedicated IAM Customer Managed Policy named `TrivenaDynamoDBPolicy` granting only the required DynamoDB operations:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "TrivenaTableAccess",
      "Effect": "Allow",
      "Action": [
        "dynamodb:GetItem",
        "dynamodb:PutItem",
        "dynamodb:UpdateItem",
        "dynamodb:DeleteItem",
        "dynamodb:Query",
        "dynamodb:BatchWriteItem",
        "dynamodb:DescribeTable"
      ],
      "Resource": [
        "arn:aws:dynamodb:ap-south-1:*:table/trivena_master",
        "arn:aws:dynamodb:ap-south-1:*:table/trivena_master/index/*"
      ]
    }
  ]
}
```

---

## 5. Creating IAM Programmatic Access User

1. In the AWS Console, navigate to **IAM** $\rightarrow$ **Users** $\rightarrow$ **Create user**.
2. **User name**: `trivena-app-backend`.
3. Under **Set permissions**, select **Attach policies directly** and attach `TrivenaDynamoDBPolicy`.
4. Once created, go to the **Security credentials** tab.
5. Click **Create access key**, choose **Application running outside AWS** (or local development).
6. Copy the generated **Access Key ID** and **Secret Access Key**.

---

## 6. Application Environment Variables Setup

Open the `.env` file in your project root and replace placeholder values:

```env
# AWS DynamoDB Server Credentials
AWS_REGION=ap-south-1
AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE
AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
DYNAMODB_TABLE_NAME=trivena_master
```

> [!CAUTION]
> Never commit `.env` into version control. Ensure `.env` is listed in `.gitignore`.

---

## 7. Post-Provisioning Verification Commands

Verify that the table and its secondary indexes are in `ACTIVE` state:

```bash
aws dynamodb describe-table --table-name trivena_master --region ap-south-1
```

Confirm that the output includes:
```json
{
  "Table": {
    "TableName": "trivena_master",
    "TableStatus": "ACTIVE",
    "BillingModeSummary": {
      "BillingMode": "PAY_PER_REQUEST"
    },
    "GlobalSecondaryIndexes": [
      { "IndexName": "GSI1", "IndexStatus": "ACTIVE" },
      { "IndexName": "GSI2", "IndexStatus": "ACTIVE" }
    ]
  }
}
```

Then test connectivity from the local development server:
```bash
curl http://localhost:5173/api/dynamo/status
```
Expected output:
```json
{"configured":true,"region":"ap-south-1","tableName":"trivena_master","endpoint":"AWS Cloud Native","status":"ONLINE"}
```

---

## 8. Production Maintenance & Monitoring (PITR)

### Enable Point-In-Time Recovery (PITR)
For continuous automated backups with 35-day restore capability, enable PITR:

```bash
aws dynamodb update-continuous-backups \
    --table-name trivena_master \
    --point-in-time-recovery-specification PointInTimeRecoveryEnabled=true \
    --region ap-south-1
```

### CloudWatch Monitoring
Monitor key operational metrics in CloudWatch:
- `ConsumedReadCapacityUnits` & `ConsumedWriteCapacityUnits`
- `SuccessfulRequestLatency` (Target: $< 10\,\text{ms}$)
- `UserErrors` (4xx) & `SystemErrors` (5xx)
