# High-Availability Scalable Web Infrastructure on AWS

This project demonstrates a production-ready, highly available architecture using AWS best practices. It features a containerized Node.js application deployed in private subnets, managed by an Auto Scaling Group, and fronted by an Application Load Balancer.

## 🏗 Architecture Overview

The infrastructure is designed to handle real-world traffic spikes while maintaining a strict security posture where application servers remain completely isolated from the public internet.



## 🛠 Services Covered
* **Compute:** Amazon EC2, EC2 Launch Templates
* **Scaling:** EC2 Auto Scaling Group (ASG)
* **Networking:** Amazon VPC (Public/Private Subnets), Elastic Load Balancing (ALB)
* **Deployment:** AWS CodeDeploy (Blue/Green)
* **Storage:** Amazon S3
* **Security:** AWS Systems Manager (SSM), IAM Roles

---

## 🚀 Key Features & Solutions

### 1. High CPU Load Simulation
The application exposes a `/ping` endpoint designed to perform intensive computational tasks. This allows for the testing of **Target Tracking Scaling Policies**, ensuring the ASG launches new instances automatically when CPU utilization exceeds defined thresholds.

### 2. S3 Uploads via VPC Gateway Endpoint
* **Requirement:** Upload files to S3 without routing traffic through a NAT Gateway.
* **Solution:** Implementation of an **S3 VPC Gateway Endpoint**. This allows instances in private subnets to communicate with S3 using AWS internal networking.
* **Benefits:** This bypasses the NAT Gateway entirely for S3 traffic, reducing data processing costs and increasing transfer speeds.

### 3. High Availability NAT Strategy
* **The Challenge:** A single NAT Gateway is a Single Point of Failure (SPOF). If the AZ containing the NAT Gateway goes down, instances in all other AZs lose outbound internet access.
* **The Solution:** Deployment of **one NAT Gateway per Availability Zone**. 
* **Logic:** Each private subnet is associated with a route table that points to the NAT Gateway residing within its own AZ. This ensures that the failure of one AZ does not impact the connectivity of instances in another.

### 4. Secure Private Access
* **Primary Access:** Restricted to **AWS Systems Manager (SSM) Session Manager**. This eliminates the need for SSH keys, Bastion hosts, or opening Port 22 in Security Groups.
* **Alternative Solution:** **EC2 Instance Connect Endpoint (EICE)**. Unlike traditional SSH, EICE allows secure tunneling to private instances without a public IP, governed strictly by IAM permissions.

---

## 📂 Infrastructure Configuration

### Networking
* **VPC:** Custom 10.0.0.0/16 CIDR block.
* **Subnets:** Distributed across multiple Availability Zones.
* **Isolation:** EC2 instances reside in Private Subnets with no direct internet ingress.

### Application Endpoints
* `GET /ping`: Triggers CPU-intensive logic to simulate traffic spikes.
* `POST /put-data`: Accepts file uploads and streams them to the S3 bucket using environment variables for `BUCKET_NAME` and `AWS_REGION`.

---

## 🛠 Testing the Environment

### 1. Generating the Docker Image
To prepare the application for S3-based deployment:
```bash
docker save <image-name>:<tag> | gzip > image.tar.gz
aws s3 cp image.tar.gz s3://<your-bucket-name>/
