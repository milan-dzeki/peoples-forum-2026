import { PROFILE_FIELD_NAMES } from '@/constants/profile';
import profileModelValidationConfig from '@/dataConfigs/modelValidators/profileModelValidationConfig';
import AppError from '@/utils/appError';
import StringRequestFieldValidatorService from '@/services/validators/stringRequestFieldValidatorService';
import FileValidatorService from './fileValidatorService';
import { PHOTO_FILE_VALIDATION } from '@/dataConfigs/fileValidationConfigs';
import LocationService from '../locationService';

const {
  DESCRIPTION,
  OCCUPATION,
  HOBBIES
} = PROFILE_FIELD_NAMES;

interface Dependencies {
  stringRequestFieldValidatorService: StringRequestFieldValidatorService;
  fileValidatorService: FileValidatorService;
  locationService: LocationService;
}

class ProfileFieldsValidatorService {
  constructor (private readonly dependencies: Dependencies) {}

  private validateTextField ({
    field,
    fieldName,
    shouldThrowError = false
  }: {
    field: unknown;
    fieldName: typeof DESCRIPTION | typeof OCCUPATION | typeof HOBBIES,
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
      shouldThrowError
    });
  }

  [DESCRIPTION] (field: unknown, shouldThrowError: boolean = false): string {
    return this.validateTextField({
      field,
      fieldName: DESCRIPTION,
      shouldThrowError
    });
  }

  [OCCUPATION] (field: unknown, shouldThrowError: boolean = false): string {
    return this.validateTextField({
      field,
      fieldName: OCCUPATION,
      shouldThrowError
    }); 
  }

  [HOBBIES] (list: unknown, shouldThrowError: boolean = false): string {
    const hobbiesConfig = profileModelValidationConfig[HOBBIES];

    if (!Array.isArray(list)) {
      if (shouldThrowError) {
        throw new AppError(422, hobbiesConfig.invalidListErrorMsg);
      }

      return hobbiesConfig.invalidListErrorMsg;
    }

    if (list.length > hobbiesConfig.maxitems.value) {
      if (shouldThrowError) {
        throw new AppError(422, hobbiesConfig.maxitems.errorMsg);
      }

      return hobbiesConfig.maxitems.errorMsg;
    }

    for (const hobbie of list) {
      const errorMsg = this.validateTextField({
        field: hobbie,
        fieldName: HOBBIES,
        shouldThrowError
      });

      if (errorMsg) {
        return errorMsg;
      }
    }

    return '';
  }

  bannerImage (profileImageFile: unknown, shouldThrowError: boolean = false): string {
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

  countryStateCity (fields: unknown, shouldThrowError: boolean = false): string {
    if (!fields || typeof fields !== 'object') {
      const errorMsg = 'Invalid location data provided.';

      if (shouldThrowError) {
        throw new AppError(422, errorMsg);
      }

      return errorMsg;
    }

    if (!('country' in fields) || typeof fields.country !== 'string') {
      const errorMsg = 'Country not provided.';

      if (shouldThrowError) {
        throw new AppError(422, errorMsg);
      }

      return errorMsg;
    }

    const { locationService } = this.dependencies;

    const country = fields.country;

    const targetCountry = locationService
      .getCountries()
      .find((item) => item.name.toLowerCase() === country.toLowerCase());

    if (!targetCountry) {
      const errorMsg = 'Invalid country name provided';

      if (shouldThrowError) {
        throw new AppError(422, errorMsg);
      }

      return errorMsg;
    }

    const countryCode = targetCountry.isoCode;

    if ('state' in fields) {
      if (countryCode !== 'US') {
        const errorMsg = 'States are only supported for US.';

        if (shouldThrowError) {
          throw new AppError(400, errorMsg);
        }

        return errorMsg;
      }
      const providedState = fields.state;

      if (typeof providedState !== 'string') {
        const errorMsg = 'Invalid state provided.'

        if (shouldThrowError) {
          throw new AppError(422, errorMsg);
        }

        return errorMsg;
      }

      const targetState = locationService
        .getStatesOfCountry(countryCode)
        .find((state) => state.name.toLowerCase() === providedState.toLowerCase());

      if (!targetState) {
        const errorMsg = 'State not found in list.';

        if (shouldThrowError) {
          throw new AppError(422, errorMsg);
        }

        return errorMsg;
      }

      const stateCode = targetState.isoCode;
      

      if ('city' in fields) {
        const providedCity = fields.city;

        if (typeof providedCity !== 'string') {
          const errorMsg = 'Invalid city provided.'

          if (shouldThrowError) {
            throw new AppError(422, errorMsg);
          }

          return errorMsg;
        }

        const targetCity = locationService
          .getCitiesOfState(countryCode, stateCode)
          .find((city) => city.name.toLowerCase() === providedCity.toLowerCase());

        if (!targetCity) {
          const errorMsg = 'City not found in list.';

          if (shouldThrowError) {
            throw new AppError(422, errorMsg);
          }

          return errorMsg;
        }
      }
    } else {
      if ('city' in fields) {
        const providedCity = fields.city;

        if (typeof providedCity !== 'string') {
          const errorMsg = 'Invalid city provided.'

          if (shouldThrowError) {
            throw new AppError(422, errorMsg);
          }

          return errorMsg;
        }

        const targetCity = locationService
          .getCitiesOfCountry(countryCode)
          .find((city) => city.name.toLowerCase() === providedCity.toLowerCase());

        if (!targetCity) {
          const errorMsg = 'City not found in list.';

          if (shouldThrowError) {
            throw new AppError(422, errorMsg);
          }

          return errorMsg;
        }
      }
    }

    return '';
  }
}

export default ProfileFieldsValidatorService;