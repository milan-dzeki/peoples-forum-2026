import type { ClientSession } from 'mongoose';
import User, { type UserSchemaType } from '@/models/users/userModel';
import type { FileWithPath } from '@/types/common';
import type { CreateUserData } from '@/types/services/usersService';
import type { ResponseAuthUser } from '@/types/user';
import { USER_FIELD_NAMES } from '@/constants/users';
import { RESOURCE_TYPES } from '@/constants/cloudinary';
import AppError from '@/utils/appError';
import UserFieldsValidatorService from '@/services/validators/userFieldsValidatorService';
import ErrorsService from '@/services/errorsService';
import CloudinaryManagementService from './cloudinaryManagementService';
import SessionService from './auth/sessionService';
import withTransaction from '@/utils/withTansaction';
import PasswordService from './auth/passwordService';
import StringRequestFieldValidatorService from './validators/stringRequestFieldValidatorService';

const { EMAIL, PASSWORD, PROFILE_IMAGE_PUBLIC_ID, DEACTIVATED } = USER_FIELD_NAMES;

interface Dependencies {
  userFieldsValidatorService: UserFieldsValidatorService;
  errorsService: ErrorsService;
  cloudinaryManagementService: CloudinaryManagementService;
  sessionService: SessionService;
  passwordService: PasswordService;
  stringRequestFieldValidatorService: StringRequestFieldValidatorService;
}

class UsersService {
  constructor (private readonly dependencies: Dependencies) {}

  formatUserForResponse (user: UserSchemaType): ResponseAuthUser {
    const responseUser: ResponseAuthUser = {
      _id: user._id.toString(),
      firstName: user.firstName,
      lastName: user.lastName,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      profileImageUrl: user.profileImageUrl || null,
      createdAt: user.createdAt
    };
  
    return responseUser;
  }

  async exists (
    userId: string, 
    conditions: Record<string, string | boolean>
  ): Promise<void> {
    const exists = await User.exists({
      _id: userId,
      ...conditions
    });

    if (!exists) {
      throw new AppError(404, 'User not found.');
    }
  }

  async getDeactivatedIds (userIds: string[]): Promise<string[]> {
    const deactivatedUsers = await User
      .find({ _id: userIds, [DEACTIVATED]: true })
      .select('_id')
      .lean();

    return deactivatedUsers.length > 0
      ? deactivatedUsers.map((user) => user._id.toString())
      : [];
  }

  async isEmailTaken (email: string): Promise<boolean> {
    const exists = await User.exists({ [EMAIL]: email });
    return !!exists;
  }

  async create (data: CreateUserData, session: ClientSession): Promise<UserSchemaType> {
    const [user] = await User.create([data], { session });
    if (!user) {
      throw new AppError(500, 'User creation failed.');
    }
    return user;
  }

  async getById (id: string): Promise<UserSchemaType | null> {
    return await User.findById(id);
  }

  async getByIdAndThrowIfNotFound (id: string, select: string = ''): Promise<UserSchemaType> {
    const user = await User.findById(id).select(select);
    if (!user) {
      throw new AppError(404, 'Account not found');
    }

    return user;
  }

  async getByEmail (providedEmail: string): Promise<UserSchemaType> {
    const user = await User.findOne({ [EMAIL]: providedEmail.toLowerCase() }).select(`+${PASSWORD}`);

    if (!user) {
      throw new AppError(404, 'Invalid credentials.');
    }
    return user;
  }

  async updateNames ({
    userId,
    firstName,
    lastName
  }: {
    userId: string;
    firstName: unknown;
    lastName: unknown;
  }): Promise<{ firstName: string; lastName: string; fullName: string }> {
    const {
      userFieldsValidatorService,
      errorsService,
      stringRequestFieldValidatorService
    } = this.dependencies;

    const firstNameResult = userFieldsValidatorService.firstName(firstName);
    const lastNameResult = userFieldsValidatorService.lastName(lastName);

    const errors = {
      firstName: errorsService.extractErrorMsg(firstNameResult),
      lastName: errorsService.extractErrorMsg(lastNameResult)
    };
  
    errorsService.throwFieldsErrorIfDataInvalid(errors);

    const user = await this.getByIdAndThrowIfNotFound(userId);
    user.firstName = stringRequestFieldValidatorService.extractStringResult({
      result: firstNameResult,
      shouldTrim: true
    });
    user.lastName = stringRequestFieldValidatorService.extractStringResult({
      result: lastNameResult,
      shouldTrim: true
    });
    user.fullName = `${user.firstName} ${user.lastName}`;
    await user.save();

    return {
      firstName: user.firstName,
      lastName: user.lastName,
      fullName: user.fullName
    };
  }

