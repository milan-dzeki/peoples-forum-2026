import { isEmail } from 'validator';
import type { UserSchemaType } from '@/models/users/userModel';
import type { SignupRequestFields, SignupServiceParams } from '@/types/services/auth/signupService';
import type { CreateUserData } from '@/types/services/usersService';
import type { FileWithPath } from '@/types/common';
import type { ResponseAuthUser } from '@/types/user';
import { SIGNUP_ALLOWED_FIELD_NAMES } from '@/constants/users';
import { RESOURCE_TYPES } from '@/constants/cloudinary';
import { REFRESH_TOKEN } from '@/dataConfigs/tokens';
import AppError from '@/utils/appError';
import userModelValidationConfig from '@/dataConfigs/modelValidators/userModelValidationConfig';
import UsersService from '@/services/usersService';
import ErrorsService from '@/services/errorsService';
import CloudinaryManagementService from '@/services/cloudinaryManagementService';
import SessionService from './sessionService';
import TokenService from './tokenService';
import PasswordService from './passwordService';
import withTransaction from '@/utils/withTansaction';
import UserFieldsValidatorService from '../validators/userFieldsValidatorService';
import ProfileService from '../profileService';

interface Dependencies {
  usersService: UsersService;
  errorsService: ErrorsService;
  cloudinaryManagementService: CloudinaryManagementService;
  tokenService: TokenService;
  sessionService: SessionService;
  passwordService: PasswordService;
  userFieldsValidatorService: UserFieldsValidatorService;
  profileService: ProfileService;
}

class SignupService {
  constructor(private readonly dependencies: Dependencies) {}

  private async validateEmail (providedEmail: unknown) {
    const { email } = userModelValidationConfig;

    if (!providedEmail) {
      return email.requiredErrorMsg;
    }

    if (typeof providedEmail !== 'string' || !isEmail(providedEmail)) {
      return email.invalidEmailErrorMsg;
    }

    const { usersService } = this.dependencies;

    const emailTaken = await usersService.isEmailTaken(providedEmail)

    if (emailTaken) {
      return email.emailExistsInDatabaseErrorMsg;
    }
    
    return '';
  }

  private async validate (request: SignupServiceParams): Promise<{ fields: SignupRequestFields; file: FileWithPath | undefined }> {
    if (!request || !request.fields) {
      throw new AppError(400, 'Request invalid. No data found');
    }

    if (Object.keys(request.fields).some((fieldName) => !SIGNUP_ALLOWED_FIELD_NAMES.includes(fieldName))) {
      throw new AppError(422, 'Invalid field names provided.');
    }

    const { fields, files } = request;

    const  {
      userFieldsValidatorService,
      errorsService
    } = this.dependencies;

    const firstNameResult = userFieldsValidatorService.firstName(fields.firstName);
    const lastNameResult = userFieldsValidatorService.firstName(fields.lastName);
    const passwordResult = userFieldsValidatorService.password(fields.password);
    const emailVal = fields.email?.trim().toLowerCase() ?? '';
    const profileImageFile = files?.profileImage;

    const errors = {
      firstName: firstNameResult.success ? '' : firstNameResult.error,
      lastName: lastNameResult.success ? '' : lastNameResult.error,
      email: await this.validateEmail(emailVal),
      password: passwordResult.success ? '' : passwordResult.error,
      passwordConfirm: userFieldsValidatorService.passwordConfirm({
        providedPassword: fields.password,
        providedPasswordConfirm: fields.passwordConfirm,
      }),
      ...(profileImageFile
        ? {
            profileImage: userFieldsValidatorService.profileImage(profileImageFile)
          }
        : {}),
    };


    errorsService.throwFieldsErrorIfDataInvalid(errors);

    return {
      fields: {
        firstName: firstNameResult.success ? firstNameResult.validatedField.trim() : '',
        lastName: lastNameResult.success ? lastNameResult.validatedField.trim() : '',
        email: emailVal,
        password: passwordResult.success ? passwordResult.validatedField : '',
      },
      file: profileImageFile,
    };
  }

  private async prepareUserData ({ fields, file }: { fields: SignupRequestFields; file: FileWithPath | undefined }): Promise<CreateUserData> {
    const { passwordService, cloudinaryManagementService } = this.dependencies;

    const hashedPassword = await passwordService.hashPassword(fields.password);
    const uploadedProfilePhoto = file
      ? await cloudinaryManagementService.uploadSingleFile({ file, resourceType: RESOURCE_TYPES.IMAGE })
      : { secure_url: null, public_id: null };

    return {
      firstName: fields.firstName,
      lastName: fields.lastName,
      fullName: `${fields.firstName} ${fields.lastName}`,
      email: fields.email,
      password: hashedPassword,
      profileImageUrl: uploadedProfilePhoto.secure_url,
      profileImagePublicId: uploadedProfilePhoto.public_id
    };
  }

  async execute (request: SignupServiceParams): Promise<{
    user: ResponseAuthUser;
    accessToken: string;
    refreshToken: string;
  }> {
    const {
      usersService,
      tokenService,
      sessionService,
      cloudinaryManagementService,
      profileService
    } = this.dependencies;

    let profileImagePublicIdForCleanUp: string | null = null;

    try {
      const validatedData = await this.validate(request);
      
      const createData = await this.prepareUserData(validatedData);
      profileImagePublicIdForCleanUp = createData.profileImagePublicId || null;

      const refreshToken = tokenService.generateRandomToken();
      const refreshTokenHash = tokenService.hashToken(refreshToken);

      const newUser = await withTransaction<UserSchemaType>(async (session) => {
        const user = await usersService.create(createData, session);
        await profileService.createOnSignup(user._id.toString(), session);

        await sessionService.create({
          user: user._id.toString(),
          refreshTokenHash,
          expiresAt: new Date(Date.now() + REFRESH_TOKEN.duration)
        }, session);

        return user;
      });
      

      const accessToken = tokenService.createAccessToken(
        newUser._id.toString()
      );
  
      return {
        user: usersService.formatUserForResponse(newUser),
        accessToken,
        refreshToken
      };
    } catch (error: unknown) {
      if (profileImagePublicIdForCleanUp) {
        await cloudinaryManagementService.deleteSingleFile({
          publicId: profileImagePublicIdForCleanUp,
          resourceType: RESOURCE_TYPES.IMAGE
        });
      }

      throw error;
    }
  }
}

export default SignupService;