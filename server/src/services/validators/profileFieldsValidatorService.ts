import type { ValidatedFields, ValidateFieldParams } from '@/types/services/validators/profileFieldsValidatorService';
import type { FileWithPath, ValidateStringResult } from '@/types/common';
import { ALLOWED_PROFILE_FIELD_NAMES, PROFILE_FIELD_NAMES } from '@/constants/profile';
import profileModelValidationConfig from '@/dataConfigs/modelValidators/profileModelValidationConfig';
import { PHOTO_FILE_VALIDATION } from '@/dataConfigs/fileValidationConfigs';
import AppError from '@/utils/appError';
import StringRequestFieldValidatorService from '@/services/validators/stringRequestFieldValidatorService';
import FileValidatorService from './fileValidatorService';
import LocationService from '../locationService';
import ErrorsService from '../errorsService';
import LocationValidatorService from './locationValidatorService';

const {
  DESCRIPTION,
  OCCUPATION,
  HOBBIES,
  COUNTRY,
  STATE,
  CITY
} = PROFILE_FIELD_NAMES;

interface Dependencies {
  stringRequestFieldValidatorService: StringRequestFieldValidatorService;
  fileValidatorService: FileValidatorService;
  locationService: LocationService;
  errorsService: ErrorsService;
  locationValidatorService: LocationValidatorService;
}

class ProfileFieldsValidatorService {
  constructor (private readonly dependencies: Dependencies) {}

  private validateTextField ({
    field,
    fieldName,
    canBeEmptyString = false,
    shouldThrowError = false
  }: {
    field: unknown;
    fieldName: typeof DESCRIPTION | typeof OCCUPATION | typeof HOBBIES,
    canBeEmptyString?: boolean;
    shouldThrowError?: boolean;
  }) {
    const { stringRequestFieldValidatorService } = this.dependencies;

    const config = profileModelValidationConfig[fieldName];
    const {
      minlength,
      maxlength
    } = config;

    return stringRequestFieldValidatorService.validate({
      field,
      options: {
        minlength,
        maxlength
      },
      shouldThrowError,
      canBeEmptyString
    });
  }

  validateDescription ({
    field,
    shouldThrowError = false,
    canBeEmptyString = false
  }: ValidateFieldParams): ValidateStringResult {
    return this.validateTextField({
      field,
      fieldName: DESCRIPTION,
      shouldThrowError,
      canBeEmptyString
    });
  }

  validateOccupation ({
    field,
    shouldThrowError = false,
    canBeEmptyString = false
  }: ValidateFieldParams): ValidateStringResult {
    return this.validateTextField({
      field,
      fieldName: OCCUPATION,
      shouldThrowError,
      canBeEmptyString
    }); 
  }

  validateHobbies  (list: unknown, shouldThrowError: boolean = false): {
    success: false;
    error: string
  } | { success: true; validatedHobies: string[] } {
    const hobbiesConfig = profileModelValidationConfig[HOBBIES];

    if (typeof list !== 'string') {
      if (shouldThrowError) {
        throw new AppError(422, hobbiesConfig.invalidListErrorMsg);
      }

      return { success: false, error: hobbiesConfig.invalidListErrorMsg };
    }

    const parsedList = JSON.parse(list);

    if (!Array.isArray(parsedList)) {
      if (shouldThrowError) {
        throw new AppError(422, hobbiesConfig.invalidListErrorMsg);
      }

      return { success: false, error: hobbiesConfig.invalidListErrorMsg };
    }

    if (parsedList.length === 0) {
      return { success: true, validatedHobies: [] };
    }

    if (parsedList.length > hobbiesConfig.maxitems.value) {
      if (shouldThrowError) {
        throw new AppError(422, hobbiesConfig.maxitems.errorMsg);
      }

      return { success: false, error: hobbiesConfig.maxitems.errorMsg };
    }

    for (const hobbie of parsedList) {
      const result = this.validateTextField({
        field: hobbie,
        fieldName: HOBBIES,
        shouldThrowError
      });

      if (!result.success) {
        return result;
      }
    }

    return { success: true, validatedHobies: parsedList };;
  }

  validateBannerImage (profileImageFile: unknown, shouldThrowError: boolean = false): string {
    const { fileValidatorService } = this.dependencies;

    const error = fileValidatorService.validate({
      file: profileImageFile,
      maxAllowedSize: PHOTO_FILE_VALIDATION.allowedSize,
      allowedTypes: PHOTO_FILE_VALIDATION.allowedTypes,
      entityName: 'Banner image',
      shouldThrowError
    });

    return error;
  }

  validateBodyForUpdateFull (
    fields: unknown, 
    bannerImageFile: FileWithPath | undefined
  ): ValidatedFields {
    const {
      errorsService,
      stringRequestFieldValidatorService,
      locationValidatorService
    } = this.dependencies;

    if (!fields || typeof fields !== 'object') {
      throw new AppError(400, 'Request invalid. No data found');
    }

    const providedFieldNames = Object.keys(fields);

    if (
      !ALLOWED_PROFILE_FIELD_NAMES.every((fieldName) =>
        providedFieldNames.includes(fieldName)
      ) ||
      !providedFieldNames.every((fieldName) =>
        ALLOWED_PROFILE_FIELD_NAMES.includes(fieldName)
      )
    ) {
      throw new AppError(422, 'Invalid field names provided.');
    }

    const fieldsCast = fields as Record<string, unknown>;

    const descriptionResult = this.validateDescription({
      field: fieldsCast[DESCRIPTION],
      canBeEmptyString: true
    });

    const occupationResult = this.validateOccupation({
      field: fieldsCast[OCCUPATION],
      canBeEmptyString: true
    });

    const hobbiesResult = this.validateHobbies(fieldsCast[HOBBIES]);

    const locationResult = locationValidatorService.validate({
      fields: {
        [COUNTRY]: fieldsCast[COUNTRY],
        [STATE]: fieldsCast[STATE],
        [CITY]: fieldsCast[CITY]
      }
    });

    const errors = {
      description: descriptionResult.success ? '' : descriptionResult.error,
      occupation: occupationResult.success ? '' : occupationResult.error,
      hobbies: hobbiesResult.success ? '' : hobbiesResult.error,
      location: locationResult.success ? '' : locationResult.error,
      bannerImage: fieldsCast.removeBannerImage || !bannerImageFile
        ? null
        : this.validateBannerImage(bannerImageFile)
    };

    errorsService.throwFieldsErrorIfDataInvalid(errors);

    return {
      fields: {
        description: stringRequestFieldValidatorService.extractStringResult({
          result: descriptionResult,
          shouldTrim: true,
          setToNullIfEmpty: true
        }),
        occupation: stringRequestFieldValidatorService.extractStringResult({
          result: occupationResult,
          shouldTrim: true,
          setToNullIfEmpty: true
        }),
        hobbies: hobbiesResult.success
          ? hobbiesResult.validatedHobies
          : [],
        country: locationResult.success
          ? locationResult.validatedFields.country
          : null,
        state: locationResult.success
          ? locationResult.validatedFields.state
          : null,
        city: locationResult.success
          ? locationResult.validatedFields.city
          : null,
        shouldRemoveBannerImage: !!fieldsCast.removeBannerImage
      },
      bannerImageFile: bannerImageFile ?? null,
    };
  }
}

export default ProfileFieldsValidatorService;