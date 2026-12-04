import type { ClientSession } from 'mongoose';
import type { FileWithPath } from '@/types/common';
import Profile, { type ProfileSchemaType, type ProfileLean } from '@/models/profileModel';
import AppError from '@/utils/appError';
import ProfileFieldsValidatorService from './validators/profileFieldsValidatorService';
import CloudinaryManagementService from './cloudinaryManagementService';
import { RESOURCE_TYPES } from '@/constants/cloudinary';
import { HOBBIES_ACTIONS } from '@/constants/profile';
import LocationValidatorService from './validators/locationValidatorService';

interface Dependencies {
  profileFieldsValidatorService: ProfileFieldsValidatorService;
  cloudinaryManagementService: CloudinaryManagementService;
  locationValidatorService: LocationValidatorService;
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
    const profile = await Profile.findOne({ user: userId });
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

  async update ({
    userId,
    fields,
    bannerImageFile
  }: {
    userId: string;
    fields: unknown;
    bannerImageFile: FileWithPath | undefined
  }) {
    const { profileFieldsValidatorService, cloudinaryManagementService } = this.dependencies;

    const profile = await this.getByUser(userId);

    const validatedData = profileFieldsValidatorService.validateBodyForUpdateFull({
      fields,
      bannerImageFile,
      profileHobbies: profile.hobbies
    });

    const shouldRemoveBannerImage = validatedData.fields.shouldRemoveBannerImage;

    if (bannerImageFile || shouldRemoveBannerImage) {
      const oldBannerImagePublicId = profile.bannerImagePublicId;
      
      if (shouldRemoveBannerImage) {
        profile.bannerImageUrl = null;
        profile.bannerImagePublicId = null;
      }

      if (bannerImageFile) {
        const uploadedBannerImage = await cloudinaryManagementService.uploadSingleFile({
          file: bannerImageFile,
          resourceType: RESOURCE_TYPES.IMAGE
        });

        profile.bannerImageUrl = uploadedBannerImage.secure_url;
        profile.bannerImagePublicId = uploadedBannerImage.public_id;
      }

      if (oldBannerImagePublicId) {
        await cloudinaryManagementService.deleteSingleFile({
          publicId: oldBannerImagePublicId,
          resourceType: RESOURCE_TYPES.IMAGE
        });
      }
    }

    profile.description = validatedData.fields.description;
    profile.occupation = validatedData.fields.occupation;
    profile.hobbies = validatedData.fields.hobbies;
    profile.country = validatedData.fields.country;
    profile.state = validatedData.fields.state;
    profile.city = validatedData.fields.city;

    await profile.save();

    return profile;
  }

  async updateDescription (userId: string, newDescription: string): Promise<string | null> {
    const { profileFieldsValidatorService } = this.dependencies;

    const profile = await this.getByUser(userId);

    const validateDescriptionResult = profileFieldsValidatorService.validateDescription({
      field: newDescription,
      canBeEmptyString: true
    });

    if (!validateDescriptionResult.success) {
      throw new AppError(400, validateDescriptionResult.error);
    }

    const validatedDescription = validateDescriptionResult.validatedField
      ? validateDescriptionResult.validatedField.trim()
      : null;

    profile.description = validatedDescription;
    await profile.save();

    return profile.description;
  }

  async updateBannerImage (userId: string, bannerImageFile: FileWithPath | undefined): Promise<string> {
    const {
      profileFieldsValidatorService,
      cloudinaryManagementService
    } = this.dependencies;

    const profile = await this.getByUser(userId);

    const validateBannerImageError = profileFieldsValidatorService.validateBannerImage(bannerImageFile);

    if (validateBannerImageError) {
      throw new AppError(400, validateBannerImageError);
    }

    const oldBannerImagePublicId = profile.bannerImagePublicId;

    const uploadedBannerImageData = await cloudinaryManagementService.uploadSingleFile({
      file: bannerImageFile,
      resourceType: RESOURCE_TYPES.IMAGE
    });

    profile.bannerImageUrl = uploadedBannerImageData.secure_url;
    profile.bannerImagePublicId = uploadedBannerImageData.public_id;

    await profile.save();

    if (oldBannerImagePublicId) {
      await cloudinaryManagementService.deleteSingleFile({
        publicId: oldBannerImagePublicId,
        resourceType: RESOURCE_TYPES.IMAGE
      });
    }

    return profile.bannerImageUrl;
  }

