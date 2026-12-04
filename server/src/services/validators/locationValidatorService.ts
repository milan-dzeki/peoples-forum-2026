import type { LocationValidationResult } from '@/types/services/validators/locationValidatorService';
import type { CityMinimal, CountryMinimal, StateMinimal } from '@/types/location';
import AppError from '@/utils/appError';
import LocationService from '@/services/locationService';

class LocationValidatorService {
  constructor (private readonly locationService: LocationService) {}

  private validateCountry ({
    field,
    isRequired = false,
    shouldThrowError = false
  }: {
    field: unknown;
    isRequired?: boolean;
    shouldThrowError?: boolean;
  }): {
    success: false;
    error: string;
  } | {
    success: true;
    validatedCountry: CountryMinimal | null;
  } {
    if (!field && !isRequired) {
      return { success: true, validatedCountry: null };
    }

    const errorMsg = 'Invalid country provided.';

    if (!field || typeof field !== 'string') {
      if (shouldThrowError) {
        throw new AppError(422, errorMsg);
      }
      return { success: false, error: errorMsg };
    }

    const targetCountry = this.locationService
      .getCountries()
      .find((item) => item.name.toLowerCase() === field.toLowerCase());

    if (!targetCountry) {
      if (shouldThrowError) {
        throw new AppError(422, errorMsg);
      }
      return { success: false, error: errorMsg };
    }

    return { success: true, validatedCountry: targetCountry };
  }

  private validateState ({
    field,
    countryCode,
    isRequired = false,
    shouldThrowError = false
  }: {
    field: unknown;
    countryCode: string;
    isRequired?: boolean;
    shouldThrowError?: boolean;
  }): {
    success: false;
    error: string;
  } | {
    success: true;
    validatedState: StateMinimal | null
  } {
    if (!field && !isRequired) {
      return { success: true, validatedState: null };
    }

    if (countryCode !== 'US') {
      const errorMsg = 'States are only supported for US.';

      if (shouldThrowError) {
        throw new AppError(400, errorMsg);
      }

      return { success: false, error: errorMsg };
    }

    if (!field || typeof field !== 'string') {
      const errorMsg = 'Invalid state provided.';

      if (shouldThrowError) {
        throw new AppError(422, errorMsg);
      }
      return { success: false, error: errorMsg };
    }

    const targetState = this.locationService
      .getStatesOfCountry(countryCode)
      .find((state) => state.name.toLowerCase() === field.toLowerCase());

    if (!targetState) {
      const errorMsg = 'State not found in list.';

      if (shouldThrowError) {
        throw new AppError(422, errorMsg);
      }

      return { success: false, error: errorMsg };
    }

    return { success: true, validatedState: targetState };
  }

  private validateCity ({
    field,
    countryCode,
    stateCode,
    isRequired = false,
    shouldThrowError = false
  }: {
    field: unknown;
    countryCode: string;
    stateCode?: string;
    isRequired?: boolean;
    shouldThrowError?: boolean;
  }): {
    success: false;
    error: string;
  } | {
    success: true;
    validatedCity: CityMinimal | null
  } {
    if (!field && !isRequired) {
      return { success: true, validatedCity: null };
    }

    if (!field || typeof field !== 'string') {
      const errorMsg = 'Invalid city provided.';

      if (shouldThrowError) {
        throw new AppError(422, errorMsg);
      }
      return { success: false, error: errorMsg };
    }

    const providedCity = field.trim().toLowerCase();

    const targetCity = stateCode
      ? this.locationService
        .getCitiesOfState(countryCode, stateCode)
        .find((city) => city.name.toLowerCase() === providedCity)
      : this.locationService
        .getCitiesOfCountry(countryCode)
        .find((city) => city.name.toLowerCase() === providedCity);

    if (!targetCity) {
      const errorMsg = 'City not found in list.';

      if (shouldThrowError) {
        throw new AppError(422, errorMsg);
      }

      return { success: false, error: errorMsg };
    }

    return { success: true, validatedCity: targetCity };
  }

  validate ({
    fields,
    isCountryRequired = false,
    isStateRequired = false,
    isCityRequired = false,
    shouldThrowError = false
  }: {
    fields: {
      country: unknown;
      state?: unknown;
      city?: unknown;
    };
    isCountryRequired?: boolean;
    isStateRequired?: boolean;
    isCityRequired?: boolean;
    shouldThrowError?: boolean;
  }): LocationValidationResult {
    if (fields.country === undefined || fields.state === undefined || fields.city === undefined) {
      const error = 'All values muts be provided.';

      if (shouldThrowError) {
        throw new AppError(422, error);
      }

      return { success: false, error };
    }
    const countryResult = this.validateCountry({
      field: fields.country,
      isRequired: isCountryRequired,
      shouldThrowError
    });

    if (!countryResult.success) {
      return countryResult;
    }

    if (!countryResult.validatedCountry) {
      return {
        success: true,
        validatedFields: {
          country: null,
          state: null,
          city: null
        }
      };
    }

    const country = countryResult.validatedCountry;
    const countryCode = country.isoCode;

    const stateResult = this.validateState({
      field: fields.state,
      countryCode,
      isRequired: isStateRequired,
      shouldThrowError
    });

    if (!stateResult.success) {
      return stateResult;
    }

    const cityResult = this.validateCity({
      field: fields.city,
      countryCode,
      isRequired: isCityRequired,
      shouldThrowError,
      ...(stateResult.validatedState ? {
        stateCode: stateResult.validatedState.isoCode
      } : {})
    });

    if (!cityResult.success) {
      return cityResult;
    }

    return {
      success: true,
      validatedFields: {
        country: country.name,
        state: stateResult.validatedState?.name ?? null,
        city: cityResult.validatedCity?.name ?? null
      }
    };
  }
}

export default LocationValidatorService;