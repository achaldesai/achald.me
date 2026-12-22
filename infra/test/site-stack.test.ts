import assert from "node:assert/strict";
import { test } from "node:test";
import { App } from "aws-cdk-lib";
import { Match, Template } from "aws-cdk-lib/assertions";
import { SiteStack } from "../lib/site-stack";

const synth = (domainName?: string) =>
  Template.fromStack(new SiteStack(new App(), "Test", { env: { region: "us-east-1" }, domainName }));

const template = synth();

const only = (type: string, name = "") => {
  const found = Object.entries(template.findResources(type)).filter(([id]) => id.startsWith(name));
  assert.equal(found.length, 1, `expected one ${name} ${type}`);
  return { id: found[0][0], properties: found[0][1].Properties };
};

test("the bucket is private and survives deleting the stack, but not a failed first deploy", () => {
  template.hasResource("AWS::S3::Bucket", {
    DeletionPolicy: "RetainExceptOnCreate",
    Properties: {
      PublicAccessBlockConfiguration: {
        BlockPublicAcls: true,
        BlockPublicPolicy: true,
        IgnorePublicAcls: true,
        RestrictPublicBuckets: true,
      },
    },
  });
});

test("CloudFront reads the bucket through origin access control", () => {
  const { DefaultCacheBehavior, Origins } = only("AWS::CloudFront::Distribution").properties.DistributionConfig;
  const origin = Origins.find((o: { Id: string }) => o.Id === DefaultCacheBehavior.TargetOriginId);
  assert.deepEqual(origin.DomainName, { "Fn::GetAtt": [only("AWS::S3::Bucket").id, "RegionalDomainName"] });
  assert.ok(origin.OriginAccessControlId);
});

test("pages are served compressed, over HTTPS, from edges that include India", () => {
  template.hasResourceProperties("AWS::CloudFront::Distribution", {
    DistributionConfig: {
      DefaultRootObject: "index.html",
      HttpVersion: "http2and3",
      PriceClass: "PriceClass_200",
      DefaultCacheBehavior: { ViewerProtocolPolicy: "redirect-to-https", Compress: true },
    },
  });
});

test("missing files return the 404 page with status 404", () => {
  template.hasResourceProperties("AWS::CloudFront::Distribution", {
    DistributionConfig: {
      CustomErrorResponses: [403, 404].map((ErrorCode) =>
        Match.objectLike({ ErrorCode, ResponseCode: 404, ResponsePagePath: "/404.html" }),
      ),
    },
  });
});

test("the URL function runs on every request", () => {
  const { id, properties } = only("AWS::CloudFront::Function");
  assert.equal(properties.FunctionConfig.Runtime, "cloudfront-js-2.0");
  assert.match(properties.FunctionCode, /function handler\(event\)/);
  template.hasResourceProperties("AWS::CloudFront::Distribution", {
    DistributionConfig: {
      DefaultCacheBehavior: {
        FunctionAssociations: [{ EventType: "viewer-request", FunctionARN: { "Fn::GetAtt": [id, "FunctionARN"] } }],
      },
    },
  });
});

test("responses carry the security headers", () => {
  template.hasResourceProperties("AWS::CloudFront::ResponseHeadersPolicy", {
    ResponseHeadersPolicyConfig: {
      SecurityHeadersConfig: {
        StrictTransportSecurity: { AccessControlMaxAgeSec: 63072000, Override: true },
        ContentTypeOptions: { Override: true },
        ReferrerPolicy: { ReferrerPolicy: "strict-origin-when-cross-origin", Override: true },
      },
    },
  });
});

test("only pushes to main of this repository can assume the deploy role", () => {
  const { properties } = only("AWS::IAM::Role", "DeployRole");
  const [statement, ...others] = properties.AssumeRolePolicyDocument.Statement;
  assert.equal(others.length, 0);
  assert.equal(statement.Action, "sts:AssumeRoleWithWebIdentity");
  assert.deepEqual(statement.Condition, {
    StringEquals: {
      "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
      "token.actions.githubusercontent.com:sub":
        "repo:achaldesai@32126805/achald.me@1331447835:ref:refs/heads/main",
    },
  });
});

test("the deploy role can only publish files and clear this site's cache", () => {
  const bucket = { "Fn::GetAtt": [only("AWS::S3::Bucket").id, "Arn"] };
  const { properties } = only("AWS::IAM::Policy", "DeployRole");
  const [list, write, invalidate, ...others] = properties.PolicyDocument.Statement;
  assert.equal(others.length, 0);

  assert.equal(list.Action, "s3:ListBucket");
  assert.deepEqual(list.Resource, bucket);

  assert.deepEqual(write.Action, ["s3:PutObject", "s3:DeleteObject"]);
  assert.deepEqual(write.Resource, { "Fn::Join": ["", [bucket, "/*"]] });

  assert.deepEqual(invalidate.Action, ["cloudfront:CreateInvalidation", "cloudfront:GetInvalidation"]);
  const distribution = only("AWS::CloudFront::Distribution").id;
  assert.match(JSON.stringify(invalidate.Resource), new RegExp(`:distribution/",{"Ref":"${distribution}"}`));

  assert.equal(only("AWS::IAM::Role", "DeployRole").properties.ManagedPolicyArns, undefined);
});

test("the values the deploy workflow needs are outputs", () => {
  assert.deepEqual(Object.keys(template.findOutputs("*")).sort(), [
    "BucketName",
    "DeployRoleArn",
    "DistributionDomain",
    "DistributionId",
  ]);
});

