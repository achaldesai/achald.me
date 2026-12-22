import { App } from "aws-cdk-lib";
import { SiteStack } from "../lib/site-stack";

const app = new App();

new SiteStack(app, "AchaldMeSite", {
  // CloudFront only accepts certificates from us-east-1, so everything lives there.
  env: { account: process.env.CDK_DEFAULT_ACCOUNT, region: "us-east-1" },
  // Set in cdk.json, not on the command line, where forgetting it would detach the domain.
  domainName: app.node.tryGetContext("domainName"),
});
