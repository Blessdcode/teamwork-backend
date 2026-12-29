import path from "node:path";
import { v2 as cloudinary } from "cloudinary";
import { ENV } from "../config/env.config.ts";

cloudinary.config({
    cloud_name: ENV.CLOUDINARY_CLOUD_NAME,
    api_key: ENV.CLOUDINARY_API_KEY,
    api_secret: ENV.CLOUDINARY_API_SECRET,
});

export const uploadCloudinary = async (file: Buffer): Promise<string> => {
    const dataUrl = `data:image/gif;base64,${file.toString("base64")}`;
    const result = await cloudinary.uploader.upload(dataUrl, { folder: "teamwork" });

    return result.secure_url;
};

export const deleteCloudinary = async (imageUrl: string): Promise<void> => {
    const publicId = `teamwork/${path.parse(imageUrl).name}`;
    const { result } = await cloudinary.uploader.destroy(publicId, { invalidate: true });

    if (result !== "ok") {
        throw new Error(`Cloudinary did not delete ${publicId}: ${result}`);
    }
};
