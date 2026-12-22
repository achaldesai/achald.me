import { join } from "node:path";
import { CfnOutput, Duration, RemovalPolicy, Stack, type StackProps } from "aws-cdk-lib";
import * as acm from "aws-cdk-lib/aws-certificatemanager";
import * as cloudfront from "aws-cdk-lib/aws-cloudfront";
import { S3BucketOrigin } from "aws-cdk-lib/aws-cloudfront-origins";
import * as iam from "aws-cdk-lib/aws-iam";
import * as s3 from "aws-cdk-lib/aws-s3";
import type { Construct } from "constructs";

export interface SiteStackProps extends StackProps {
  /** Leave out to serve the site from its CloudFront address only. */
  domainName?: string;
}

// GitHub puts the numeric owner and repository ids in the token, so a new repository
// that reuses the name can't deploy here. To look it up:
// gh api repos/achaldesai/achald.me/actions/oidc/customization/sub
const DEPLOY_SUBJECT = "repo:achaldesai@32126805/achald.me@1331447835:ref:refs/heads/main";

/** The static site: a private bucket behind CloudFront, and the role GitHub Actions deploys with. */
export class SiteStack extends Stack {
  constructor(scope: Construct, id: string, props: SiteStackProps = {}) {
    super(scope, id, props);
    const { domainName } = props;

    const bucket = new s3.Bucket(this, "Site", {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      enforceSSL: true,
      // Kept if the stack is deleted, but cleaned up if the first deploy fails.
      removalPolicy: RemovalPolicy.RETAIN_ON_UPDATE_OR_DELETE,
    });

    const rewrite = new cloudfront.Function(this, "Rewrite", {
      code: cloudfront.FunctionCode.fromFile({ filePath: join(__dirname, "../functions/rewrite.js") }),
      runtime: cloudfront.FunctionRuntime.JS_2_0,
    });

    const headers = new cloudfront.ResponseHeadersPolicy(this, "Headers", {
      securityHeadersBehavior: {
        strictTransportSecurity: { accessControlMaxAge: Duration.days(730), override: true },
        contentTypeOptions: { override: true },
        referrerPolicy: {
          referrerPolicy: cloudfront.HeadersReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN,
          override: true,
        },
      },
    });

    const distribution = new cloudfront.Distribution(this, "Cdn", {
      defaultRootObject: "index.html",
      httpVersion: cloudfront.HttpVersion.HTTP2_AND_3,
      // The cheapest class with edge locations in India.
      priceClass: cloudfront.PriceClass.PRICE_CLASS_200,
      defaultBehavior: {
        origin: S3BucketOrigin.withOriginAccessControl(bucket),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        // Ignores query strings, such as the ?_rsc= that Next.js adds.
        cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
        responseHeadersPolicy: headers,
        functionAssociations: [{ function: rewrite, eventType: cloudfront.FunctionEventType.VIEWER_REQUEST }],
      },
      // S3 answers 403, not 404, for a missing file in a private bucket.
      errorResponses: [403, 404].map((httpStatus) => ({
        httpStatus,
        responseHttpStatus: 404,
        responsePagePath: "/404.html",
      })),
      // DNS is at Namecheap, so the deploy waits until the validation record is added there.
      ...(domainName && {
        domainNames: [domainName],
        certificate: new acm.Certificate(this, "Certificate", {
          domainName,
          validation: acm.CertificateValidation.fromDns(),
        }),
      }),
    });

    const github = new iam.OidcProviderNative(this, "GitHub", {
      url: "https://token.actions.githubusercontent.com",
      clientIds: ["sts.amazonaws.com"],
    });

    const deployRole = new iam.Role(this, "DeployRole", {
      description: "Publishes achald.me from GitHub Actions",
      assumedBy: new iam.WebIdentityPrincipal(github.oidcProviderArn, {
        StringEquals: {
          "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
          "token.actions.githubusercontent.com:sub": DEPLOY_SUBJECT,
        },
      }),
    });
    deployRole.addToPolicy(new iam.PolicyStatement({ actions: ["s3:ListBucket"], resources: [bucket.bucketArn] }));
    deployRole.addToPolicy(
      new iam.PolicyStatement({
        actions: ["s3:PutObject", "s3:DeleteObject"],
        resources: [bucket.arnForObjects("*")],
      }),
    );
    deployRole.addToPolicy(
      new iam.PolicyStatement({
        actions: ["cloudfront:CreateInvalidation", "cloudfront:GetInvalidation"],
        resources: [distribution.distributionArn],
      }),
    );

    new CfnOutput(this, "BucketName", { value: bucket.bucketName });
    new CfnOutput(this, "DistributionId", { value: distribution.distributionId });
    new CfnOutput(this, "DistributionDomain", { value: distribution.distributionDomainName });
    new CfnOutput(this, "DeployRoleArn", { value: deployRole.roleArn });
  }
}
