import { KubectlV35Layer } from '@aws-cdk/lambda-layer-kubectl-v35';
import { InstanceType, Vpc } from 'aws-cdk-lib/aws-ec2';
import { DockerImageAsset, Platform } from 'aws-cdk-lib/aws-ecr-assets';
import { Cluster, KubernetesVersion } from 'aws-cdk-lib/aws-eks';
import { AccountRootPrincipal, Role } from 'aws-cdk-lib/aws-iam';
import * as cdk from 'aws-cdk-lib/core';
import { Construct } from 'constructs';
import path from 'path';

const labels = {
  app: "calculator"
}

const deploymentManifest = (image: DockerImageAsset) => ({
      apiVersion: 'apps/v1',
      kind: 'Deployment',
      metadata: { name: 'calculator' },
      spec: {
        replicas: 2,
        selector: { matchLabels: labels },
        template: {
          metadata: { labels },
          spec: {
            containers: [{
              name: 'calculator',
              image: image.imageUri,
              ports: [{ containerPort: 3000 }],
              readinessProbe: {
                tcpSocket: { port: 3000 },
                initialDelaySeconds: 5,
                periodSeconds: 10,
              },
            }],
          },
        },
      },
    })
  
const service = {
  apiVersion: "v1",
  kind: "Service",
  metadata: { name: "calculator" },
  spec: {
    type: "LoadBalancer",
    ports: [{ port: 80, targetPort: 3000 }],
    selector: labels,
  },
}


export class IacStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const vpc = new Vpc(this, "MyVpc", { maxAzs: 2, natGateways: 1 });
    
    const adminRole = new Role(this, "ClusterAdminRole", {
      assumedBy: new AccountRootPrincipal()
    })

    const cluster = new Cluster(this, "CalcCluster", {
      version: KubernetesVersion.V1_35,
      kubectlLayer: new KubectlV35Layer(this, "KubectlLayer"),
      vpc,
      defaultCapacity: 0,
      mastersRole: adminRole
    })

    const nodes = cluster.addNodegroupCapacity("Nodes", {
      instanceTypes: [new InstanceType("t3.medium")],
      minSize: 1,
      desiredSize: 2,
      maxSize: 3
    })

    const image = new DockerImageAsset(this, "CalcImage", {
      directory: path.join(__dirname, "../.."),
      file: "app/Dockerfile",
      platform: Platform.LINUX_AMD64,
      exclude: ['iac', '.git', '**/node_modules', '**/cdk.out', 'dist']
    })

    const manifest = cluster.addManifest("CalculatorDeployment", deploymentManifest(image), service);
    manifest.node.addDependency(nodes);

    const lbAddress = cluster.getServiceLoadBalancerAddress("calculator")

    new cdk.CfnOutput(this, 'SwaggerUrl', {
      value: `http://${lbAddress}/api`,
    });
  }
}