test("without a domain there is no certificate or alias", () => {
  template.resourceCountIs("AWS::CertificateManager::Certificate", 0);
  template.hasResourceProperties("AWS::CloudFront::Distribution", {
    DistributionConfig: { Aliases: Match.absent(), ViewerCertificate: Match.absent() },
  });
});

test("with a domain the distribution serves it with a DNS-validated certificate", () => {
  const withDomain = synth("achald.me");
  withDomain.hasResourceProperties("AWS::CertificateManager::Certificate", {
    DomainName: "achald.me",
    ValidationMethod: "DNS",
  });
  withDomain.hasResourceProperties("AWS::CloudFront::Distribution", {
    DistributionConfig: { Aliases: ["achald.me"], ViewerCertificate: { SslSupportMethod: "sni-only" } },
  });
});

test("with a domain there is a DNS zone that outlives the stack", () => {
  synth("achald.me").hasResource("AWS::Route53::HostedZone", {
    DeletionPolicy: "RetainExceptOnCreate",
    Properties: { Name: "achald.me." },
  });
  template.resourceCountIs("AWS::Route53::HostedZone", 0);
});

test("the zone sends IPv4 and IPv6 visitors to CloudFront", () => {
  const withDomain = synth("achald.me");
  const [distribution] = Object.keys(withDomain.findResources("AWS::CloudFront::Distribution"));
  for (const Type of ["A", "AAAA"]) {
    withDomain.hasResourceProperties("AWS::Route53::RecordSet", {
      Name: "achald.me.",
      Type,
      AliasTarget: { DNSName: { "Fn::GetAtt": [distribution, "DomainName"] } },
    });
  }
});

test("the zone keeps the email and certificate records", () => {
  const withDomain = synth("achald.me");
  withDomain.hasResourceProperties("AWS::Route53::RecordSet", {
    Name: "achald.me.",
    Type: "MX",
    ResourceRecords: ["10 mx1.improvmx.com", "20 mx2.improvmx.com"],
  });
  withDomain.hasResourceProperties("AWS::Route53::RecordSet", {
    Name: "achald.me.",
    Type: "TXT",
    ResourceRecords: ['"v=spf1 include:spf.improvmx.com ~all"'],
  });
  withDomain.hasResourceProperties("AWS::Route53::RecordSet", {
    Name: "_89b69ee121f909c03163644d334f079d.achald.me.",
    Type: "CNAME",
    ResourceRecords: ["_797853140b16e7fb8598f17d4fa02bcd.wzccmgtwzk.acm-validations.aws."],
  });
});

test("mail services are told to reject email sent as the domain", () => {
  synth("achald.me").hasResourceProperties("AWS::Route53::RecordSet", {
    Name: "_dmarc.achald.me.",
    Type: "TXT",
    ResourceRecords: ['"v=DMARC1; p=reject;"'],
  });
});

test("/api requests go to the visit counter, uncached", () => {
  const api = only("AWS::ApiGatewayV2::Api").id;
  const { CacheBehaviors, Origins } = only("AWS::CloudFront::Distribution").properties.DistributionConfig;
  assert.equal(CacheBehaviors.length, 1);
  const [behavior] = CacheBehaviors;
  assert.equal(behavior.PathPattern, "/api/*");
  assert.equal(behavior.ViewerProtocolPolicy, "https-only");
  // AWS's managed CachingDisabled policy.
  assert.equal(behavior.CachePolicyId, "4135ea2d-6df8-44a3-9df3-4b5a84be39ad");
  assert.ok(behavior.AllowedMethods.includes("POST"));
  const origin = Origins.find((o: { Id: string }) => o.Id === behavior.TargetOriginId);
  assert.match(JSON.stringify(origin.DomainName), new RegExp(`{"Ref":"${api}"},"\\.execute-api\\.`));
  assert.equal(origin.CustomOriginConfig.OriginProtocolPolicy, "https-only");
});

test("the counter's API only answers GET and POST, and is rate limited", () => {
  const routes = Object.values(template.findResources("AWS::ApiGatewayV2::Route"));
  assert.deepEqual(routes.map((r) => r.Properties.RouteKey).sort(), ["GET /api/visits", "POST /api/visits"]);
  assert.deepEqual(only("AWS::ApiGatewayV2::Stage").properties.DefaultRouteSettings, {
    ThrottlingRateLimit: 5,
    ThrottlingBurstLimit: 20,
  });
});

test("the count survives deleting the stack, but not a failed first deploy", () => {
  template.hasResource("AWS::DynamoDB::Table", {
    DeletionPolicy: "RetainExceptOnCreate",
    Properties: { BillingMode: "PAY_PER_REQUEST" },
  });
});

test("the counter function can only read and update its own table", () => {
  const { properties } = only("AWS::IAM::Policy", "Visits");
  const [statement, ...others] = properties.PolicyDocument.Statement;
  assert.equal(others.length, 0);
  assert.deepEqual(statement.Action, ["dynamodb:GetItem", "dynamodb:UpdateItem"]);
  assert.deepEqual([statement.Resource].flat(), [{ "Fn::GetAtt": [only("AWS::DynamoDB::Table").id, "Arn"] }]);
});

test("the counter's logs are deleted after a month", () => {
  template.hasResourceProperties("AWS::Logs::LogGroup", { RetentionInDays: 30 });
});
