import express from 'express';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import multer from 'multer'; // For handling file uploads

const app = express();
const port = 80;

// Configure S3 Client
// Note: The VPC Endpoint is handled automatically by the AWS network route.
// As long as your VPC has an S3 Endpoint, this SDK call stays within the AWS network.
const s3Client = new S3Client({ region: process.env.AWS_REGION });
const upload = multer({ storage: multer.memoryStorage() });

/**
 * 1. CPU Intensive Endpoint
 * Uses a 'while' loop to block the event loop for X seconds.
 */
app.post('/use-full-cpu', (req, res) => {
    const seconds = parseInt(req.query.seconds) || 5;
    const endTime = Date.now() + (seconds * 1000);

    console.log(`Starting CPU stress for ${seconds} seconds...`);
    
    // Blocking the event loop to maximize CPU usage
    while (Date.now() < endTime) {
        Math.random() * Math.random(); 
    }

    res.send({ message: `Finished utilizing CPU for ${seconds} seconds.` });
});

/**
 * 2. Upload to S3 via VPC Endpoint
 * Expects a file in the 'file' field of a multipart/form-data POST request.
 */
app.post('/put-data', upload.single('file'), async (req, res) => {
    if (!req.file) {
        return res.status(400).send('No file uploaded.');
    }

    const bucketName = process.env.BUCKET_NAME; // Best to pass this as an Env Var
    const params = {
        Bucket: bucketName,
        Key: `uploads/${Date.now()}-${req.file.originalname}`,
        Body: req.file.buffer,
    };

    try {
        await s3Client.send(new PutObjectCommand(params));
        res.status(200).send({
            message: 'File uploaded successfully!',
            s3Location: `s3://${bucketName}/${params.Key}`
        });
    } catch (err) {
        console.error("S3 Upload Error:", err);
        res.status(500).send(err.message);
    }
});

app.get('/ping', (_req, res) => {
    console.log(`${process.env.AWS_REGION} - ${process.env.BUCKET_NAME}`);
    res.status(200).send('Pong!');
});

app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});