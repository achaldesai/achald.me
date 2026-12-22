import { join } from "node:path";
import { CfnOutput, Duration, Fn, RemovalPolicy, Stack, type StackProps } from "aws-cdk-lib";
import * as acm from "aws-cdk-lib/aws-certificatemanager";
import * as cloudfront from "aws-cdk-lib/aws-cloudfront";
import { HttpOrigin, S3BucketOrigin } from "aws-cdk-lib/aws-cloudfront-origins";
import * as iam from "aws-cdk-lib/aws-iam";
import * as route53 from "aws-cdk-lib/aws-route53";
import { CloudFrontTarget } from "aws-cdk-lib/aws-route53-targets";
import * as s3 from "aws-cdk-lib/aws-s3";
import type { Construct } from "constructs";
import { VisitCounter } from "./visit-counter";

export interface SiteStackProps extends StackProps {
  /** Leave out to serve the site from its CloudFront address only. */
  domainName?: string;
}

// GitHub puts the numeric owner and repository ids in the token, so a new repository
// that reuses the name can't deploy here. To look it up:
// gh api repos/achaldesai/achald.me/actions/oidc/customization/sub
const DEPLOY_SUBJECT = "repo:achaldesai@32126805/achald.me@1331447835:ref:refs/heads/main";

/** The static site in a private bucket and its visit counter, both behind CloudFront, and the role GitHub Actions deploys with. */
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
      additionalBehaviors: {
        "/api/*": {
          origin: new HttpOrigin(new VisitCounter(this, "Visits").apiDomain),
          viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.HTTPS_ONLY,
          allowedMethods: cloudfront.AllowedMethods.ALLOW_ALL,
          cachePolicy: cloudfront.CachePolicy.CACHING_DISABLED,
          responseHeadersPolicy: headers,
        },
      },
      // S3 answers 403, not 404, for a missing file in a private bucket.
      errorResponses: [403, 404].map((httpStatus) => ({
        httpStatus,
        responseHttpStatus: 404,
        responsePagePath: "/404.html",
      })),
      // Validated by the CNAME in the DNS zone below. A replacement certificate would need its own record.
      ...(domainName && {
        domainNames: [domainName],
        certificate: new acm.Certificate(this, "Certificate", {
          domainName,
          validation: acm.CertificateValidation.fromDns(),
        }),
      }),
    });

    if (domainName) this.addDnsZone(domainName, distribution);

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

  /** The domain's DNS. Its nameservers at Namecheap, the registrar, must match the ones this outputs. */
  private addDnsZone(domainName: string, distribution: cloudfront.IDistribution) {
    const zone = new route53.PublicHostedZone(this, "Zone", { zoneName: domainName });
    // A new zone would get different nameservers, so keep this one if the stack is deleted.
    zone.applyRemovalPolicy(RemovalPolicy.RETAIN_ON_UPDATE_OR_DELETE);

    const target = route53.RecordTarget.fromAlias(new CloudFrontTarget(distribution));
    new route53.ARecord(this, "Ipv4", { zone, target });
    new route53.AaaaRecord(this, "Ipv6", { zone, target });

    // ImprovMX forwards the domain's email.
    new route53.MxRecord(this, "Mail", {
      zone,
      values: [
        { priority: 10, hostName: "mx1.improvmx.com" },
        { priority: 20, hostName: "mx2.improvmx.com" },
      ],
    });
    new route53.TxtRecord(this, "Spf", { zone, values: ["v=spf1 include:spf.improvmx.com ~all"] });
    // The domain only receives email, so anything sent as @achald.me is fake. Set up DKIM before sending from it.
    new route53.TxtRecord(this, "Dmarc", { zone, recordName: "_dmarc", values: ["v=DMARC1; p=reject;"] });

    // Proves to ACM that we own the domain, now and at every certificate renewal.
    new route53.CnameRecord(this, "CertificateValidation", {
      zone,
      recordName: "_89b69ee121f909c03163644d334f079d",
      domainName: "_797853140b16e7fb8598f17d4fa02bcd.wzccmgtwzk.acm-validations.aws.",
    });

    new CfnOutput(this, "NameServers", { value: Fn.join(", ", zone.hostedZoneNameServers!) });
  }
}
