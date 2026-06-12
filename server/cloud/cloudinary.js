import { v2 as cloudinary } from "cloudinary";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import multer from "multer";
import dotenv from "dotenv";

dotenv.config();

/* ----------------------------------------
   CLOUDINARY CONFIG
---------------------------------------- */
// Support multiple common env var names and trim whitespace
const cloudName = (process.env.CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_CLOUDNAME || process.env.CLOUDINARY_CLOUD || process.env.CLOUD_NAME || "").toString().trim();
const apiKey = (process.env.CLOUDINARY_API_KEY || process.env.CLOUDINARY_KEY || process.env.CLOUDINARY_APIKEY || "").toString().trim();
const apiSecret = (process.env.CLOUDINARY_API_SECRET || process.env.CLOUDINARY_SECRET || "").toString().trim();

cloudinary.config({
  cloud_name: cloudName,
  api_key: apiKey,
  api_secret: apiSecret,
});

/* ----------------------------------------
   MULTER STORAGE (FOR FILE UPLOADS)
---------------------------------------- */
const storage = new CloudinaryStorage({
  cloudinary,
  params: async (req, file) => {
    const folder = "AIVA/Uploads";
    const resource_type = "auto";
    const fileType = file.mimetype?.split("/")?.[1] || "raw";

    return {
      folder,
      resource_type,
      format: fileType,
      public_id: `${Date.now()}_${file.originalname.split(".")[0]}`,
    };
  },
});

const upload = multer({ storage });

/* ----------------------------------------
   UPLOAD PDF / FILE FROM BUFFER
---------------------------------------- */
export async function uploadFileFromBuffer(
  buffer,
  fileName,
  folder = "AIVA/Reports"
) {
  if (!buffer) throw new Error("No file buffer");

  const cleanName = fileName.replace(/\.[^/.]+$/, "");

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        public_id: cleanName,
        resource_type: "auto",  // IMPORTANT
        format: "pdf",
        overwrite: true,
      },
      (error, result) => {
        if (error) return reject(error);

        const viewUrl = result.secure_url;  // already ends with .pdf

        // 🔥 FORCE download
        const downloadUrl = `${result.secure_url}?fl_attachment=${cleanName}.pdf&fl_force_download=true`;

        resolve({ viewUrl, downloadUrl });
      }
    );

    uploadStream.end(buffer);
  });
}





export { cloudinary, storage, upload };
