import * as Minio from "minio";
import { v4 as uuidv4 } from "uuid";

const minioClient = new Minio.Client({
  endPoint: process.env.MINIO_ENDPOINT || "localhost",
  port: parseInt(process.env.MINIO_PORT || "9000"),
  useSSL: process.env.MINIO_USE_SSL === "true",
  accessKey: process.env.MINIO_ACCESS_KEY || "qura_minio",
  secretKey: process.env.MINIO_SECRET_KEY || "qura_minio_secret",
});

const BUCKET_NAME = process.env.MINIO_BUCKET || "qura-recruit";

export async function ensureBucket(): Promise<void> {
  const exists = await minioClient.bucketExists(BUCKET_NAME);
  if (!exists) {
    await minioClient.makeBucket(BUCKET_NAME);
  }
}

export async function uploadFile(
  buffer: Buffer,
  fileName: string,
  mimeType: string,
  folder: string = "documents",
): Promise<{ path: string; size: number }> {
  await ensureBucket();
  const ext = fileName.split(".").pop() || "bin";
  const storagePath = `${folder}/${uuidv4()}.${ext}`;

  await minioClient.putObject(BUCKET_NAME, storagePath, buffer, buffer.length, {
    "Content-Type": mimeType,
    "X-Original-Name": fileName,
  });

  return { path: storagePath, size: buffer.length };
}

export async function getPresignedUrl(
  path: string,
  expirySeconds: number = 3600,
): Promise<string> {
  return minioClient.presignedGetObject(BUCKET_NAME, path, expirySeconds);
}

export async function getPresignedUploadUrl(
  folder: string,
  fileName: string,
  expirySeconds: number = 3600,
): Promise<{ url: string; path: string }> {
  await ensureBucket();
  const ext = fileName.split(".").pop() || "bin";
  const storagePath = `${folder}/${uuidv4()}.${ext}`;
  const url = await minioClient.presignedPutObject(
    BUCKET_NAME,
    storagePath,
    expirySeconds,
  );
  return { url, path: storagePath };
}

export async function deleteFile(path: string): Promise<void> {
  await minioClient.removeObject(BUCKET_NAME, path);
}

export async function getFile(path: string): Promise<Buffer> {
  const stream = await minioClient.getObject(BUCKET_NAME, path);
  const chunks: Buffer[] = [];
  return new Promise((resolve, reject) => {
    stream.on("data", (chunk: Buffer) => chunks.push(chunk));
    stream.on("end", () => resolve(Buffer.concat(chunks)));
    stream.on("error", reject);
  });
}

export { minioClient, BUCKET_NAME };
