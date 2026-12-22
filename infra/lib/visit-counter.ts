import { join } from "node:path";
import { Duration, RemovalPolicy, Stack } from "aws-cdk-lib";
import * as apigateway from "aws-cdk-lib/aws-apigatewayv2";
import { HttpLambdaIntegration } from "aws-cdk-lib/aws-apigatewayv2-integrations";
import * as dynamodb from "aws-cdk-lib/aws-dynamodb";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as logs from "aws-cdk-lib/aws-logs";
import { Construct } from "constructs";

/** The API behind /api/visits: API Gateway, a Lambda function and a DynamoDB table with one item. */
export class VisitCounter extends Construct {
  /** Host name of the API, for CloudFront to send requests to. */
  readonly apiDomain: string;

  constructor(scope: Construct, id: string) {
    super(scope, id);

    const table = new dynamodb.Table(this, "Table", {
      partitionKey: { name: "id", type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      // Kept if the stack is deleted, but cleaned up if the first deploy fails.
      removalPolicy: RemovalPolicy.RETAIN_ON_UPDATE_OR_DELETE,
    });

    const handler = new lambda.Function(this, "Function", {
      runtime: lambda.Runtime.NODEJS_24_X,
      architecture: lambda.Architecture.ARM_64,
      memorySize: 256,
      timeout: Duration.seconds(5),
      // The AWS SDK it imports is part of the runtime.
      code: lambda.Code.fromAsset(join(__dirname, "../functions/visits")),
      handler: "index.handler",
      environment: { TABLE_NAME: table.tableName },
      logGroup: new logs.LogGroup(this, "Logs", {
        retention: logs.RetentionDays.ONE_MONTH,
        removalPolicy: RemovalPolicy.DESTROY,
      }),
    });
    table.grant(handler, "dynamodb:GetItem", "dynamodb:UpdateItem");

    const api = new apigateway.HttpApi(this, "Api", {
      description: "Visit counter for achald.me",
      createDefaultStage: false,
    });
    // Anyone can call this, so the limit caps what a flood of requests can cost.
    api.addStage("Live", {
      stageName: "$default",
      autoDeploy: true,
      throttle: { rateLimit: 5, burstLimit: 20 },
    });
    api.addRoutes({
      path: "/api/visits",
      methods: [apigateway.HttpMethod.GET, apigateway.HttpMethod.POST],
      integration: new HttpLambdaIntegration("Integration", handler),
    });

    const { region, urlSuffix } = Stack.of(this);
    this.apiDomain = `${api.apiId}.execute-api.${region}.${urlSuffix}`;
  }
}