  async updateProfileImage (userId: string, profileImageFile: unknown): Promise<string> {
    const { userFieldsValidatorService, cloudinaryManagementService } = this.dependencies;

    const validateProfileImageError = userFieldsValidatorService.profileImage(profileImageFile);

    if (validateProfileImageError) {
      throw new AppError(400, validateProfileImageError);
    }
    const user = await this.getByIdAndThrowIfNotFound(userId, `+${PROFILE_IMAGE_PUBLIC_ID}`);

    const oldProfileImagePublicId = user.profileImagePublicId;

    const uploadedProfileImage = await cloudinaryManagementService.uploadSingleFile({
      file: profileImageFile as FileWithPath,
      resourceType: RESOURCE_TYPES.IMAGE
    });

    user.profileImageUrl = uploadedProfileImage.secure_url;
    user.profileImagePublicId = uploadedProfileImage.public_id;

    try {
      await user.save();
    } catch (error: unknown) {
      await cloudinaryManagementService.deleteSingleFile({
        publicId: uploadedProfileImage.public_id,
        resourceType: RESOURCE_TYPES.IMAGE
      });

      throw error;
    }

    if (oldProfileImagePublicId) {
      await cloudinaryManagementService.deleteSingleFile({
        publicId: oldProfileImagePublicId,
        resourceType: RESOURCE_TYPES.IMAGE
      });
    }

    return user.profileImageUrl;
  }

  async removeProfileImage (userId: string): Promise<void> {
    const user = await this.getByIdAndThrowIfNotFound(userId, `+${PROFILE_IMAGE_PUBLIC_ID}`);
    if (!user.profileImageUrl || !user.profileImagePublicId) {
      throw new AppError(404, 'No image to remove');
    }

    const { cloudinaryManagementService } = this.dependencies;

    const oldProfileImagePublicId = user.profileImagePublicId;

    user.profileImageUrl = null;
    user.profileImagePublicId = null;
    await user.save();

    await cloudinaryManagementService.deleteSingleFile({
      publicId: oldProfileImagePublicId,
      resourceType: RESOURCE_TYPES.IMAGE,
      shouldThrowError: true
    });
  }

  async changePassword ({
    userId,
    currentPassword,
    newPassword,
    newPasswordConfirm
  }: {
    userId: string;
    currentPassword: unknown;
    newPassword: unknown;
    newPasswordConfirm: unknown;
  }): Promise<void> {
    const user = await this.getByIdAndThrowIfNotFound(userId, `+${PASSWORD}`);

    const { userFieldsValidatorService, sessionService, passwordService } = this.dependencies;

    await userFieldsValidatorService.currentPassword(user.password, currentPassword);
    const validateNewPasswordResult = userFieldsValidatorService.password(newPassword);

    if (!validateNewPasswordResult.success) {
      throw new AppError(400, validateNewPasswordResult.error);
    }

    const validateConfirmPasswordError = userFieldsValidatorService.passwordConfirm({
      providedPassword: newPassword,
      providedPasswordConfirm: newPasswordConfirm
    });

    if (!validateConfirmPasswordError) {
      throw new AppError(400, validateConfirmPasswordError);
    }

    const hashedNewPassword = await passwordService.hashPassword(validateNewPasswordResult.validatedField);

    user.password = hashedNewPassword;
    
    await withTransaction(async (mongoSession) => {
      await user.save({ session: mongoSession });
      await sessionService.revokeForAllDevices(user._id.toString(), mongoSession);
    });
  }

  async deactivateAccount (userId: string, password: unknown): Promise<void> {
    const user = await this.getByIdAndThrowIfNotFound(userId, `+${PASSWORD}`);

    const { userFieldsValidatorService, sessionService } = this.dependencies;

    await userFieldsValidatorService.currentPassword(user.password, password);

    user.deactivated = true;

    await withTransaction(async (mongoSession) => {
      await user.save({ session: mongoSession });
      await sessionService.revokeForAllDevices(user._id.toString(), mongoSession);
    });
  };
}

export default UsersService;