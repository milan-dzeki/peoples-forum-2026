import type { ValidatedFields, ValidateFieldParams } from '@/types/services/validators/profileFieldsValidatorService';
import type { ProfileSchemaType } from '@/models/profileModel';
import type { FileWithPath, ValidateStringResult } from '@/types/common';
import {
  ALLOWED_PROFILE_FIELD_NAMES,
  HOBBIES_ACTIONS,
  PROFILE_FIELD_NAMES,
  type HobbiesAction
} from '@/constants/profile';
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
    shouldThrowError = false
  }: ValidateFieldParams): ValidateStringResult {
    return this.validateTextField({
      field,
      fieldName: DESCRIPTION,
      shouldThrowError,
      canBeEmptyString: true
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

  validateHobbies  ({
    list,
    profileHobbies,
    actionType,
    shouldBeParsed,
    canBeEmpty = true,
    shouldThrowError = false
  }: {
    list: unknown;
    profileHobbies: ProfileSchemaType['hobbies'];
    actionType: HobbiesAction;
    shouldBeParsed: boolean;
    canBeEmpty?: boolean;
    shouldThrowError?: boolean
  }): {
    success: false;
    error: string
  } | { success: true; validatedHobies: string[] } {
    const hobbiesConfig = profileModelValidationConfig[HOBBIES];

    let parsedList = list;

    if (shouldBeParsed) {
      if (typeof list !== 'string') {
        if (shouldThrowError) {
          throw new AppError(422, hobbiesConfig.invalidListErrorMsg);
        }

        return { success: false, error: hobbiesConfig.invalidListErrorMsg };
      }

      parsedList = JSON.parse(list);
    }

    if (!Array.isArray(parsedList)) {
      if (shouldThrowError) {
        throw new AppError(422, hobbiesConfig.invalidListErrorMsg);
      }

      return { success: false, error: hobbiesConfig.invalidListErrorMsg };
    }

    if (parsedList.length === 0) {
      if (canBeEmpty) {
        return { success: true, validatedHobies: [] };
      }

      const error = 'No hobbies provided.';

      if (shouldThrowError) {
        throw new AppError(400, error);
      }

      return { success: false, error };
    }

    if (actionType !== HOBBIES_ACTIONS.REMOVE) {
      const lengthToCompare = actionType === HOBBIES_ACTIONS.ADD
        ? parsedList.length + profileHobbies.length
        : parsedList.length;

      if (lengthToCompare > hobbiesConfig.maxitems.value) {
        if (shouldThrowError) {
          throw new AppError(422, hobbiesConfig.maxitems.errorMsg);
        }

        return { success: false, error: hobbiesConfig.maxitems.errorMsg };
      }
    }

    const profileHobbiesSet = new Set(profileHobbies);

    for (const hobbie of parsedList) {
      const result = this.validateTextField({
        field: hobbie,
        fieldName: HOBBIES,
        shouldThrowError
      });

      if (!result.success) {
        if (shouldThrowError) {
          throw new AppError(400, result.error);
        }
        return result;
      }

      if (actionType === HOBBIES_ACTIONS.ADD && profileHobbiesSet.has(hobbie)) {
        const error = 'Can not add hobbies with the same names.';

        if (shouldThrowError) {
          throw new AppError(400, error);
        }
        
        return { success: false, error };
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

    if (error && shouldThrowError) {
      throw new AppError(400, error);
    }

    return error;
  }

  validateBodyForUpdateFull ({
    fields,
    bannerImageFile,
    profileHobbies
  }: {
    fields: unknown;
    bannerImageFile: FileWithPath | undefined;
    profileHobbies: ProfileSchemaType['hobbies'];
  }): ValidatedFields {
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
      field: fieldsCast[DESCRIPTION]
    });

    const occupationResult = this.validateOccupation({
      field: fieldsCast[OCCUPATION],
      canBeEmptyString: true
    });

    const hobbiesResult = this.validateHobbies({
      list: fieldsCast[HOBBIES],
      profileHobbies,
      actionType: HOBBIES_ACTIONS.UPDATE,
      shouldBeParsed: true,
      canBeEmpty: true
    });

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