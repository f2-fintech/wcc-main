import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

function getS3Config() {
  const region = process.env.S3_REGION || process.env.AWS_REGION;
  const accessKeyId = process.env.S3_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY || process.env.AWS_SECRET_ACCESS_KEY;
  const bucketName = process.env.S3_BUCKET_NAME || process.env.AWS_S3_BUCKET_NAME;

  if (!region || !accessKeyId || !secretAccessKey || !bucketName) {
    throw new Error(
      'Missing S3 configuration. Please set S3_REGION, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, and S3_BUCKET_NAME.'
    );
  }

  return { region, accessKeyId, secretAccessKey, bucketName };
}

let cachedClient: S3Client | null = null;
let cachedKey: string | null = null;

function getS3Client(region: string, accessKeyId: string, secretAccessKey: string): S3Client {
  const key = `${region}:${accessKeyId}`;
  if (!cachedClient || cachedKey !== key) {
    cachedClient = new S3Client({
      region,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    });
    cachedKey = key;
  }
  return cachedClient;
}

export const uploadToS3 = async (
  fileBuffer: Buffer,
  fileName: string,
  contentType: string
): Promise<string> => {
  const { region, accessKeyId, secretAccessKey, bucketName } = getS3Config();
  const s3Client = getS3Client(region, accessKeyId, secretAccessKey);

  const command = new PutObjectCommand({
    Bucket: bucketName,
    Key: fileName,
    Body: fileBuffer,
    ContentType: contentType,
  });

  await s3Client.send(command);

  // Return the public URL
  return `https://${bucketName}.s3.${region}.amazonaws.com/${fileName}`;
};