  async removeBannerImage (userId: string): Promise<void> {
    const { cloudinaryManagementService } = this.dependencies;

    const profile = await this.getByUser(userId);
    if (!profile.bannerImagePublicId) {
      profile.bannerImageUrl = null;

      throw new AppError(404, 'Banner image deletion identifier not found.');
    }

    await cloudinaryManagementService.deleteSingleFile({
      publicId: profile.bannerImagePublicId,
      resourceType: RESOURCE_TYPES.IMAGE
    });

    profile.bannerImageUrl = null;
    profile.bannerImagePublicId = null;
    await profile.save();
  }

  async updateOccupation (userId: string, newOccupation: string): Promise<string | null> {
    const { profileFieldsValidatorService } = this.dependencies;

    const profile = await this.getByUser(userId);

    const validateOccupationResult = profileFieldsValidatorService.validateOccupation({
      field: newOccupation,
      canBeEmptyString: true
    });

    if (!validateOccupationResult.success) {
      throw new AppError(400, validateOccupationResult.error);
    }

    const validatedOccupation = validateOccupationResult.validatedField
      ? validateOccupationResult.validatedField.trim()
      : null;

    profile.occupation = validatedOccupation;
    await profile.save();

    return profile.occupation;
  }

  async addHobbies (userId: string, newHobbies: unknown): Promise<ProfileSchemaType['hobbies']> {
    const { profileFieldsValidatorService } = this.dependencies;

    const profile = await this.getByUser(userId);

    const validateHobbiesResult = profileFieldsValidatorService.validateHobbies({
      list: newHobbies,
      profileHobbies: profile.hobbies,
      actionType: HOBBIES_ACTIONS.ADD,
      shouldBeParsed: false,
      canBeEmpty: false
    });

    if (!validateHobbiesResult.success) {
      throw new AppError(400, validateHobbiesResult.error);
    }

    const hobbies = validateHobbiesResult.validatedHobies;

    profile.hobbies.push(...hobbies);
    await profile.save();

    return profile.hobbies;
  }

  async removeHobbies (userId: string, hobbiesToRemove: unknown): Promise<void> {
    const { profileFieldsValidatorService } = this.dependencies;

    const profile = await this.getByUser(userId);

    const validateHobbiesResult = profileFieldsValidatorService.validateHobbies({
      list: hobbiesToRemove,
      profileHobbies: profile.hobbies,
      actionType: HOBBIES_ACTIONS.REMOVE,
      shouldBeParsed: false,
      canBeEmpty: false
    });

    if (!validateHobbiesResult.success) {
      throw new AppError(400, validateHobbiesResult.error);
    }

    const hobbies = validateHobbiesResult.validatedHobies;

    profile.hobbies = profile.hobbies.filter(
      (hobby) => !hobbies.includes(hobby)
    );
    await profile.save();
  }

  async updateHobbies (userId: string, newHobbies: unknown): Promise<ProfileSchemaType['hobbies']> {
    const { profileFieldsValidatorService } = this.dependencies;

    const profile = await this.getByUser(userId);

    const validateHobbiesResult = profileFieldsValidatorService.validateHobbies({
      list: newHobbies,
      profileHobbies: profile.hobbies,
      actionType: HOBBIES_ACTIONS.UPDATE,
      shouldBeParsed: false,
      canBeEmpty: true
    });

    if (!validateHobbiesResult.success) {
      throw new AppError(400, validateHobbiesResult.error);
    }

    const hobbies = validateHobbiesResult.validatedHobies;

    profile.hobbies = hobbies;
    await profile.save();

    return profile.hobbies;
  }

  async updateLocation (
    userId: string,
    locationData: {
      country: unknown;
      state: unknown;
      city: unknown;
    }
  ): Promise<{
    country: string | null;
    state: string | null;
    city: string | null;
  }> {
    const { locationValidatorService } = this.dependencies;

    const profile = await this.getByUser(userId);

    const validated = locationValidatorService.validate({
      fields: locationData
    });

    if (!validated.success) {
      throw new AppError(400, validated.error);
    }

    profile.country = validated.validatedFields.country;
    profile.state = validated.validatedFields.state;
    profile.city = validated.validatedFields.city;
    
    await profile.save();

    return {
      country: profile.country,
      state: profile.state,
      city: profile.city
    };
  } 
}

export default ProfileService;