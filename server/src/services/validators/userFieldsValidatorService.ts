import type { ValidateStringResult } from '@/types/common';
import StringRequestFieldValidatorService from '@/services/validators/stringRequestFieldValidatorService';
import FileValidatorService from './fileValidatorService';
import userModelValidationConfig from '@/dataConfigs/modelValidators/userModelValidationConfig';
import { PHOTO_FILE_VALIDATION } from '@/dataConfigs/fileValidationConfigs';
import AppError from '@/utils/appError';
import PasswordService from '../auth/passwordService';

interface Dependencies {
  stringRequestFieldValidatorService: StringRequestFieldValidatorService;
  fileValidatorService: FileValidatorService;
  passwordService: PasswordService;
}

class UserFieldsValidatorService {
  constructor (private readonly dependencies: Dependencies) {}

  private validateName ({
    field,
    fieldName
  }: {
    field: unknown;
    fieldName: 'firstName' | 'lastName' | 'password'
  }): ValidateStringResult {
    const { stringRequestFieldValidatorService } = this.dependencies;

    const config = userModelValidationConfig[fieldName];
    const {
      requiredErrorMsg,
      minlength,
      maxlength
    } = config;

    return stringRequestFieldValidatorService.validate({
      field,
      options: {
        minlength,
        maxlength,
        ...('maxWordsAllowed' in config ? {
          maxWordsAllowed: config.maxWordsAllowed
        } : {})
      },
      requiredErrorMsg
    });
  }

  firstName (field: unknown): ValidateStringResult {
    return this.validateName({
      field,
      fieldName: 'firstName'
    });
  }

  lastName (field: unknown): ValidateStringResult {
    return this.validateName({
      field,
      fieldName: 'lastName'
    }); 
  }

  profileImage (profileImageFile: unknown): string {
    const { fileValidatorService } = this.dependencies;

    const error = fileValidatorService.validate({
      file: profileImageFile,
      maxAllowedSize: PHOTO_FILE_VALIDATION.allowedSize,
      allowedTypes: PHOTO_FILE_VALIDATION.allowedTypes,
      entityName: 'Profile image'
    });

    return error;
  }

  async currentPassword (userPasswordHash: string, providedPassword: unknown): Promise<void> {
    if (!providedPassword || typeof providedPassword !== 'string') {
      throw new AppError(422, 'Invalid credentials.');
    }

    const { passwordService } = this.dependencies;

    const isValid = await passwordService.comparePasswords(providedPassword, userPasswordHash);
    if (!isValid) {
      throw new AppError(422, 'Invalid credentials.');
    }
  }

  password (field: unknown): ValidateStringResult {
    return this.validateName({
      field,
      fieldName: 'password'
    }); 
  }

  passwordConfirm ({
    providedPassword,
    providedPasswordConfirm
  }: {
    providedPassword: unknown;
    providedPasswordConfirm: unknown;
  }): string {
    const { passwordConfirm } = userModelValidationConfig;

    if (!providedPasswordConfirm || typeof providedPasswordConfirm !== 'string') {
      return passwordConfirm.requiredErrorMsg;
    }

    if (providedPassword !== providedPasswordConfirm) {
      return passwordConfirm.passwordsNotSameErrorMgs;
    }

    return '';
  }
}

export default UserFieldsValidatorService;