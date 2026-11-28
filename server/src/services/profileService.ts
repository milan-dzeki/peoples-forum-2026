import type { ClientSession } from 'mongoose';
import Profile, { type ProfileSchemaType, type ProfileLean } from '@/models/profileModel';
import AppError from '@/utils/appError';
import ProfileFieldsValidatorService from './validators/profileFieldsValidatorService';
import { ProfileUpdateFields } from '@/types/profile';
import { CloudinaryFile } from '@/types/common';
import CloudinaryManagementService from './cloudinaryManagementService';
import { RESOURCE_TYPES } from '@/constants/cloudinary';
import { PROFILE_FIELD_NAMES } from '@/constants/profile';

const {
  BANNER_IMAGE_URL,
  BANNER_IMAGE_PUBLIC_ID
} = PROFILE_FIELD_NAMES;

interface Dependencies {
  profileFieldsValidatorService: ProfileFieldsValidatorService;
  cloudinaryManagementService: CloudinaryManagementService;
}

class ProfileService {
  constructor (private readonly dependencies: Dependencies) {}

  async getByUserLean (userId: string): Promise<ProfileLean> {
    const profile = await Profile.findOne({ user: userId }).select('-__v').lean();
    if (!profile) {
      throw new AppError(404, 'Profile not found.');
    }

    return profile;
  }

  async getByUser (userId: string): Promise<ProfileSchemaType> {
    const profile = await Profile.findOne({ user: userId }).select('-__v');
    if (!profile) {
      throw new AppError(404, 'Profile not found.');
    }

    return profile;
  }

  async createOnSignup (userId: string, session: ClientSession): Promise<ProfileSchemaType> {
    try {
      const [profile] = await Profile.create([{ user: userId }], { session });
      if (!profile) {
        throw new AppError(500, 'Profile creation returned no document.');
      }

      return profile;
    } catch {
      throw new AppError(500, 'Profile creation failed.');
    }
  }

  async update (userId: string, data: ProfileUpdateFields): Promise<ProfileSchemaType> {
    const { cloudinaryManagementService } = this.dependencies;

    let uploadedBannerImage: CloudinaryFile | null = null;

    if (data.bannerImageFile && !data.fields.shouldRemoveBannerImage) {
      uploadedBannerImage = await cloudinaryManagementService.uploadSingleFile({
        file: data.bannerImageFile,
        resourceType: RESOURCE_TYPES.IMAGE
      });
    }

    const updateFields = Object.fromEntries(
      Object.entries(data.fields).filter(([key]) =>
        key !== 'shouldRemoveBannerImage' && key !== 'bannerImageFile'
      )
    );

    if (uploadedBannerImage) {
      updateFields[BANNER_IMAGE_URL] = uploadedBannerImage.secure_url;
      updateFields[BANNER_IMAGE_PUBLIC_ID] = uploadedBannerImage.public_id;
    }

    const updated = await Profile.findOneAndUpdate(
      { user: userId },
      { $set: updateFields },
      { returnDocument: 'after', runValidators: true }
    );

    if (!updated) {
      throw new AppError(404, 'Profile not found.');
    }

    return updated;
  }

  async updateFull ({
    userId,
    fields,
    bannerImageFile
  }: {
    userId: string;
    fields: unknown;
    bannerImageFile: File & { path: string } | undefined
  }) {
    const { profileFieldsValidatorService } = this.dependencies;

    const validatedData = profileFieldsValidatorService.validateBodyForUpdateFull(
      fields,
      bannerImageFile
    );

    const updated = await this.update(userId, validatedData);
    return updated;
  }
}

export default ProfileService;